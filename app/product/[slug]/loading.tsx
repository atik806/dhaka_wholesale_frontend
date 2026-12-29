"use client";

import { usePathname } from "next/navigation";
import { PhotoTransition } from "@/src/components/motion/PhotoTransition";
import Image from "@/src/components/ui/Image";
import { ProductDetailSkeleton, Skeleton } from "@/src/components/ui/Skeleton";
import { withOpeningPhoto } from "@/src/lib/opening-photo";
import { tappedProduct } from "@/src/lib/product-preview";
import { formatPrice, safeImage } from "@/src/lib/utils";

export default function ProductLoading() {
  const product = withOpeningPhoto(tappedProduct(decodeURIComponent(usePathname().split("/").pop() ?? "")));
  if (!product) return <ProductDetailSkeleton />;
  const several = product.images.length > 1;

  // Same grid and sizes as ProductPageClient, so nothing moves when it arrives.
  return (
    <div className="container py-5 sm:py-8" aria-busy="true">
      <Skeleton className="mb-5 h-[19.5px] w-64" />
      <div className="grid grid-cols-1 gap-7 lg:grid-cols-12 lg:gap-12">
        <div className="flex min-w-0 flex-col gap-3 lg:col-span-7 lg:flex-row-reverse">
          <PhotoTransition name={`photo-${product.id}`}>
            <div className="relative aspect-square min-w-0 flex-1 overflow-hidden rounded-2xl bg-surface-2 sm:aspect-[4/5]">
              <Image src={safeImage(product.images)} alt="" fill loading="eager" sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />
            </div>
          </PhotoTransition>
          {several && <Skeleton className="h-20 lg:h-96 lg:w-[5.25rem]" />}
        </div>
        <div className="lg:col-span-5">
          <p className="font-serif text-[1.75rem] font-semibold leading-[1.15] tracking-tight text-fg sm:text-4xl">{product.name}</p>
          <p className="tabular mt-4 text-3xl font-bold text-price">{formatPrice(product.price)}</p>
          <Skeleton className="mt-6 h-24 w-full" />
          <Skeleton className="mt-6 h-12 w-full" />
          <Skeleton className="mt-2.5 h-12 w-full" />
        </div>
      </div>
    </div>
  );
}
