import { API_BASE } from "./constants";
import { refreshSession } from "./auth-api";
import { refreshStorefront } from "@/app/admin/actions";
import type { OrderPricingSnapshot } from "./order-pricing";

interface ApiResponse<T> {
  success: boolean;
  data: T;
  meta?: { total: number; page: number; limit: number; totalPages: number };
}

/** Send admins to the admin login when the cookie session is gone. */
function redirectToAdminLogin(): void {
  if (typeof window === "undefined") return;
  if (!/^\/admin\/login/.test(window.location.pathname)) {
    window.location.href = "/admin/login";
  }
}

/**
 * Admin fetch, cookie-authenticated via the httpOnly `dw_session` cookie (M1).
 * On 401, try a single-flight cookie refresh, then retry once. A second 401
 * means the session is genuinely dead — send the admin to /admin/login.
 */
export async function adminFetcher<T>(url: string, options?: RequestInit): Promise<ApiResponse<T>> {
  let res = await fetch(`${API_BASE}${url}`, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
  });

  if (res.status === 401) {
    const refreshed = await refreshSession();
    if (refreshed === "unavailable") {
      throw new Error("Couldn't reach the server. Please try again.");
    }
    if (refreshed === "expired") {
      redirectToAdminLogin();
    } else {
      res = await fetch(`${API_BASE}${url}`, {
        ...options,
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          ...options?.headers,
        },
      });
      if (res.status === 401) redirectToAdminLogin();
    }
  }

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    let msg = err.message || `HTTP ${res.status}`;
    if (err.errors && Array.isArray(err.errors) && err.errors.length > 0) {
      msg = err.errors.map((e: { field?: string; message?: string }) =>
        e.field ? `${e.field}: ${e.message}` : e.message
      ).join("; ");
    }
    throw new Error(msg);
  }
  // Store pages are cached for minutes; refresh them after any admin change.
  const method = (options?.method ?? "GET").toUpperCase();
  if (method !== "GET") void refreshStorefront().catch(() => {});
  return res.json();
}

export async function changeAdminPassword(
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  await adminFetcher<{ message: string }>("/auth/admin-password", {
    method: "PATCH",
    body: JSON.stringify({
      current_password: currentPassword,
      new_password: newPassword,
    }),
  });
}

// Products
export interface ProductStockStats {
  total: number;
  lowStock: number;
  outOfStock: number;
}
export async function fetchAdminProductStockStats(): Promise<ProductStockStats> {
  const res = await adminFetcher<ProductStockStats>("/products/stats");
  return res.data || { total: 0, lowStock: 0, outOfStock: 0 };
}

// Dashboard
export interface DashboardStats {
  stats: {
    totalProducts: number; totalOrders: number; totalUsers: number; totalRevenue: number;
    pendingOrders: number; unreadMessages: number; pendingBugs: number;
  };
  recentOrders: unknown[];
  lowStockProducts: unknown[];
  revenueData: { date: string; revenue: number; orders: number }[];
}
export async function fetchDashboard(params?: { from?: string; to?: string }): Promise<DashboardStats> {
  const qs = new URLSearchParams();
  if (params?.from) qs.set("from", params.from);
  if (params?.to) qs.set("to", params.to);
  const q = qs.toString();
  const res = await adminFetcher<DashboardStats>(`/admin/dashboard${q ? `?${q}` : ""}`);
  return res.data;
}

export type BadgeCounts = Pick<DashboardStats["stats"], "pendingOrders" | "unreadMessages" | "pendingBugs">;

/** Sidebar badge counts. Falls back to the full dashboard while a backend
 *  without GET /admin/badges is still deployed. */
export async function fetchBadgeCounts(): Promise<BadgeCounts> {
  try {
    const res = await adminFetcher<BadgeCounts>("/admin/badges");
    return res.data;
  } catch {
    const { stats } = await fetchDashboard();
    return { pendingOrders: stats.pendingOrders, unreadMessages: stats.unreadMessages, pendingBugs: stats.pendingBugs };
  }
}

