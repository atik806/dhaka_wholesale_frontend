"use client";

import { Fragment } from "react";
import { Glint } from "@/src/components/motion/Glint";
import { Reveal } from "@/src/components/motion/Reveal";
import { SITE_MOTTO } from "@/src/lib/constants";
import { burstGlints, prefersReducedMotion } from "@/src/lib/motion";

/** When a falling word first pulls the thread tight, as a part of the hang-word animation. */
const LANDS_AT = 0.2;

/** A brushed word swings like the price tags on the home page. */
function swing(event: React.PointerEvent<HTMLElement>) {
  if (prefersReducedMotion()) return;
  event.currentTarget.animate?.([0, 9, -6, 3.5, -1.5, 0].map((deg) => ({ rotate: `${deg}deg` })), { duration: 1500, easing: "ease-in-out" });
}

function land(event: React.AnimationEvent<HTMLElement>) {
  if (event.animationName !== "hang-word") return;
  const word = event.currentTarget;
  const wait = parseFloat(getComputedStyle(word).animationDuration) * 1000 * LANDS_AT;
  window.setTimeout(() => {
    const box = word.getBoundingClientRect();
    burstGlints(box.left + box.width / 2, box.top + box.height * 0.3, { count: 7, spread: 44, color: "#ffe2a3" });
  }, wait);
}

/**
 * The shop's motto. Bangla letters hang from a line along their top, so here
 * the line is a gold thread: it is drawn first, the words drop onto it, and
 * a light runs along it every few seconds.
 */
export function Motto() {
  return (
    <Reveal variant="motto" className="motto text-[1.45rem] sm:text-3xl lg:text-[2.1rem]">
      <span aria-hidden="true" className="motto-thread"><span className="motto-spark" /></span>
      <p lang="bn" className="relative mx-auto w-fit font-motto font-semibold leading-[1.45] text-accent">
        {SITE_MOTTO.split(" ").map((word, i) => (
          <Fragment key={word}>
            <span className="motto-word" data-word={word} style={{ "--i": i } as React.CSSProperties} onPointerEnter={swing} onAnimationStart={land}>{word}</span>{" "}
          </Fragment>
        ))}
        <Glint className="-right-7 -top-1 sm:-right-10" size={18} />
        <Glint className="-left-6 bottom-0 sm:-left-9" size={12} delay={1300} />
      </p>
    </Reveal>
  );
}
