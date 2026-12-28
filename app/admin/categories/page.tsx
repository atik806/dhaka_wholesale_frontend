"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Plus, Pencil, Trash2, ChevronDown } from "lucide-react";
import Image from "@/src/components/ui/Image";
import { useSWRConfig } from "swr";
import { fetchCategoryTree } from "@/src/lib/api";
import { CategoryForm, type CategoryFormData } from "@/src/components/admin/CategoryForm";
import { useConfirm } from "@/src/components/admin/ConfirmDialog";
import { RowButton } from "@/src/components/admin/DataTable";
import { ErrorMessage, LoadingRows, Nothing, PageTitle, Panel } from "@/src/components/admin/operations/shared";
import { Button } from "@/src/components/ui/Button";
import { adminFetcher } from "@/src/lib/admin-api";
import { EASE_SOFT } from "@/src/lib/motion";
import { useToast } from "@/src/providers/ToastProvider";
import { countCategoryProducts } from "@/src/lib/category-tree";
import { cn } from "@/src/lib/utils";

interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  image: string;
  productCount: number;
  description: string;
  parentId: string | null;
  children?: CategoryItem[];
}

/** Its own products plus those in the categories inside it. */
const products = (cat: CategoryItem) => {
  const count = countCategoryProducts(cat);
  return `${count} ${count === 1 ? "product" : "products"}`;
};

export default function CategoriesPage() {
  const { mutate } = useSWRConfig();
  const { confirm, dialog } = useConfirm();
  const { addToast } = useToast();
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryItem | null>(null);
  // A fresh form each time it opens, kept while it slides away.
  const [formKey, setFormKey] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [folded, setFolded] = useState<Record<string, boolean>>({});

  const load = async () => {
    try {
      const tree = await fetchCategoryTree(undefined, true);
      setCategories(tree);
      setError("");
      // Keep customer menus and parent pages aligned with admin edits.
      await mutate("/categories?tree=true", tree, { revalidate: false });
      await mutate(
        (key) => typeof key === "string" && (key === "/categories" || key.startsWith("/categories/") || key.startsWith("/products?")),
        undefined,
        { revalidate: true },
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "The categories could not be loaded");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const tree = await fetchCategoryTree(undefined, true);
        if (active) setCategories(tree);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "The categories could not be loaded");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  // A refused save throws, so the form stays open and shows why.
  const handleSave = async (data: CategoryFormData) => {
    setSubmitting(true);
    try {
      const body: Record<string, unknown> = { ...data };
      if (body.parent_id === undefined) delete body.parent_id;
      await adminFetcher(editing ? `/categories/${editing.id}` : "/categories", {
        method: editing ? "PATCH" : "POST",
        body: JSON.stringify(body),
      });
      addToast(editing ? "Changes saved" : `${data.name} is in the shop`, "success");
      await load();
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (category: CategoryItem) => {
    const ok = await confirm(`Delete ${category.name}?`, "Only an empty category can be deleted. Move its products and the categories inside it first.", { confirmLabel: "Delete", danger: true });
    if (!ok) return;
    try {
      await adminFetcher(`/categories/${category.id}`, { method: "DELETE" });
      addToast(`${category.name} deleted`, "success");
      await load();
    } catch (err) {
      addToast(err instanceof Error ? err.message : "The category was not deleted", "error");
    }
  };

  const openForm = (category: CategoryItem | null) => {
    setEditing(category);
    setFormKey((key) => key + 1);
    setFormOpen(true);
  };

  const toggle = (id: string) => setFolded((prev) => ({ ...prev, [id]: !prev[id] }));

  const rows: { cat: CategoryItem; depth: number }[] = [];
  const collect = (nodes: CategoryItem[], depth: number) => {
    for (const cat of nodes) {
      rows.push({ cat, depth });
      if (cat.children?.length && !folded[cat.id]) collect(cat.children, depth + 1);
    }
  };
  collect(categories, 0);

  return (
    <div>
      {dialog}
      <PageTitle title="Categories" description="How the shop is sorted. Put a category inside another one to make a group.">
        <Button onClick={() => openForm(null)} className="sheen"><Plus className="h-4 w-4" />Add category</Button>
      </PageTitle>

      {error && (
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <div className="min-w-0 flex-1"><ErrorMessage message={error} /></div>
          <Button variant="outline" onClick={() => void load()}>Try again</Button>
        </div>
      )}

      {loading ? <LoadingRows rows={7} /> : rows.length === 0 ? !error && (
        <Panel>
          <Nothing title="No categories yet" description="Add the first one, then choose it on each product." />
        </Panel>
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-2xl bg-surface shadow-[0_0_0_1px_var(--line)]">
          <AnimatePresence initial={false}>
            {rows.map(({ cat, depth }, i) => (
              <motion.li
                key={cat.id}
                layout="position"
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, transition: { duration: 0.12 } }}
                transition={{ duration: 0.35, ease: EASE_SOFT }}
              >
                <div className="enter flex items-center gap-3 px-3 py-3 transition-colors duration-200 hover:bg-surface-2 sm:gap-4 sm:px-5" style={{ "--d": `${Math.min(i, 12) * 28}ms`, paddingLeft: depth ? `calc(${depth} * clamp(1.75rem, 5vw, 4rem) + 0.75rem)` : undefined } as React.CSSProperties}>
                  <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-surface-3">
                    {cat.image && <Image src={cat.image} alt="" fill className="object-cover" sizes="48px" onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 text-[15px] font-semibold leading-snug text-fg">{cat.name}</span>
                    <span className="block truncate text-[13px] text-muted">
                      <span className="tabular">{products(cat)}</span>
                      <span className="max-sm:hidden">{cat.description && `, ${cat.description}`}</span>
                    </span>
                  </span>
                  <Link href={`/shop/${cat.slug}`} target="_blank" className="link-draw shrink-0 font-mono text-[13px] text-muted hover:text-fg max-lg:hidden">/shop/{cat.slug}</Link>
                  {!!cat.children?.length && (
                    <button type="button" onClick={() => toggle(cat.id)} aria-expanded={!folded[cat.id]} aria-label={`${folded[cat.id] ? "Show" : "Hide"} what is inside ${cat.name}`} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-3 hover:text-fg">
                      <ChevronDown className={cn("h-4 w-4 transition-transform duration-300 ease-soft", folded[cat.id] && "-rotate-90")} />
                    </button>
                  )}
                  <span className="flex shrink-0">
                    <RowButton aria-label={`Edit ${cat.name}`} onClick={() => openForm(cat)}><Pencil className="h-4 w-4" /></RowButton>
                    <RowButton danger aria-label={`Delete ${cat.name}`} onClick={() => void handleDelete(cat)}><Trash2 className="h-4 w-4" /></RowButton>
                  </span>
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}

      <CategoryForm
        key={formKey}
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        onSubmit={handleSave}
        initialData={editing ? {
          id: editing.id,
          name: editing.name,
          slug: editing.slug,
          description: editing.description,
          image_url: editing.image,
          parent_id: editing.parentId ?? "",
        } : undefined}
        loading={submitting}
      />
    </div>
  );
}
