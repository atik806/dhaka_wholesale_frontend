"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { fetchProductBySlug, fetchCategories } from "@/src/lib/api";
import type { Product, Category } from "@/src/types/product";
import {
  ProductForm,
  colorsForApi,
  type ProductFormValues,
} from "@/src/components/admin/ProductForm";
import { BackLink, Nothing, PageTitle } from "@/src/components/admin/operations/shared";
import { buttonClasses } from "@/src/components/ui/Button";
import { Skeleton } from "@/src/components/ui/Skeleton";
import { useToast } from "@/src/providers/ToastProvider";
import { adminFetcher } from "@/src/lib/admin-api";

function productToFormValues(
  product: Product,
  categories: Category[],
): Partial<ProductFormValues> {
  const cat = categories.find((c) => c.name === product.category);
  return {
    name: product.name,
    description: product.description,
    price: product.basePrice ?? product.price,
    original_price: product.baseOriginalPrice ?? "",
    category_id: cat?.id || "",
    images: product.images?.join(", ") || "",
    // The storefront mapping hides a non-positive counter, so 0 is only
    // known for an out-of-stock product; otherwise ask for the real count.
    stock_quantity:
      product.stockQuantity ?? (product.stock === "out-of-stock" ? 0 : ""),
    tags: product.tags?.join(", ") || "",
    sizes: product.variants?.sizes?.join(", ") || "",
    colors: product.variants?.colors ?? [],
    is_new: product.isNew || false,
    is_featured: product.isFeatured || false,
  };
}

export default function EditProductPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { addToast } = useToast();
  const [product, setProduct] = useState<Product | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let active = true;
    const slug = params.id;
    Promise.all([fetchProductBySlug(slug), fetchCategories(undefined, true)])
      .then(([prod, cats]) => {
        if (!active) return;
        if (!prod) {
          setNotFound(true);
          return;
        }
        setProduct(prod);
        setCategories(cats);
      })
      .catch(() => {
        if (active) addToast("Failed to load product", "error");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [params.id, addToast]);

  const handleSubmit = async (values: ProductFormValues) => {
    if (!product) return;
    setSaving(true);
    try {
      const body: Record<string, unknown> = {
        name: values.name,
        description: values.description,
        price: Number(values.price),
        original_price: values.original_price
          ? Number(values.original_price)
          : null,
        category_id: values.category_id,
        images: values.images
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        is_new: values.is_new,
        is_featured: values.is_featured,
      };
      // Always sent, so emptying a list clears it.
      const list = (text: string) => text.split(",").map((s) => s.trim()).filter(Boolean);
      body.tags = list(values.tags);
      body.sizes = list(values.sizes);
      body.colors = colorsForApi(values.colors, values.images);
      await adminFetcher(`/products/${product.id}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      });
      addToast("Changes saved", "success");
      router.push("/admin/products");
    } catch (err) {
      addToast(
        err instanceof Error ? err.message : "Failed to update product",
        "error",
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div role="status" aria-label="Loading">
        <Skeleton className="mb-6 h-11 w-64" />
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]"><Skeleton className="h-[36rem] rounded-2xl" /><Skeleton className="h-96 rounded-2xl" /></div>
      </div>
    );
  }

  if (notFound || !product) {
    return (
      <Nothing title="This product is not here" description="It may have been deleted, or the server did not answer." drawing="search">
        <Link href="/admin/products" className={buttonClasses({ variant: "outline" })}>All products</Link>
      </Nothing>
    );
  }

  return (
    <div>
      <BackLink href="/admin/products">All products</BackLink>
      <PageTitle title={product.name}>
        <Link href={`/product/${product.slug}`} target="_blank" className={buttonClasses({ variant: "outline" })}><ExternalLink className="h-4 w-4" />See it in the shop</Link>
      </PageTitle>
      <ProductForm
        key={product.id}
        initialValues={productToFormValues(product, categories)}
        onSubmit={handleSubmit}
        loading={saving}
        categories={categories}
        mode="edit"
      />
    </div>
  );
}
