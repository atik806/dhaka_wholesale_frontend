"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Plus, Trash2 } from "lucide-react";
import Image from "@/src/components/ui/Image";
import type { Category, Product, ProductColor } from "@/src/types/product";
import { Button } from "@/src/components/ui/Button";
import { ImageUpload } from "@/src/components/admin/ImageUpload";
import { CheckTile, Field, Panel, inputClass } from "@/src/components/admin/operations/shared";
import { ProductCard } from "@/src/components/product/ProductCard";
import { nudge } from "@/src/lib/motion";
import { cn } from "@/src/lib/utils";
import {
  STOCK_STATUS_LABELS,
  parseStockQuantity,
  stockStatusFor,
} from "@/src/lib/inventory";

export interface ProductFormValues {
  name: string;
  description: string;
  price: number | "";
  original_price: number | "";
  category_id: string;
  images: string;
  /** Exact units on hand; the In/Low/Out label is derived from it. */
  stock_quantity: number | "";
  tags: string;
  sizes: string;
  colors: ProductColor[];
  is_new: boolean;
  is_featured: boolean;
}

interface ProductFormProps {
  initialValues?: Partial<ProductFormValues>;
  onSubmit: (values: ProductFormValues) => Promise<void>;
  loading?: boolean;
  categories: Category[];
  mode: "create" | "edit";
}

