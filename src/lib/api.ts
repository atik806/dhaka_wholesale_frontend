import type { Product, Category } from '@/src/types/product';
import { normalizeWhatsAppSettings, type WhatsAppSettings } from './whatsapp';
import type { FlashSale } from './offers';

import { API_BASE } from './constants';
import { authFetch } from './auth-api';
import { STORE_DEPARTMENT_SLUG, storeCategories, storeCategoryTree } from './category-priority';

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  meta?: { total: number; page: number; limit: number; totalPages: number };
}

export interface BackendProduct {
  id: string;
  slug: string;
  name: string;
  description?: string;
  price: number;
  base_price?: number;
  base_original_price?: number | null;
  original_price: number | null;
  category_id: string;
  images: string[];
  rating: number;
  review_count: number;
  stock: string;
  stock_quantity?: number | null;
  tags?: string[];
  sizes?: string[];
  colors?: { name: string; hex: string; image?: string | null }[];
  is_new: boolean;
  is_featured: boolean;
  created_at: string;
  categories?: { name: string; slug: string } | null;
}

export interface BackendCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  image_url: string;
  product_count: number;
  parent_id: string | null;
  children?: BackendCategory[];
}

export function mapProduct(p: BackendProduct): Product {
  const sizes = p.sizes ?? [];
  const colors = p.colors ?? [];
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    category: p.categories?.name ?? 'Uncategorized',
    categorySlug: p.categories?.slug,
    price: p.price,
    basePrice: p.base_price ?? p.price,
    baseOriginalPrice: p.base_original_price !== undefined ? p.base_original_price : p.original_price,
    originalPrice: p.original_price ?? undefined,
    images: p.images ?? [],
    rating: p.rating ?? 0,
    reviewCount: p.review_count ?? 0,
    stock: (['in-stock', 'low-stock', 'out-of-stock'].includes(p.stock) ? p.stock : 'in-stock') as Product['stock'],
    // Only trust a positive counter — `stock_quantity` drifts to 0/negative over
    // a product's life while the shop still lists it via the `stock` enum.
    stockQuantity: typeof p.stock_quantity === 'number' && p.stock_quantity > 0 ? p.stock_quantity : undefined,
    description: p.description ?? '',
    tags: p.tags ?? [],
    variants: {
      sizes: sizes.length > 0 ? sizes : undefined,
      colors:
        colors.length > 0
          ? colors.map((c) => ({ name: c.name, hex: c.hex, image: c.image || undefined }))
          : undefined,
    },
    isNew: p.is_new ?? undefined,
    isFeatured: p.is_featured ?? undefined,
    createdAt: p.created_at,
  };
}

export function mapCategory(c: BackendCategory): Category {
  return {
    id: c.id,
    name: c.name,
    slug: c.slug,
    image: c.image_url ?? '',
    productCount: c.product_count,
    description: c.description ?? '',
    parentId: c.parent_id ?? null,
    children: c.children ? c.children.map(mapCategory) : undefined,
  };
}

async function fetcher<T>(url: string, signal?: AbortSignal): Promise<ApiResponse<T>> {
  const res = await fetch(`${API_BASE}${url}`, { signal });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    const error = new Error(err.message || `HTTP ${res.status}`) as Error & { status?: number };
    error.status = res.status;
    throw error;
  }
  return res.json();
}

function isNotFound(err: unknown): boolean {
  return (err as { status?: number })?.status === 404;
}

export interface ProductQueryParams {
  onSale?: boolean;
  search?: string;
  category?: string;
  /** Multi-category selection (slugs). Takes precedence over `category`. */
  categories?: string[];
  priceMin?: number;
  priceMax?: number;
  minRating?: number;
  sort?: string;
  page?: number;
  limit?: number;
  ids?: string[];
  /** Admin only: include products from departments hidden from shoppers. */
  includeHidden?: boolean;
}

