import Image from "@/src/components/ui/Image";
import { PhotoTransition } from "@/src/components/motion/PhotoTransition";
import { Words } from "@/src/components/motion/Reveal";
import { categoryPhotos, type CategoryPeek } from "@/src/lib/category-peek";
import { cn, formatPrice, IMAGE_BLUR_PLACEHOLDER, swatchStyle } from "@/src/lib/utils";
import type { Category } from "@/src/types/product";

const MAX_BEADS = 8;
/** Phones show one photo; wider screens have room for more. */
const FROM_WIDTH = ["", "hidden md:block", "hidden lg:block", "hidden xl:block"];

/** Top of a category page: its name, price and colours beside a strip of photos. */
export function CategoryHero({ category, total, peek }: { category: Category; total: number; peek?: CategoryPeek }) {
  const photos = categoryPhotos(category, peek);
  const colors = peek?.colors ?? [];
  const later = (ms: number) => ({ "--d": `${ms}ms` }) as React.CSSProperties;

  return (
    <header className={cn("velvet mb-7 grid overflow-hidden rounded-2xl sm:mb-9", photos.length > 0 && "grid-cols-[minmax(0,1fr)_41%] md:grid-cols-[minmax(0,1fr)_auto]")} style={{ "--light-x": "15%" } as React.CSSProperties}>
      <div className="flex min-h-48 min-w-0 flex-col justify-center py-6 pl-5 pr-3 sm:min-h-72 sm:p-8 lg:pl-10">
        <h1 className="text-[1.75rem] font-semibold leading-[1.1] text-white sm:text-5xl"><Words now>{category.name}</Words></h1>
        {category.description && <p className="enter mt-3 line-clamp-3 max-w-[42ch] text-[15px] leading-relaxed text-white/85 max-sm:hidden" style={later(160)}>{category.description}</p>}
        <p className="enter tabular mt-3 text-[15px] text-white/85 sm:mt-4 sm:text-base" style={later(220)}>
          {peek && <><span className="font-semibold text-accent">From {formatPrice(peek.from)}</span><span aria-hidden="true" className="mx-2 text-white/40">·</span></>}
          <span className="whitespace-nowrap">{total} {total === 1 ? "design" : "designs"}</span>
        </p>
        {colors.length > 1 && (
          <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 sm:mt-6">
            <span aria-hidden="true" className="flex">
              {colors.slice(0, MAX_BEADS).map((color, i) => (
                <span key={color.name} className={cn("pop -ml-1.5 h-6 w-6 rounded-full shadow-[inset_0_0_0_1px_rgb(255_255_255/0.25),0_0_0_2px_var(--brand-deep)] first:ml-0 sm:h-7 sm:w-7", i >= 5 && "max-sm:hidden")} style={{ ...swatchStyle(color), ...later(300 + i * 60) }} />
              ))}
            </span>
            <span className="tabular text-sm text-white/85">{colors.length} colours</span>
          </div>
        )}
      </div>

      {photos.length > 0 && (
        <div className="flex gap-2 p-2 sm:gap-2.5 sm:p-2.5">
          {photos.map((photo, i) => {
            const image = <Image src={photo} alt="" fill sizes={photos.length === 1 ? "(max-width: 768px) 42vw, 480px" : "(max-width: 768px) 42vw, 260px"} placeholder="blur" blurDataURL={IMAGE_BLUR_PLACEHOLDER} loading={i === 0 ? "eager" : "lazy"} className="object-cover" />;
            return (
              <div key={photo} className={cn("relative h-full w-full overflow-hidden rounded-xl bg-brand md:h-[21rem] md:w-auto", photos.length === 1 ? "md:aspect-[3/2]" : "md:aspect-[3/4]", FROM_WIDTH[i], i > 0 && "unroll")} style={later(120 + i * 110)}>
                {i === 0 ? <PhotoTransition name={`category-${category.id}`}><span className="absolute inset-0 overflow-hidden">{image}</span></PhotoTransition> : image}
              </div>
            );
          })}
        </div>
      )}
    </header>
  );
}
