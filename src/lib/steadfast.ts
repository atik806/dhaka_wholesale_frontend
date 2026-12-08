import { adminFetcher } from "@/src/lib/admin-api";
import type { Shipment } from "@/src/lib/operations-api";

export const STEADFAST = "Steadfast";

export interface SteadfastSummary {
  connected: boolean;
  balance: number | null;
  webhook: boolean;
}
export interface SteadfastTracking {
  shipment: Shipment | null;
  courier_status: string;
  label: string;
  checked_at?: string;
}
export interface SteadfastSync {
  checked: number;
  updated: number;
  failed: number;
}

export const isSteadfast = (s: Pick<Shipment, "courier"> | null | undefined) =>
  s?.courier?.trim().toLowerCase() === "steadfast";

export async function steadfastSummary() {
  return (await adminFetcher<SteadfastSummary>("/admin/steadfast")).data;
}
export async function bookSteadfast(orderId: string) {
  return (await adminFetcher<SteadfastTracking>(`/admin/steadfast/orders/${orderId}`, { method: "POST" })).data;
}
export async function trackSteadfast(orderId: string) {
  return (await adminFetcher<SteadfastTracking>(`/admin/steadfast/orders/${orderId}/track`, { method: "POST" })).data;
}
export async function syncSteadfast() {
  return (await adminFetcher<SteadfastSync>("/admin/steadfast/sync", { method: "POST" })).data;
}