export function ProductForm({
  initialValues,
  onSubmit,
  loading,
  categories,
  mode,
}: ProductFormProps) {
  const [form, setForm] = useState<ProductFormValues>({
    name: initialValues?.name ?? "",
    description: initialValues?.description ?? "",
    price: initialValues?.price ?? "",
    original_price: initialValues?.original_price ?? "",
    category_id: initialValues?.category_id ?? "",
    images: initialValues?.images ?? "",
    stock_quantity: initialValues?.stock_quantity ?? "",
    tags: initialValues?.tags ?? "",
    sizes: initialValues?.sizes ?? "",
    colors: initialValues?.colors ?? [],
    is_new: initialValues?.is_new ?? false,
    is_featured: initialValues?.is_featured ?? false,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const formRef = useRef<HTMLFormElement>(null);

  const validate = (): boolean => {
    const errs: Record<string, string> = {};
    if (!form.name.trim()) errs.name = "Give the product a name";
    if (!form.description.trim()) errs.description = "Write a short description";
    else if (form.description.trim().length < 10)
      errs.description = "Write at least 10 letters";
    if (form.price === "" || Number(form.price) <= 0)
      errs.price = "Enter a price above 0";
    if (!form.category_id) errs.category_id = "Choose a category";
    const quantity = parseStockQuantity(form.stock_quantity);
    if (typeof quantity === "string") errs.stock_quantity = quantity;
    const parsedImages = form.images
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (parsedImages.length === 0)
      errs.images = "Add at least one photo";
    if (form.colors.some((c) => !c.name.trim()))
      errs.colors = "Every colour needs a name";
    else if (
      new Set(form.colors.map((c) => c.name.trim().toLowerCase())).size <
      form.colors.length
    )
      errs.colors = "Colour names must be different";
    setErrors(errs);
    if (Object.keys(errs).length === 0) return true;
    // Bring the first problem into view once it is marked.
    requestAnimationFrame(() => {
      const first = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
      nudge(first ?? null);
      first?.focus({ preventScroll: true });
    });
    return false;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    await onSubmit(form);
  };

  const update = (
    key: keyof ProductFormValues,
    value: string | boolean | number | string[] | ProductColor[],
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key as string]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key as string];
        return next;
      });
    }
  };

  const photos = form.images.split(",").map((s) => s.trim()).filter(Boolean);
  const list = (text: string) => text.split(",").map((s) => s.trim()).filter(Boolean);
  const quantity = parseStockQuantity(form.stock_quantity);
  const price = Number(form.price) || 0;
  const oldPrice = Number(form.original_price) || 0;
  const saving = oldPrice > price && price > 0 ? Math.round((1 - price / oldPrice) * 100) : 0;
  const preview: Product = {
    id: "preview",
    slug: "",
    name: form.name || "Product name",
    category: "",
    price,
    originalPrice: saving > 0 ? oldPrice : undefined,
    images: photos,
    rating: 0,
    reviewCount: 0,
    stock: typeof quantity === "number" ? stockStatusFor(quantity) : "in-stock",
    description: "",
    tags: [],
    variants: { colors: form.colors.filter((c) => c.name) },
    isNew: form.is_new,
    createdAt: "",
  };

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate>
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-6">
          <Panel title="Photos" description="The cover is what shoppers see first in the shop.">
            <div tabIndex={-1} aria-invalid={errors.images ? true : undefined} className="outline-none">
              <ImageUpload value={photos} onChange={(urls) => update("images", urls.join(", "))} />
              {errors.images && <p role="alert" className="mt-2 text-sm font-medium text-danger">{errors.images}</p>}
            </div>
          </Panel>

          <Panel title="Name and price">
            <Field label="Product name" error={errors.name}>
              <input type="text" value={form.name} onChange={(e) => update("name", e.target.value)} placeholder="Crystal Floral Hair Claw Clip" className={inputClass} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Price (৳)" error={errors.price}>
                <input type="number" inputMode="decimal" step="0.01" min="0" value={form.price} onChange={(e) => update("price", e.target.value ? Number(e.target.value) : "")} placeholder="0" className={cn(inputClass, "tabular")} />
              </Field>
              <Field label="Old price (৳), optional" hint={saving > 0 ? `Shoppers see ${saving}% off.` : oldPrice > 0 ? "Must be higher than the price to show a discount." : "Shown crossed out next to the price."}>
                <input type="number" inputMode="decimal" step="0.01" min="0" value={form.original_price} onChange={(e) => update("original_price", e.target.value ? Number(e.target.value) : "")} placeholder="0" className={cn(inputClass, "tabular")} />
              </Field>
            </div>
            <Field label="Description" error={errors.description} hint={`${form.description.trim().length} letters. Say what it is made of, how big it is and what comes in the box.`}>
              <textarea value={form.description} onChange={(e) => update("description", e.target.value)} rows={5} className={inputClass} />
            </Field>
          </Panel>

          <Panel title="Colours and sizes">
            <ColorsEditor colors={form.colors} images={photos} onChange={(colors) => update("colors", colors)} error={errors.colors} />
            <Field label="Sizes, with a comma between them" hint={list(form.sizes).length ? <Chips items={list(form.sizes)} /> : "Leave this empty when there is only one size."}>
              <input type="text" value={form.sizes} onChange={(e) => update("sizes", e.target.value)} placeholder="S, M, L" className={inputClass} />
            </Field>
          </Panel>
        </div>

        <aside className="min-w-0 space-y-6 xl:sticky xl:top-22">
          <Panel title="In the shop">
            <Field label="Category" error={errors.category_id}>
              <select value={form.category_id} onChange={(e) => update("category_id", e.target.value)} className={inputClass}>
                <option value="">Choose one</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </Field>
            <Field
              label="Units in stock"
              error={errors.stock_quantity}
              hint={mode === "edit" ? <>Change stock in <Link href="/admin/inventory" className="font-semibold text-link hover:underline">Inventory</Link>, so the reason is kept.</> : typeof quantity === "number" ? `Shoppers see: ${STOCK_STATUS_LABELS[stockStatusFor(quantity)]}` : "Orders lower this number by themselves."}
            >
              <input disabled={mode === "edit"} type="number" step="1" min="0" inputMode="numeric" value={form.stock_quantity} onChange={(e) => update("stock_quantity", e.target.value === "" ? "" : Number(e.target.value))} placeholder="0" className={cn(inputClass, "tabular")} />
            </Field>
            <div className="space-y-2.5">
              <CheckTile label="New arrival" description="Gets a New badge." checked={form.is_new} onChange={(e) => update("is_new", e.target.checked)} />
              <CheckTile label="Featured" description="Shown on the homepage." checked={form.is_featured} onChange={(e) => update("is_featured", e.target.checked)} />
            </div>
            <Field label="Search words, with a comma between them" hint={list(form.tags).length ? <Chips items={list(form.tags)} /> : "Other names people may type."}>
              <input type="text" value={form.tags} onChange={(e) => update("tags", e.target.value)} placeholder="claw, jaw clip, gift" className={inputClass} />
            </Field>
          </Panel>
          <Panel title="Preview" className="max-xl:hidden">
            <div inert className="mx-auto w-56"><ProductCard product={preview} /></div>
          </Panel>
        </aside>
      </div>

      <div className="sticky bottom-0 z-20 -mx-4 mt-6 flex items-center justify-between gap-4 border-t border-line bg-canvas px-4 py-3 sm:-mx-6 sm:px-6">
        <p role="status" className="min-w-0 truncate text-sm font-medium text-danger">
          {Object.keys(errors).length > 0 && (Object.keys(errors).length === 1 ? "One thing needs a look" : `${Object.keys(errors).length} things need a look`)}
        </p>
        <Button type="submit" loading={loading} className="sheen">
          {loading ? (mode === "create" ? "Adding" : "Saving") : mode === "create" ? "Add to the shop" : "Save changes"}
        </Button>
      </div>
    </form>
  );
}

