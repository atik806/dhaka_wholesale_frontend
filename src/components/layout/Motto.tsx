"use client";

import { Fragment, useEffect, useRef, useState, type CSSProperties } from "react";
import { Reveal } from "@/src/components/motion/Reveal";
import { SITE_MOTTO } from "@/src/lib/constants";
import { Bags, Coin, Customer, Glimmer, Shop } from "./MottoScene";

/**
 * The shop's motto, "Honesty is the capital of business", acted out beside the
 * words. A customer walks up to a jewellery shop and pays; the seller hands over
 * the bags, finds a coin too many and gives it back; the words light up and she
 * walks away with her shopping. Then the next one comes: a bride, a city girl, a
 * village girl, a schoolgirl. It all pauses while it is off the screen.
 */
export function Motto() {
  const stage = useRef<HTMLDivElement>(null);
  const [visit, setVisit] = useState(0);

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => el.toggleAttribute("data-paused", !entry.isIntersecting));
    observer.observe(el);
    return () => observer.disconnect();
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
        {/* The bags are always there, so their clock decides when the next customer comes. */}
        <div aria-hidden="true" className="motto-scene" onAnimationIteration={(event) => event.animationName === "motto-bags" && setVisit((n) => n + 1)}>
          <Shop />
          {/* Only the customer who is there is on the page. */}
          <span key={visit} className="motto-buyer" data-next={visit > 0 || undefined}>
            <span className="motto-body"><Customer visit={visit} /></span>
          </span>
          <span className="motto-fly" data-item="pay"><span><Coin /></span></span>
          <span className="motto-fly" data-item="extra"><span><Coin /></span></span>
          <span className="motto-fly" data-item="bags"><span><Bags visit={visit} /></span></span>
          <span className="motto-fly" data-item="back"><span><Coin /></span></span>
          <span className="motto-joy">
            {[0, 1, 2].map((i) => <span key={i} style={{ "--i": i } as CSSProperties}><Glimmer /></span>)}
          </span>
        </div>
      </div>
    </Reveal>
  );
}
