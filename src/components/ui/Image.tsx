"use client";

import { useState } from "react";
import NextImage, { type ImageProps } from "next/image";

/**
 * Photos are uploaded once at about 1200px and resized for the screen by
 * Vercel. Give an accurate `sizes`: it decides which width is downloaded.
 * Each photo has at most five widths, kept for 31 days (next.config.ts), so
 * the Hobby plan's 5K resizes a month cover about a thousand photos. If they
 * run out, Vercel answers with an error and the uploaded photo takes over.
 */
export default function Image({ onError, ...props }: ImageProps) {
  const { src } = props;
  const [failed, setFailed] = useState<ImageProps["src"]>();
  const resized = !props.unoptimized && failed !== src;

  // Listens on the element because next/image requests every photo a second
  // time when the page becomes interactive if it is given `onError`.
  const watch = (img: HTMLImageElement | null) => {
    if (!img) return;
    const showOriginal = () => setFailed(src);
    if (img.complete && !img.naturalWidth) showOriginal();
    img.addEventListener("error", showOriginal);
    return () => img.removeEventListener("error", showOriginal);
  };

  return <NextImage {...props} ref={watch} unoptimized={!resized} onError={resized ? undefined : onError} />;
}