// Orders
export interface OrderItem {
  id: string; product_id: string; product_name: string; product_image: string; price: number; quantity: number; selected_size?: string; selected_color?: string;
}
export interface Order extends OrderPricingSnapshot {
  id: string; user_id: string; status: string; subtotal: number; shipping_cost: number; tax: number; total: number; shipping_address: Record<string,string>; payment_method: string; payment_status: string; created_at: string; order_items?: OrderItem[]; profiles?: { name: string; email: string };
}
export async function fetchOrders(params?: { page?: number; limit?: number; status?: string; search?: string }): Promise<{ orders: Order[]; meta: { total: number; page: number; limit: number; totalPages: number } }> {
  const qs = new URLSearchParams();
  if (params?.page) qs.set("page", String(params.page));
  if (params?.limit) qs.set("limit", String(params.limit));
  if (params?.status) qs.set("status", params.status);
  if (params?.search) qs.set("search", params.search);
  const q = qs.toString();
  const res = await adminFetcher<Order[]>(`/admin/orders${q ? `?${q}` : ""}`);
  return { orders: res.data || [], meta: res.meta || { total: 0, page: 1, limit: 20, totalPages: 0 } };
}
export async function fetchOrder(id: string): Promise<Order> {
  const res = await adminFetcher<Order>(`/admin/orders/${id}`);
  return res.data;
}
export async function updateOrderStatus(id: string, status: string): Promise<Order> {
  const res = await adminFetcher<Order>(`/admin/orders/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
  return res.data;
}
export async function updatePaymentStatus(id: string, payment_status: string): Promise<Order> {
  const res = await adminFetcher<Order>(`/admin/orders/${id}/payment`, {
    method: "PATCH",
    body: JSON.stringify({ payment_status }),
  });
  return res.data;
}
export async function deleteOrder(id: string): Promise<void> {
  await adminFetcher(`/admin/orders/${id}`, { method: "DELETE" });
}

// Users
export interface UserProfile {
  id: string; name: string; email: string; phone?: string; avatar_url?: string; role: string; created_at: string;
}
export async function fetchUsers(params: { page?: number; limit?: number; search?: string } = {}): Promise<{
  users: UserProfile[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}> {
  const query = new URLSearchParams();
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));
  if (params.search?.trim()) query.set("search", params.search.trim());
  const res = await adminFetcher<UserProfile[]>(`/admin/users${query.size ? `?${query}` : ""}`);
  const users = res.data || [];
  return {
    users,
    meta: res.meta ?? { total: users.length, page: 1, limit: users.length, totalPages: 1 },
  };
}
export async function updateUserRole(id: string, role: string): Promise<UserProfile> {
  const res = await adminFetcher<UserProfile>(`/admin/users/${id}/role`, {
    method: "PATCH",
    body: JSON.stringify({ role }),
  });
  return res.data;
}
export async function createUser(data: { name: string; email: string; password: string; role?: string }): Promise<UserProfile> {
  // M2: only send `role` when the caller explicitly chose one. The old
  // `data.role || "admin"` silently escalated any omitted role to admin; the
  // backend Zod default ('customer') now applies when the field is absent.
  const payload = {
    ...data,
    ...(data.role !== undefined ? { role: data.role } : {}),
  };
  const res = await adminFetcher<UserProfile>("/admin/users", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function deleteUser(id: string): Promise<void> {
  await adminFetcher(`/admin/users/${id}`, { method: "DELETE" });
}

// Staff directory
export type StaffStatus = "active" | "inactive" | "on_leave";

export interface StaffMember {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  job_title: string;
  department: string;
  status: StaffStatus;
  avatar_url: string | null;
  joined_at: string;
  created_at: string;
  updated_at: string;
}

export type StaffPayload = Omit<StaffMember, "id" | "created_at" | "updated_at">;

export async function fetchStaff(params?: {
  page?: number;
  limit?: number;
  search?: string;
  status?: StaffStatus;
  department?: string;
}): Promise<{
  staff: StaffMember[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}> {
  const qs = new URLSearchParams();
  if (params?.page) qs.set("page", String(params.page));
  if (params?.limit) qs.set("limit", String(params.limit));
  if (params?.search) qs.set("search", params.search);
  if (params?.status) qs.set("status", params.status);
  if (params?.department) qs.set("department", params.department);
  const query = qs.toString();
  const res = await adminFetcher<StaffMember[]>(`/admin/staff${query ? `?${query}` : ""}`);
  return {
    staff: res.data || [],
    meta: res.meta || { total: 0, page: 1, limit: 20, totalPages: 0 },
  };
}

export async function createStaff(data: StaffPayload): Promise<StaffMember> {
  const res = await adminFetcher<StaffMember>("/admin/staff", {
    method: "POST",
    body: JSON.stringify(data),
  });
  return res.data;
}

/** Read every API page so search and directory totals include the whole team. */
export async function fetchAllStaff(): Promise<StaffMember[]> {
  const members: StaffMember[] = [];
  let page = 1;
  let totalPages = 1;
  do {
    const result = await fetchStaff({ page, limit: 100 });
    members.push(...result.staff);
    totalPages = result.meta.totalPages;
    page += 1;
  } while (page <= totalPages);
  // A concurrent insert can shift page boundaries; keep directory keys unique.
  return Array.from(new Map(members.map((member) => [member.id, member])).values());
}

export async function updateStaff(id: string, data: Partial<StaffPayload>): Promise<StaffMember> {
  const res = await adminFetcher<StaffMember>(`/admin/staff/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
  return res.data;
}

export async function deleteStaff(id: string): Promise<void> {
  await adminFetcher(`/admin/staff/${id}`, { method: "DELETE" });
}

// Reviews
export interface AdminReview {
  id: string; product_id: string; user_id: string; rating: number; text: string; created_at: string; profiles?: { name: string; avatar_url: string }; products?: { name: string; slug: string };
}
export async function fetchAdminReviews(params?: { page?: number; limit?: number }): Promise<{ reviews: AdminReview[]; meta: { total: number; page: number; limit: number; totalPages: number } }> {
  const qs = new URLSearchParams();
  if (params?.page) qs.set("page", String(params.page));
  if (params?.limit) qs.set("limit", String(params.limit));
  const q = qs.toString();
  const res = await adminFetcher<AdminReview[]>(`/admin/reviews${q ? `?${q}` : ""}`);
  return { reviews: res.data || [], meta: res.meta || { total: 0, page: 1, limit: 20, totalPages: 0 } };
}
export async function deleteAdminReview(id: string): Promise<void> {
  await adminFetcher(`/admin/reviews/${id}`, { method: "DELETE" });
}

// Contact Messages
export interface ContactMessage {
  id: string; first_name: string; last_name: string; email: string; subject: string; message: string; is_read: boolean; created_at: string;
}
export async function fetchContactMessages(params?: { page?: number; limit?: number }): Promise<{ messages: ContactMessage[]; meta: { total: number; page: number; limit: number; totalPages: number } }> {
  const qs = new URLSearchParams();
  if (params?.page) qs.set("page", String(params.page));
  if (params?.limit) qs.set("limit", String(params.limit));
  const q = qs.toString();
  const res = await adminFetcher<ContactMessage[]>(`/admin/contact-messages${q ? `?${q}` : ""}`);
  return { messages: res.data || [], meta: res.meta || { total: 0, page: 1, limit: 20, totalPages: 0 } };
}
export async function markMessageRead(id: string): Promise<void> {
  await adminFetcher(`/admin/contact-messages/${id}/read`, { method: "PATCH" });
}

export async function deleteContactMessage(id: string): Promise<void> {
  await adminFetcher(`/admin/contact-messages/${id}`, { method: "DELETE" });
}

// Bug Reports
export interface BugReport {
  id: string;
  message: string;
  screenshot_url: string | null;
  page_url: string;
  user_id: string | null;
  priority: "low" | "medium" | "high" | "critical";
  status: "pending" | "reviewed" | "resolved";
  admin_reply: string | null;
  created_at: string;
}
export async function fetchBugReports(params?: {
  page?: number;
  limit?: number;
}): Promise<{
  reports: BugReport[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}> {
  const qs = new URLSearchParams();
  if (params?.page) qs.set("page", String(params.page));
  if (params?.limit) qs.set("limit", String(params.limit));
  const q = qs.toString();
  const res = await adminFetcher<BugReport[]>(
    `/admin/bug-reports${q ? `?${q}` : ""}`
  );
  return { reports: res.data || [], meta: res.meta || { total: 0, page: 1, limit: 20, totalPages: 0 } };
}
export async function updateBugReport(
  id: string,
  body: { status?: string; priority?: string; admin_reply?: string }
): Promise<BugReport> {
  const res = await adminFetcher<BugReport>(`/admin/bug-reports/${id}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
  return res.data;
}
