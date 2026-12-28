import { EmptyState } from "@/src/components/ui/EmptyState";

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-canvas">
      <EmptyState drawing="search" page title="Page not found" description="The link may be out of date, or the product is no longer available." actionLabel="See all products" actionHref="/shop" secondaryLabel="Back to the home page" secondaryHref="/" />
    </div>
  );
}