const Chips = ({ items }: { items: string[] }) => (
  <span className="flex flex-wrap gap-1.5 pt-0.5">
    {items.map((item, i) => <span key={item + i} className="pop rounded-full bg-surface-3 px-3 py-1 text-[13px] font-semibold text-fg">{item}</span>)}
  </span>
);

const HEX = /^#[0-9a-f]{6}$/i;

/**
 * One row per colour: name, swatch colour and the product photo that shows
 * it. Customers who pick the colour see that photo.
 */
function ColorsEditor({
  colors,
  images,
  onChange,
  error,
}: {
  colors: ProductColor[];
  images: string[];
  onChange: (colors: ProductColor[]) => void;
  error?: string;
}) {
  const set = (i: number, patch: Partial<ProductColor>) =>
    onChange(colors.map((c, j) => (j === i ? { ...c, ...patch } : c)));

  return (
    <div tabIndex={-1} aria-invalid={error ? true : undefined} className="outline-none">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="min-w-0 flex-1 basis-64 text-sm text-muted">
          {colors.length === 0 ? "No colours yet, so shoppers order without choosing one." : "Shoppers must pick one of these. Tapping a colour shows its photo."}
        </p>
        <Button type="button" variant="outline" size="sm" onClick={() => onChange([...colors, { name: "", hex: "#d98a8a" }])}>
          <Plus className="h-4 w-4" />
          Add colour
        </Button>
      </div>

      <ul className={colors.length ? "mt-3 divide-y divide-line border-y border-line" : ""}>
        {colors.map((color, i) => {
          const missingPhoto = color.image && !images.includes(color.image);
          const label = color.name || `colour ${i + 1}`;
          return (
            <li key={i} className="enter py-4 [animation-duration:.4s]">
              <div className="flex items-center gap-3">
                <label className="relative h-11 w-11 shrink-0 cursor-pointer rounded-full shadow-[0_0_0_1px_var(--line-strong)] transition-transform duration-300 ease-swing hover:scale-110 has-focus-visible:outline-2 has-focus-visible:outline-accent" style={{ background: HEX.test(color.hex) ? color.hex : "#000000" }}>
                  <input
                    type="color"
                    value={HEX.test(color.hex) ? color.hex : "#000000"}
                    onChange={(e) => set(i, { hex: e.target.value })}
                    aria-label={`Swatch for ${label}`}
                    className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                  />
                </label>
                <input
                  type="text"
                  value={color.name}
                  onChange={(e) => set(i, { name: e.target.value })}
                  placeholder="Colour name, e.g. Purple"
                  aria-label={`Name of colour ${i + 1}`}
                  aria-invalid={error && !color.name.trim() ? true : undefined}
                  className={inputClass}
                />
                <button
                  type="button"
                  onClick={() => onChange(colors.filter((_, j) => j !== i))}
                  aria-label={`Remove ${label}`}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-danger-soft hover:text-danger"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              {images.length > 0 && (
                <div role="group" aria-label={`Photo for ${label}`} className="mt-3 flex flex-wrap items-center gap-2 sm:pl-14">
                  {images.map((url, n) => (
                    <button
                      key={url}
                      type="button"
                      onClick={() => set(i, { image: color.image === url ? undefined : url })}
                      aria-pressed={color.image === url}
                      aria-label={`Use photo ${n + 1}`}
                      className={cn("relative h-14 w-12 overflow-hidden rounded-lg bg-surface-2 transition duration-200 ease-soft", color.image === url ? "shadow-[0_0_0_2px_var(--surface),0_0_0_4px_var(--accent)]" : "opacity-60 hover:opacity-100")}
                    >
                      <Image src={url} alt="" fill sizes="56px" className="object-cover" />
                    </button>
                  ))}
                  <span className={cn("ml-1 text-[13px]", missingPhoto ? "font-medium text-danger" : "text-muted")}>
                    {missingPhoto ? "Its photo was removed, pick another" : color.image ? "" : "Tap the photo that shows it"}
                  </span>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {error && <p role="alert" className="mt-2 text-sm font-medium text-danger">{error}</p>}
    </div>
  );
}

/** Colours as the API expects them: trimmed, with photos that still belong to the product. */
export function colorsForApi(
  colors: ProductColor[],
  images: string,
): ProductColor[] {
  const photos = images
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return colors
    .filter((c) => c.name.trim())
    .map((c) => ({
      name: c.name.trim(),
      hex: c.hex,
      ...(c.image && photos.includes(c.image) ? { image: c.image } : {}),
    }));
}
