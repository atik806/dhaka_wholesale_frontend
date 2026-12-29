"use client";

import { useRef, useState } from "react";
import { PhotoTransition } from "@/src/components/motion/PhotoTransition";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, ImageOff } from "lucide-react";
import Image from "@/src/components/ui/Image";
import { EASE_SOFT } from "@/src/lib/motion";
import { cn, IMAGE_BLUR_PLACEHOLDER } from "@/src/lib/utils";

interface ProductGalleryProps {
  productId: string;
  images: string[];
  name: string;
  /** Shown photo; the page controls it, so picking a colour can show its photo. */
  index: number;
  onIndexChange: (index: number) => void;
  /** Element that flies into the cart when the product is added. */
  photoRef?: React.Ref<HTMLDivElement>;
}

const slide = {
  enter: (direction: number) => ({ transform: `translateX(${direction * 100}%)` }),
  center: { transform: "translateX(0%)" },
  leave: (direction: number) => ({ transform: `translateX(${direction * -30}%)`, opacity: 0.4 }),
};

export function ProductGallery({ productId, images, name, index, onIndexChange, photoRef }: ProductGalleryProps) {
  const count = images.length;
  const zoomRef = useRef<HTMLDivElement>(null);
  const [zoomed, setZoomed] = useState(false);
  // Remembers the last photo so the next one comes in from the right side.
  const [last, setLast] = useState({ index, direction: 1 });
  if (last.index !== index) setLast({ index, direction: index > last.index ? 1 : -1 });

  const go = (step: number) => {
    if (count > 1) onIndexChange((index + step + count) % count);
  };
  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    go(event.key === "ArrowRight" ? 1 : -1);
  };
  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse" || !zoomRef.current) return;
    const r = event.currentTarget.getBoundingClientRect();
    zoomRef.current.style.transformOrigin = `${((event.clientX - r.left) / r.width) * 100}% ${((event.clientY - r.top) / r.height) * 100}%`;
  };

  return (
    <div className="flex flex-col gap-3 lg:flex-row-reverse">
      <PhotoTransition name={`photo-${productId}`}>
        <div
          ref={photoRef}
          onPointerEnter={(event) => event.pointerType === "mouse" && setZoomed(true)}
          onPointerLeave={() => setZoomed(false)}
          onPointerMove={onPointerMove}
          onKeyDown={onKeyDown}
          tabIndex={0}
          role="group"
          aria-label={`${name}, photo ${index + 1} of ${count || 1}`}
          className="group relative aspect-square min-w-0 flex-1 overflow-hidden rounded-2xl bg-surface-2 sm:aspect-[4/5] lg:cursor-zoom-in"
        >
          <div ref={zoomRef} className={cn("absolute inset-0 transition-transform duration-500 ease-soft", zoomed && "scale-[1.9]")}>
            <AnimatePresence initial={false} custom={last.direction}>
              <motion.div
                key={index}
                custom={last.direction}
                variants={slide}
                initial="enter"
                animate="center"
                exit="leave"
                transition={{ duration: 0.45, ease: EASE_SOFT }}
                className="absolute inset-0"
              >
                {/* The finger moves this one; the slide above runs by itself, even while the next photo loads. */}
                <motion.div
                  drag={count > 1 && !zoomed ? "x" : false}
                  dragConstraints={{ left: 0, right: 0 }}
                  dragElastic={0.6}
                  dragDirectionLock
                  onDragEnd={(_, info) => {
                    if (Math.abs(info.offset.x) > 60 || Math.abs(info.velocity.x) > 400) go(info.offset.x < 0 ? 1 : -1);
                  }}
                  className="absolute inset-0 touch-pan-y"
                >
                  {images[index] ? (
                    <Image
                      src={images[index]}
                      alt={count > 1 ? `${name}, photo ${index + 1}` : name}
                      fill
                      draggable={false}
                      placeholder="blur"
                      blurDataURL={IMAGE_BLUR_PLACEHOLDER}
                      className="select-none object-cover"
                      sizes="(max-width: 1024px) 100vw, 50vw"
                      loading="eager"
                      fetchPriority={index === 0 ? "high" : "auto"}
                    />
                  ) : (
                    <span className="flex h-full w-full flex-col items-center justify-center gap-2 text-muted">
                      <ImageOff className="h-8 w-8" aria-hidden="true" />
                      <span className="text-sm">No photo yet</span>
                    </span>
                  )}
                </motion.div>
              </motion.div>
            </AnimatePresence>
          </div>

          {count > 1 && (
            <>
              {/* Warm the next photo so an arrow or a swipe shows it without a wait. */}
              <Image src={images[(index + 1) % count]} alt="" aria-hidden="true" fill loading="lazy" fetchPriority="low" className="pointer-events-none -z-10 object-cover opacity-0" sizes="(max-width: 1024px) 100vw, 50vw" />
              {([[-1, "Previous photo", ChevronLeft, "left-3"], [1, "Next photo", ChevronRight, "right-3"]] as const).map(([step, label, Icon, side]) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => go(step)}
                  aria-label={label}
                  className={cn("absolute top-1/2 z-10 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-surface text-fg opacity-0 shadow-md transition duration-300 ease-soft hover:scale-110 focus-visible:opacity-100 group-hover:opacity-100 md:flex", side)}
                >
                  <Icon className="h-5 w-5" />
                </button>
              ))}
              <span aria-hidden="true" className="tabular pointer-events-none absolute bottom-3 right-3 z-10 rounded-full bg-brand-deep/75 px-2.5 py-1 text-xs font-semibold text-white">
                {index + 1} / {count}
              </span>
            </>
          )}
        </div>
      </PhotoTransition>

      {count > 1 && (
        <div className="scrollbar-none -mx-4 flex gap-2.5 overflow-x-auto px-4 py-1 sm:mx-0 sm:px-1 lg:max-h-[44rem] lg:w-[5.25rem] lg:shrink-0 lg:flex-col lg:overflow-y-auto lg:overflow-x-visible">
          {images.map((image, i) => (
            <button
              key={image + i}
              type="button"
              onClick={() => onIndexChange(i)}
              aria-label={`Show photo ${i + 1} of ${count}`}
              aria-current={i === index}
              className="group relative h-[4.5rem] w-[4.5rem] shrink-0 rounded-xl"
            >
              <span className={cn("absolute inset-0 overflow-hidden rounded-xl bg-surface-2 transition duration-300 ease-soft", i === index ? "scale-[0.86]" : "opacity-75 group-hover:opacity-100")}>
                <Image src={image} alt="" fill placeholder="blur" blurDataURL={IMAGE_BLUR_PLACEHOLDER} loading="lazy" className="object-cover" sizes="72px" />
              </span>
              {i === index && <motion.span layoutId="gallery-ring" aria-hidden="true" transition={{ type: "spring", stiffness: 460, damping: 36 }} className="absolute inset-0 rounded-xl border-2 border-accent" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
