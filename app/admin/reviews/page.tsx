"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { Star, Trash2 } from "lucide-react";
import { DataTable, RowButton, type Column } from "@/src/components/admin/DataTable";
import { useConfirm } from "@/src/components/admin/ConfirmDialog";
import { Avatar, PageTitle, Segmented, day } from "@/src/components/admin/operations/shared";
import { deleteAdminReview, fetchAdminReviews, type AdminReview } from "@/src/lib/admin-api";
import { cn } from "@/src/lib/utils";
import { useRealtimeData } from "@/src/hooks/useRealtimeData";
import { useToast } from "@/src/providers/ToastProvider";

type Show = "all" | "good" | "low";

function Stars({ value }: { value: number }) {
  return (
    <span role="img" aria-label={`${value} out of 5 stars`} className="flex shrink-0 gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => <Star key={star} aria-hidden="true" strokeWidth={1.75} className={cn("h-4 w-4", star <= value ? "fill-accent text-accent-hover" : "text-line-strong")} />)}
    </span>
  );
}

const ProductLink = ({ review }: { review: AdminReview }) =>
  review.products ? (
    <Link href={`/product/${review.products.slug}`} target="_blank" className="font-semibold text-fg hover:text-link hover:underline">{review.products.name}</Link>
  ) : <span className="text-muted">Deleted product</span>;

export default function AdminReviewsPage() {
  const { addToast } = useToast();
  const { confirm, dialog } = useConfirm();
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [show, setShow] = useState<Show>("all");

  const { data: reviews, reload, setData, loading, error } = useRealtimeData<AdminReview>({
    table: "reviews",
    initialFetch: useCallback(async () => {
      const res = await fetchAdminReviews({ page: 1, limit: 1000 });
      return res.reviews;
    }, []),
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reviews.filter(
      (r) =>
        (show === "all" || (show === "low") === (r.rating <= 3)) &&
        (!q || [r.products?.name, r.profiles?.name, r.text].some((value) => (value || "").toLowerCase().includes(q))),
    );
  }, [reviews, search, show]);

  const handleDelete = async (review: AdminReview) => {
    const ok = await confirm("Delete this review?", "It disappears from the product page and the product's rating changes. This cannot be undone.", { confirmLabel: "Delete", danger: true });
    if (!ok) return;
    setActionLoading(review.id);
    try {
      await deleteAdminReview(review.id);
      setData((list) => list.filter((item) => item.id !== review.id));
      addToast("Review deleted", "success");
    } catch (err) {
      addToast(err instanceof Error ? err.message : "The review was not deleted", "error");
    } finally {
      setActionLoading(null);
    }
  };

  const name = (review: AdminReview) => review.profiles?.name || "Customer";
  const remove = (review: AdminReview) => (
    <RowButton danger aria-label={`Delete the review by ${name(review)}`} disabled={actionLoading === review.id} onClick={() => void handleDelete(review)}><Trash2 className="h-4 w-4" /></RowButton>
  );
  const columns: Column<AdminReview>[] = [
    { key: "customer", label: "Customer", render: (r) => <div className="flex items-center gap-3"><Avatar name={name(r)} src={r.profiles?.avatar_url} muted /><span className="whitespace-nowrap font-semibold text-fg">{name(r)}</span></div> },
    { key: "text", label: "Review", render: (r) => <div className="max-w-[52ch] py-1"><Stars value={r.rating} /><p className="mt-1.5 whitespace-pre-line leading-relaxed text-fg">{r.text}</p></div> },
    { key: "product", label: "Product", render: (r) => <div className="max-w-64"><ProductLink review={r} /></div> },
    { key: "created_at", label: "Date", render: (r) => <span className="whitespace-nowrap text-muted">{day(r.created_at)}</span> },
    { key: "actions", label: "", end: true, render: remove },
  ];
  const average = reviews.length ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length : 0;

  return (
    <div>
      {dialog}
      <PageTitle title="Reviews" description={reviews.length ? `${reviews.length} ${reviews.length === 1 ? "review" : "reviews"}, ${average.toFixed(1)} out of 5 on average.` : "What customers write on product pages."} />
      <DataTable<AdminReview>
        columns={columns}
        data={filtered}
        keyExtractor={(r) => r.id}
        searchable
        searchValue={search}
        searchPlaceholder="Search reviews"
        onSearchChange={setSearch}
        tools={<Segmented label="Show" value={show} onChange={setShow} options={[{ value: "all", label: "All" }, { value: "good", label: "4 to 5 stars" }, { value: "low", label: "1 to 3 stars" }]} />}
        loading={loading}
        error={error}
        onRetry={reload}
        emptyTitle={show === "low" ? "No unhappy reviews" : "No reviews yet"}
        emptyText={show === "low" ? "Nobody gave 3 stars or less." : "They show up here when a customer writes one."}
        drawing="heart"
        mobileCard={(r) => (
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-3">
                <Avatar name={name(r)} src={r.profiles?.avatar_url} muted />
                <div className="min-w-0">
                  <p className="truncate font-semibold text-fg">{name(r)}</p>
                  <div className="mt-0.5 flex items-center gap-2 text-[13px] text-muted"><Stars value={r.rating} />{day(r.created_at)}</div>
                </div>
              </div>
              {remove(r)}
            </div>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-fg">{r.text}</p>
            <p className="mt-2 text-[13px]"><ProductLink review={r} /></p>
          </div>
        )}
      />
    </div>
  );
}
