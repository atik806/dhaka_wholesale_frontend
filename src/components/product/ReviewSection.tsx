"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Star } from "lucide-react";
import Link from "next/link";
import { useProductReviews } from "@/src/hooks/useApi";
import { submitReview, type Review } from "@/src/lib/api";
import { useAuthStore } from "@/src/store/useAuthStore";
import { useToast } from "@/src/providers/ToastProvider";
import { Button, buttonClasses } from "@/src/components/ui/Button";
import { Pagination } from "@/src/components/ui/Pagination";
import { Skeleton } from "@/src/components/ui/Skeleton";
import { Reveal } from "@/src/components/motion/Reveal";
import { burstGlints, EASE_SOFT } from "@/src/lib/motion";
import { Textarea } from "@/src/components/ui/Field";
import { cn, formatDate } from "@/src/lib/utils";
import { isSampleReview, reviewBody } from "@/src/lib/reviews";

interface ReviewSectionProps {
  productId: string;
}

export function ReviewSection({ productId }: ReviewSectionProps) {
  const [page, setPage] = useState(1);
  const { data: reviewsData, isLoading, mutate } = useProductReviews(productId, page);
  const user = useAuthStore((s) => s.user);
  const { addToast } = useToast();

  const [formOpen, setFormOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [hoveredStar, setHoveredStar] = useState(0);
  const [text, setText] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Seeded sample reviews are never shown to shoppers; only real ones.
  const reviews = (reviewsData?.data || []).filter((r: Review) => !isSampleReview(r));
  const meta = reviewsData?.meta;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSubmitting(true);
    try {
      await submitReview(productId, rating, text);
      setText("");
      setRating(5);
      setFormOpen(false);
      mutate();
      addToast("Thank you, your review is in", "success");
    } catch (err) {
      addToast(err instanceof Error ? err.message : "Failed to submit review", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const stars = hoveredStar || rating;

  return (
    <section aria-labelledby="reviews" className="mt-14 border-t border-line pt-10">
      <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
        <h2 id="reviews" className="text-2xl font-semibold text-fg sm:text-3xl">Customer reviews</h2>
        {user && !formOpen && <Button variant="outline" onClick={() => setFormOpen(true)}>Write a review</Button>}
        {!user && <Link href="/login" className={buttonClasses({ variant: "outline" })}>Sign in to review</Link>}
      </div>

      <AnimatePresence initial={false}>
        {formOpen && (
          <motion.form
            onSubmit={handleSubmit}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.4, ease: EASE_SOFT }}
            className="-mx-1 overflow-hidden px-1"
          >
            <div className="mb-8 max-w-2xl space-y-5 rounded-2xl bg-surface p-5 shadow-[0_0_0_1px_var(--line)] sm:p-7">
              <div role="group" aria-label="Your rating">
                <p className="mb-1.5 text-[13px] font-semibold text-fg">Your rating <span className="ml-1 font-normal text-muted">{RATING_WORDS[stars]}</span></p>
                <div className="-ml-1.5 flex">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onMouseEnter={() => setHoveredStar(star)}
                      onMouseLeave={() => setHoveredStar(0)}
                      onClick={(event) => {
                        setRating(star);
                        const r = event.currentTarget.getBoundingClientRect();
                        if (star === 5) burstGlints(r.left + r.width / 2, r.top + r.height / 2);
                      }}
                      aria-label={`Rate ${star} out of 5`}
                      aria-pressed={rating === star}
                      className="flex h-11 w-11 items-center justify-center rounded-full transition-transform duration-200 ease-soft hover:scale-110 active:scale-90"
                    >
                      <Star className={cn("h-7 w-7 transition-colors duration-200", star <= stars ? "fill-accent text-accent" : "fill-surface-3 text-surface-3")} style={{ transitionDelay: `${star * 25}ms` }} />
                    </button>
                  ))}
                </div>
              </div>
              <Textarea label="Your review" value={text} onChange={(e) => setText(e.target.value)} rows={3} minLength={10} maxLength={1000} required hint="At least 10 characters." placeholder="How does it look and feel? Did it match the photos?" />
              <div className="flex items-center gap-2.5">
                <Button type="submit" disabled={submitting || text.length < 10} loading={submitting}>{submitting ? "Sending" : "Send review"}</Button>
                <Button type="button" variant="ghost" onClick={() => { setFormOpen(false); setText(""); setRating(5); }}>Cancel</Button>
              </div>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2" aria-label="Loading reviews">
          <Skeleton className="h-32 rounded-2xl" />
          <Skeleton className="h-32 rounded-2xl" />
        </div>
      ) : reviews.length === 0 ? (
        <p className="max-w-[52ch] text-[15px] leading-relaxed text-muted">No reviews yet. If you have bought this, tell others how it looks and feels.</p>
      ) : (
        <>
          <ul className="grid gap-4 md:grid-cols-2">
            {reviews.map((review: Review, i: number) => <ReviewCard key={review.id} review={review} index={i} />)}
          </ul>
          {meta && <Pagination page={page} totalPages={meta.totalPages} onChange={setPage} />}
        </>
      )}
    </section>
  );
}

const RATING_WORDS = ["", "Not good", "Could be better", "Okay", "Good", "Love it"];

function ReviewCard({ review, index }: { review: Review; index: number }) {
  const name = review.profiles?.name || "Customer";
  return (
    <Reveal as="li" delay={(index % 2) * 80} className="rounded-2xl bg-surface p-5 shadow-[0_0_0_1px_var(--line)] sm:p-6">
      <div className="flex" role="img" aria-label={`Rated ${review.rating} out of 5`}>
        {[1, 2, 3, 4, 5].map((star) => <Star key={star} className={cn("h-[18px] w-[18px]", star <= review.rating ? "fill-accent text-accent" : "fill-surface-3 text-surface-3")} />)}
      </div>
      <p className="mt-3 text-base leading-relaxed text-fg">{reviewBody(review.text)}</p>
      <p className="mt-3 text-sm text-muted"><span className="font-semibold text-fg">{name}</span>, <time className="tabular">{formatDate(review.created_at)}</time></p>
    </Reveal>
  );
}
