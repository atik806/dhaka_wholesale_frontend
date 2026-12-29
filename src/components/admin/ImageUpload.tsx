"use client";

import { useState, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, ImagePlus } from "lucide-react";
import { EASE_SOFT } from "@/src/lib/motion";
import { cn } from "@/src/lib/utils";
import { API_BASE } from "@/src/lib/constants";

const MAX_FILE_SIZE = 5 * 1024 * 1024;

interface ImageUploadProps {
  value: string[];
  onChange: (urls: string[]) => void;
  maxImages?: number;
}

export function ImageUpload({ value, onChange, maxImages = 12 }: ImageUploadProps) {
  // How many photos are on their way.
  const [uploading, setUploading] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const upload = async (files: FileList | null) => {
    if (!files || files.length === 0 || uploading) return;

    setUploading(Math.min(files.length, maxImages - value.length));
    setError("");
    const newUrls: string[] = [];
    const errors: string[] = [];

    const remainingSlots = maxImages - value.length;
    const fileArray = Array.from(files);

    const oversized = fileArray.filter((f) => f.size > MAX_FILE_SIZE);
    if (oversized.length > 0) {
      errors.push(`${oversized.map((f) => f.name).join(", ")} are bigger than 5 MB`);
    }

    const validFiles = fileArray.filter((f) => f.size <= MAX_FILE_SIZE);
    const skippedCount = fileArray.length - Math.min(fileArray.length, remainingSlots);
    const filesToUpload = validFiles.slice(0, remainingSlots);

    if (skippedCount > 0) {
      errors.push(`${skippedCount} skipped, ${maxImages} is the limit`);
    }

    const results = await Promise.allSettled(
      filesToUpload.map(async (file) => {
        const formData = new FormData();
        formData.append("file", file);
        const res = await fetch(`${API_BASE}/upload`, {
          method: "POST",
          credentials: "include",
          body: formData,
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.message || data?.data?.message || `Upload failed (${res.status})`);
        }
        const url = data.data?.url || data.url;
        if (!url) throw new Error("No URL returned from upload");
        return url;
      })
    );

    for (let i = 0; i < results.length; i++) {
      const result = results[i];
      if (result.status === "fulfilled") {
        newUrls.push(result.value);
      } else {
        errors.push(result.reason?.message || `Upload ${i + 1} failed`);
      }
    }

    if (errors.length > 0) {
      setError(errors.join("; "));
    }

    if (newUrls.length > 0) {
      onChange([...value, ...newUrls]);
    }
    setUploading(0);
    if (fileRef.current) fileRef.current.value = "";
  };

  const removeImage = (index: number) => {
    onChange(value.filter((_, i) => i !== index));
  };

  const makeCover = (index: number) => {
    onChange([value[index], ...value.filter((_, i) => i !== index)]);
  };

  const single = maxImages === 1;
  const tile = cn("aspect-[4/5] overflow-hidden rounded-xl", single && "w-36");

  return (
    <div>
      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); void upload(e.dataTransfer.files); }}
        className={cn("gap-3", single ? "flex" : "grid grid-cols-2 min-[375px]:grid-cols-3 sm:grid-cols-4 lg:grid-cols-5")}
      >
        <AnimatePresence initial={false} mode="popLayout">
          {value.map((url, i) => (
            <motion.div
              key={url}
              layout
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.85, transition: { duration: 0.18 } }}
              transition={{ duration: 0.45, ease: EASE_SOFT }}
              className={cn("group relative bg-surface-2 shadow-[0_0_0_1px_var(--line)]", tile)}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt={`Photo ${i + 1}`} className="h-full w-full object-cover" onError={(e) => { (e.target as HTMLImageElement).src = '/placeholder.svg'; }} />
              <button
                type="button"
                onClick={() => removeImage(i)}
                aria-label={`Remove photo ${i + 1}`}
                className="absolute right-1.5 top-1.5 flex h-9 w-9 items-center justify-center rounded-full bg-surface text-fg shadow-md transition duration-200 hover:bg-danger hover:text-danger-fg"
              >
                <X className="h-4 w-4" />
              </button>
              {!single && (i === 0 ? (
                <span className="absolute bottom-1.5 left-1.5 rounded-full bg-accent px-2.5 py-1 text-xs font-bold text-accent-fg">Cover</span>
              ) : (
                <button type="button" onClick={() => makeCover(i)} aria-label={`Make photo ${i + 1} the cover`} className="absolute bottom-1.5 left-1.5 rounded-full bg-surface px-2.5 py-1 text-xs font-bold text-fg shadow-md transition duration-200 hover:bg-accent hover:text-accent-fg focus-visible:opacity-100 pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100">
                  Make cover
                </button>
              ))}
            </motion.div>
          ))}
        </AnimatePresence>
        {Array.from({ length: uploading }, (_, i) => <span key={i} role="status" aria-label="Uploading a photo" className={cn("shimmer block", tile)} />)}
        {value.length + uploading < maxImages && (
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={uploading > 0}
            className={cn("group flex flex-col items-center justify-center gap-2 border-2 border-dashed p-2 text-center text-sm font-semibold transition-colors duration-300 disabled:opacity-60", tile, dragging ? "border-accent bg-accent-soft text-accent-text" : "border-line-strong text-muted hover:border-accent hover:bg-accent-soft hover:text-accent-text")}
          >
            <ImagePlus className={cn("h-6 w-6 transition-transform duration-300 ease-swing group-hover:scale-110", dragging && "scale-125")} aria-hidden="true" />
            {dragging ? "Drop here" : single ? "Add a photo" : "Add photos"}
          </button>
        )}
      </div>
      <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple={!single} onChange={(e) => void upload(e.target.files)} className="hidden" aria-label="Choose photos" tabIndex={-1} />
      {error && <p role="alert" className="mt-2 text-sm font-medium text-danger">{error}</p>}
      <p className="mt-2 text-[13px] text-muted">{single ? "" : `${value.length} of ${maxImages}. `}JPEG, PNG or WebP, up to 5 MB each. You can drop files here.</p>
    </div>
  );
}