export interface ProductListResult {
  products: Product[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export async function fetchProducts(params: ProductQueryParams = {}, signal?: AbortSignal): Promise<ProductListResult> {
  const qs = new URLSearchParams();
  if (params.onSale) qs.set('onSale', 'true');
  if (params.search) qs.set('search', params.search);
  if (params.categories && params.categories.length > 0) {
    params.categories.forEach((cat) => qs.append('categories', cat));
  } else if (params.category) {
    qs.set('category', params.category);
  } else if (!params.includeHidden && !params.ids?.length) {
    // Shoppers only see the store's department; Others stays admin-only.
    qs.set('category', STORE_DEPARTMENT_SLUG);
  }
  if (params.priceMin !== undefined) qs.set('priceMin', String(params.priceMin));
  if (params.priceMax !== undefined) qs.set('priceMax', String(params.priceMax));
  if (params.minRating !== undefined) qs.set('minRating', String(params.minRating));
  if (params.sort && params.sort !== 'popular') qs.set('sort', params.sort);
  if (params.page && params.page > 1) qs.set('page', String(params.page));
  if (params.limit) qs.set('limit', String(params.limit));
  if (params.ids && params.ids.length > 0) {
    params.ids.forEach((id) => qs.append('ids', id));
  }

  const q = qs.toString();
  const res = await fetcher<BackendProduct[]>(`/products${q ? `?${q}` : ''}`, signal);
  return {
    products: (res.data || []).map(mapProduct),
    total: res.meta?.total || 0,
    page: res.meta?.page || 1,
    limit: res.meta?.limit || 12,
    totalPages: res.meta?.totalPages || 0,
  };
}

export async function fetchProductBySlug(slug: string, signal?: AbortSignal): Promise<Product | null> {
  try {
    const res = await fetcher<BackendProduct>(`/products/${encodeURIComponent(slug)}`, signal);
    return res.data ? mapProduct(res.data) : null;
  } catch (err) {
    if (isNotFound(err)) return null;
    throw err;
  }
}

export async function fetchRelatedProducts(slug: string, signal?: AbortSignal): Promise<Product[]> {
  const res = await fetcher<BackendProduct[]>(`/products/${encodeURIComponent(slug)}/related`, signal);
  return (res.data || []).map(mapProduct);
}

export async function fetchFeaturedProducts(signal?: AbortSignal): Promise<Product[]> {
  const [res, store] = await Promise.all([
    fetcher<BackendProduct[]>('/products/featured', signal),
    fetchProducts({ limit: 100 }, signal),
  ]);
  return onlyStoreProducts((res.data || []).map(mapProduct), store.products);
}

/** Keeps only products the storefront lists (drops the hidden Others department). */
export function onlyStoreProducts(products: Product[], storeProducts: Product[]): Product[] {
  const slugs = new Set(storeProducts.map((p) => p.slug));
  return products.filter((p) => slugs.has(p.slug));
}

export interface CategoryListResult {
  categories: Category[];
}

/** Storefront categories; pass includeHidden (admin) to also get Others. */
export async function fetchCategories(signal?: AbortSignal, includeHidden = false): Promise<Category[]> {
  const res = await fetcher<BackendCategory[]>('/categories', signal);
  const all = (res.data || []).map(mapCategory);
  return includeHidden ? all : storeCategories(all);
}

export async function fetchCategoryBySlug(slug: string, signal?: AbortSignal): Promise<Category | null> {
  try {
    const res = await fetcher<BackendCategory>(`/categories/${encodeURIComponent(slug)}`, signal);
    return res.data ? mapCategory(res.data) : null;
  } catch (err) {
    if (isNotFound(err)) return null;
    throw err;
  }
}

/** Storefront category tree; pass includeHidden (admin) to also get Others. */
export async function fetchCategoryTree(signal?: AbortSignal, includeHidden = false): Promise<Category[]> {
  const res = await fetcher<BackendCategory[]>('/categories?tree=true', signal);
  const tree = (res.data || []).map(mapCategory);
  return includeHidden ? tree : storeCategoryTree(tree);
}

export async function submitReport(data: {
  message: string;
  screenshot_url?: string | null;
  page_url: string;
  priority?: string;
}): Promise<void> {
  const res = await fetch(`${API_BASE}/reports`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || 'Failed to submit report');
  }
}

export async function uploadReportScreenshot(file: File): Promise<string> {
  const formData = new FormData();
  formData.append('file', file);
  const res = await fetch(`${API_BASE}/upload/report-screenshot`, {
    method: 'POST',
    body: formData,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || 'Failed to upload screenshot');
  }
  const json = await res.json();
  return json.data?.url || json.url;
}

export interface Review {
  id: string;
  product_id: string;
  user_id: string;
  rating: number;
  text: string;
  created_at: string;
  updated_at: string;
  profiles: { name: string; avatar_url: string | null } | null;
}

export interface RecentReview extends Review {
  products: { name: string; slug: string; images: string[] } | null;
}

export interface PromoBannerData {
  badge?: string;
  title?: string;
  subtitle?: string;
  button_text?: string;
  button_link?: string;
  enabled?: boolean;
  starts_at?: string;
  ends_at?: string;
}

export async function fetchFlashSale(signal?: AbortSignal): Promise<FlashSale | null> {
  const response = await fetcher<FlashSale | null>('/offers', signal);
  return response.data;
}

export async function fetchPromoBanner(signal?: AbortSignal): Promise<PromoBannerData | null> {
  const res = await fetch(`${API_BASE}/site-settings/promo_banner`, { signal });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error('Failed to load promo banner');
  const json = await res.json();
  return json.data ?? json;
}

export async function fetchWhatsAppNumbers(signal?: AbortSignal): Promise<WhatsAppSettings> {
  const res = await fetch(`${API_BASE}/site-settings/whatsapp_numbers`, { signal });
  // 404 = no numbers saved yet; the storefront simply hides WhatsApp.
  if (res.status === 404) return { numbers: [] };
  if (!res.ok) throw new Error('Failed to load WhatsApp numbers');
  const json = await res.json();
  return normalizeWhatsAppSettings(json.data ?? json);
}

export async function fetchRecentReviews(signal?: AbortSignal): Promise<RecentReview[]> {
  try {
    const [res, store] = await Promise.all([
      fetch(`${API_BASE}/reviews/recent`, { signal }),
      fetchProducts({ limit: 100 }, signal),
    ]);
    if (!res.ok) return [];
    const json = await res.json();
    return onlyStoreReviews((json.data ?? []) as RecentReview[], store.products);
  } catch {
    return [];
  }
}

export interface ReviewsResult {
  data: Review[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}

export async function fetchReviewsByProduct(
  productId: string,
  page = 1,
  limit = 20,
  signal?: AbortSignal,
): Promise<ReviewsResult> {
  const res = await fetch(
    `${API_BASE}/products/${encodeURIComponent(productId)}/reviews?page=${page}&limit=${limit}`,
    { signal },
  );
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || `HTTP ${res.status}`);
  }
  return res.json();
}

export async function submitReview(
  productId: string,
  rating: number,
  text: string,
): Promise<Review> {
  const res = await authFetch(`${API_BASE}/products/${encodeURIComponent(productId)}/reviews`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ rating, text }),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.message || 'Failed to submit review');
  return json.data || json;
}

/** Drops reviews of products the storefront hides (the Others department). */
export function onlyStoreReviews(reviews: RecentReview[], storeProducts: Product[]): RecentReview[] {
  const slugs = new Set(storeProducts.map((p) => p.slug));
  return reviews.filter((r) => r.products && slugs.has(r.products.slug));
}
