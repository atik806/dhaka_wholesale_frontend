"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { fetchCategories } from "@/src/lib/api";
import type { Category } from "@/src/types/product";
import { ProductForm, colorsForApi, type ProductFormValues } from "@/src/components/admin/ProductForm";
import { BackLink, PageTitle } from "@/src/components/admin/operations/shared";
import { Skeleton } from "@/src/components/ui/Skeleton";
import { useToast } from "@/src/providers/ToastProvider";
import { adminFetcher } from "@/src/lib/admin-api";

export default function NewProductPage() {
  const router = useRouter();
  const { addToast } = useToast();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);
  const [categoriesLoading, setCategoriesLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetchCategories(undefined, true)
      .then((cats) => { if (active) setCategories(cats); })
      .catch(() => { if (active) addToast("Failed to load categories", "error"); })
      .finally(() => { if (active) setCategoriesLoading(false); });
    return () => { active = false; };
  }, [addToast]);

  const handleSubmit = async (values: ProductFormValues) => {
    setLoading(true);
    try {
      const body: Record<string, unknown> = {
        name: values.name,
        description: values.description,
        price: Number(values.price),
        original_price: values.original_price ? Number(values.original_price) : null,
        category_id: values.category_id,
        images: values.images.split(",").map((s) => s.trim()).filter(Boolean),
        stock_quantity: Number(values.stock_quantity),
        is_new: values.is_new,
        is_featured: values.is_featured,
      };
      if (values.tags.trim()) {
        body.tags = values.tags.split(",").map((s) => s.trim()).filter(Boolean);
      }
      if (values.sizes.trim()) {
        body.sizes = values.sizes.split(",").map((s) => s.trim()).filter(Boolean);
      }
      const colors = colorsForApi(values.colors, values.images);
      if (colors.length) body.colors = colors;
      await adminFetcher("/products", {
        method: "POST",
        body: JSON.stringify(body),
      });
      addToast(`${values.name} is in the shop`, "success");
      router.push("/admin/products");
    } catch (err) {
      addToast(err instanceof Error ? err.message : "Failed to create product", "error");
    } finally {
      setLoading(false);
    }
  };

  if (categoriesLoading) {
    return (
      <div role="status" aria-label="Loading">
        <Skeleton className="mb-6 h-11 w-64" />
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]"><Skeleton className="h-[36rem] rounded-2xl" /><Skeleton className="h-96 rounded-2xl" /></div>
      </div>
    );
  }

  return (
    <div>
      <BackLink href="/admin/products">All products</BackLink>
      <PageTitle title="New product" description="It goes live in the shop as soon as you add it." />
      <ProductForm onSubmit={handleSubmit} loading={loading} categories={categories} mode="create" />
    </div>
  );
}
