import { EmptyState } from "@/src/components/ui/EmptyState";

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-canvas">
      <EmptyState drawing="search" page title="We could not find that page" description="The link may be old, or the product may have sold out for good." actionLabel="See all products" actionHref="/shop" secondaryLabel="Back to the home page" secondaryHref="/" />
    </div>
  );
}
