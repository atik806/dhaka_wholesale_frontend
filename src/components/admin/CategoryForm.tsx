"use client";

import { useId, useMemo, useState } from "react";
import { Button } from "@/src/components/ui/Button";
import { Modal } from "@/src/components/ui/Modal";
import { slugify } from "@/src/lib/utils";
import { useCategories } from "@/src/hooks/useApi";
import { ImageUpload } from "./ImageUpload";
import { ErrorMessage, Field, inputClass } from "./operations/shared";
import type { Category } from "@/src/types/product";

export interface CategoryFormData {
  name: string;
  slug: string;
  description: string;
  image_url: string;
  parent_id?: string | null;
}

interface CategoryFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CategoryFormData) => Promise<void>;
  initialData?: Record<string, unknown>;
  loading?: boolean;
}

export function CategoryForm({ isOpen, onClose, onSubmit, initialData, loading }: CategoryFormProps) {
  const formId = useId();
  const { data: allCategories = [] } = useCategories(undefined, true);
  const [name, setName] = useState((initialData?.name as string) ?? "");
  const [slug, setSlug] = useState((initialData?.slug as string) ?? "");
  const [description, setDescription] = useState((initialData?.description as string) ?? "");
  const [imageUrl, setImageUrl] = useState((initialData?.image_url as string) ?? "");
  const [parentId, setParentId] = useState<string>((initialData?.parent_id as string) ?? "");
  const [error, setError] = useState("");
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);

  const editingId = initialData?.id as string | undefined;

  // Build a children map so we can render the tree and protect against cycles.
  const childrenMap = useMemo(() => {
    const map: Record<string, Category[]> = {};
    for (const cat of allCategories) {
      if (cat.parentId) (map[cat.parentId] ??= []).push(cat);
    }
    return map;
  }, [allCategories]);

  // A category cannot be its own parent or the parent of one of its descendants.
  const forbiddenIds = useMemo(() => {
    const set = new Set<string>();
    if (!editingId) return set;
    set.add(editingId);
    const stack = [...(childrenMap[editingId] ?? [])];
    while (stack.length > 0) {
      const cur = stack.pop()!;
      set.add(cur.id);
      stack.push(...(childrenMap[cur.id] ?? []));
    }
    return set;
  }, [childrenMap, editingId]);

  // List every valid parent candidate in hierarchy order so admins can nest a
  // category under any other category or promote it to a top-level parent.
  const parentOptions = useMemo(() => {
    const ordered: { cat: Category; depth: number }[] = [];
    const visited = new Set<string>();
    const visit = (list: Category[], depth: number) => {
      for (const cat of list) {
        if (forbiddenIds.has(cat.id)) continue;
        visited.add(cat.id);
        ordered.push({ cat, depth });
        visit(childrenMap[cat.id] ?? [], depth + 1);
      }
    };
    visit(allCategories.filter((c) => !c.parentId), 0);
    for (const cat of allCategories) {
      if (!visited.has(cat.id) && !forbiddenIds.has(cat.id)) {
        ordered.push({ cat, depth: 0 });
      }
    }
    return ordered;
  }, [allCategories, childrenMap, forbiddenIds]);

  const handleNameChange = (value: string) => {
    setName(value);
    if (!slugManuallyEdited && !initialData) {
      setSlug(slugify(value));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!name.trim()) { setError("Give the category a name"); return; }
    if (!slug.trim()) { setError("Enter a web address"); return; }
    try {
      await onSubmit({
        name: name.trim(),
        slug: slug.trim(),
        description: description.trim(),
        image_url: imageUrl.trim() || '',
        parent_id: parentId || null,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "The category was not saved. Try again.");
    }
  };

  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      title={initialData ? "Edit category" : "New category"}
      footer={
        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" form={formId} loading={loading}>{initialData ? "Save changes" : "Add category"}</Button>
        </div>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="space-y-4">
        <ErrorMessage message={error} />
        <Field label="Name">
          <input type="text" value={name} onChange={(e) => handleNameChange(e.target.value)} placeholder="Hair claw clips" required className={inputClass} />
        </Field>
        <Field label="Web address" hint={`dhakawholesale.com/shop/${slug || "hair-claw-clips"}`}>
          <input type="text" value={slug} onChange={(e) => { setSlug(e.target.value); setSlugManuallyEdited(true); }} required className={inputClass} />
        </Field>
        <Field label="Inside" hint="Leave it at the top level, or put it inside another category.">
          <select value={parentId} onChange={(e) => setParentId(e.target.value)} className={inputClass}>
            <option value="">Top level</option>
            {parentOptions.map(({ cat, depth }) => (
              <option key={cat.id} value={cat.id}>
                {"\u2003".repeat(depth)}{cat.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Description, optional">
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} className={inputClass} />
        </Field>
        <div className="space-y-1.5">
          <p className="text-[13px] font-semibold text-fg">Photo</p>
          <ImageUpload value={imageUrl ? [imageUrl] : []} onChange={(urls) => setImageUrl(urls[0] || "")} maxImages={1} />
        </div>
      </form>
    </Modal>
  );
}
