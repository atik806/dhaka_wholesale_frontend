"use client";

import { useState } from "react";
import NextImage, { type ImageProps } from "next/image";

/**
 * Product/category photos live in Supabase Storage and are compressed to a
 * resized WebP at upload (backend upload.service.ts), so they're served
 * straight from Supabase's CDN. Running them through Vercel's optimizer
 * spent the Hobby plan's 5K monthly image transformations. Local /public
 * assets (logo, hero slides) are a small fixed set and stay optimized.
 */
function isStorageImage(src: ImageProps["src"]): boolean {
  return typeof src === "string" && src.includes("/storage/v1/object/public/");
}

type Props = ImageProps & {
  /**
   * A tiny copy of a photo, such as a colour swatch. A full photo is 200 to
   * 500 KB, far too much for 36 pixels, so these few go through the optimizer:
   * one 256px variant per photo, kept for 31 days (next.config.ts). If the
   * monthly allowance runs out, the original photo takes over.
   */
  thumb?: boolean;
};

export default function Image({ thumb, onError, ...props }: Props) {
  const [failed, setFailed] = useState(false);
  const small = thumb && !failed;
  return (
    <NextImage
      {...props}
      unoptimized={props.unoptimized ?? (isStorageImage(props.src) && !small)}
      onError={small ? () => setFailed(true) : onError}
    />
  );
}
