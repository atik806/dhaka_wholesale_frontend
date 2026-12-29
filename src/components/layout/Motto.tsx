"use client";

import dynamic from "next/dynamic";
import { Fragment, useEffect, useRef, useState, type CSSProperties } from "react";
import { Reveal } from "@/src/components/motion/Reveal";
import { SITE_MOTTO } from "@/src/lib/constants";

/** The drawings are big and at the very bottom of the page, so they come only when someone gets near. */
const MottoScene = dynamic(() => import("./MottoScene"), { ssr: false });

/**
 * The shop's motto, "Honesty is the capital of business", beside a small story of
 * what it promises: a delivery man who goes from door to door (MottoScene.tsx).
 * The story pauses while it is off the screen.
 */
export function Motto() {
  const stage = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const seen = new IntersectionObserver(([entry]) => el.toggleAttribute("data-paused", !entry.isIntersecting));
    const coming = new IntersectionObserver(([entry]) => entry.isIntersecting && setNear(true), { rootMargin: "800px" });
    seen.observe(el);
    coming.observe(el);
    return () => {
      seen.disconnect();
      coming.disconnect();
    };
  }, []);

  return (
    <Reveal variant="motto" className="motto">
      <div ref={stage} className="motto-stage">
        <p lang="bn" className="motto-text font-motto text-[1.45rem] font-semibold leading-[1.45] text-accent sm:text-3xl lg:text-[2.1rem]">
          {SITE_MOTTO.split(" ").map((word, i) => (
            <Fragment key={word}>
              <span className="motto-word" data-word={word} style={{ "--i": i } as CSSProperties}>{word}</span>{" "}
            </Fragment>
          ))}
        </p>
        <div aria-hidden="true" className="motto-frame">{near && <MottoScene />}</div>
      </div>
    </Reveal>
  );
}
