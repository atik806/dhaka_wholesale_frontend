"use client";

import { Fragment, useEffect, useRef } from "react";
import { Reveal } from "@/src/components/motion/Reveal";
import { SITE_MOTTO } from "@/src/lib/constants";
import { GLINT_PATH } from "@/src/lib/motion";

const SKIN = "#c98a5b";
const HAIR = "#4b2f25";
const CREAM = "#fff3dc";
const ROSE = "#e88a9c";

/**
 * Each moving part is an element of its own, so the browser can move it
 * without redrawing the picture around it.
 */
function Seller() {
  return (
    <span className="motto-seller">
      <svg viewBox="0 0 132 150">
        <path d="M16 30h100v74H16z" fill="#1f4660" />
        <path d="M22 62h26M84 62h26" stroke="#8fb4cc" strokeWidth="2.5" strokeLinecap="round" />
        <g fill={ROSE}><circle cx="28" cy="56" r="4" /><circle cx="104" cy="56" r="4" /></g>
        <g fill="#a9dcc6"><circle cx="38" cy="56" r="4" /><circle cx="93" cy="56" r="4" /></g>
        <path d="M14 30h5v76h-5zM113 30h5v76h-5z" fill="#8f5c00" />
        <path d="M44 106c0-17 8-26 22-26s22 9 22 26z" fill={CREAM} />
        <path d="M56 106V88h20v18z" fill="var(--accent)" />
      </svg>
      <span className="motto-head">
        <svg viewBox="0 0 132 150">
          <path d="M61 70h10v11a5 5 0 0 1-10 0z" fill="#b3764a" />
          <circle cx="66" cy="61" r="13.5" fill={SKIN} />
          <path d="M52 60c-1-11 6-16 14-16s15 5 14 16c-3-1-4-5-5-7-6 2-14 2-18 0-1 3-2 6-5 7z" fill={HAIR} />
          <g fill="#2a1a14"><circle cx="63" cy="61" r="1.6" /><circle cx="73" cy="61" r="1.6" /></g>
          <path d="M62 66.5c3 3.5 8 3.5 11 0" fill="none" stroke="#2a1a14" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      </span>
      <svg viewBox="0 0 132 150">
        {[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M${6 + i * 20} 12h20v18a10 10 0 0 1-20 0z`} fill={i % 2 ? CREAM : "var(--accent)"} />)}
        <path d="M10 106h112v40a3 3 0 0 1-3 3H13a3 3 0 0 1-3-3z" fill="#a8680c" />
        <path d="M5 100h122a3 3 0 0 1 3 3v3a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3v-3a3 3 0 0 1 3-3z" fill="#ffc247" />
        {/* The honest scale on the counter. */}
        <path d="M66 117v22M57 140h18M50 121h32M50 121l-6 10h12zM82 121l-6 10h12z" fill="none" stroke={CREAM} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="motto-arm">
        <svg viewBox="0 0 132 150"><path d="M84 90l28 2" stroke={CREAM} strokeWidth="10" strokeLinecap="round" /><circle cx="118" cy="92.5" r="5" fill={SKIN} /></svg>
      </span>
    </span>
  );
}

function Buyer() {
  return (
    <span className="motto-buyer">
      <svg viewBox="0 0 110 150">
        <path d="M45 112h9v32h-9zM60 112h9v32h-9z" fill={CREAM} />
        <path d="M40 149c0-4 5-6 14-6v6zM55 149c0-4 5-6 14-6v6z" fill="var(--accent)" />
        <path d="M46 64c7-4 17-4 23 0 5 3 5 9 6 16l7 38c-14 6-36 6-50 0l7-38c1-7 2-13 7-16z" fill={ROSE} />
        <path d="M66 63c2 20-8 34-24 40" fill="none" stroke={CREAM} strokeWidth="5" strokeLinecap="round" />
        <path d="M74 70c6 8 8 16 7 24" fill="none" stroke="#8f5c00" strokeWidth="2.5" />
        <path d="M72 93h20l3 21a3 3 0 0 1-3 3H72a3 3 0 0 1-3-3z" fill="var(--accent)" />
      </svg>
      <span className="motto-head">
        <svg viewBox="0 0 110 150">
          <circle cx="74" cy="36" r="9.5" fill={HAIR} />
          <path d="M67 28c5 2 8 8 7 15" fill="none" stroke="#ffc247" strokeWidth="4" strokeLinecap="round" />
          <path d="M53 52h10v12a5 5 0 0 1-10 0z" fill="#b3764a" />
          <circle cx="57" cy="42" r="14" fill={SKIN} />
          <path d="M43 40c0-11 7-16 15-16 9 0 15 7 14 17-1 5-3 8-5 9 0-8-3-13-8-16-4 4-10 6-16 6z" fill={HAIR} />
          <g fill="#2a1a14"><circle cx="48.5" cy="44" r="1.6" /><circle cx="58" cy="44" r="1.6" /></g>
          <path d="M48 49.5c3 3.5 8 3.5 11 0" fill="none" stroke="#2a1a14" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      </span>
      <span className="motto-arm">
        <svg viewBox="0 0 110 150"><path d="M49 72L23 82" stroke="#d9778b" strokeWidth="9.5" strokeLinecap="round" /><circle cx="17" cy="84" r="5" fill={SKIN} /></svg>
      </span>
    </span>
  );
}

const Coin = () => (
  <svg viewBox="0 0 24 24">
    <circle cx="12" cy="12" r="11" fill="#ffc247" stroke="#a8680c" strokeWidth="1.5" />
    <path d="M9 6.5v9.5a2.5 2.5 0 0 0 5 0M6.5 10.5h8" fill="none" stroke="#8f5c00" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

const Parcel = () => (
  <svg viewBox="0 0 32 32">
    <path d="M3 9h26v19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" fill={CREAM} />
    <path d="M1.5 6h29v6h-29z" fill="#ffe2a3" />
    <path d="M13.5 6h5v24h-5z" fill={ROSE} />
    <path d="M16 6C11-1 5 2 9 6zM16 6c5-7 11-4 7 0z" fill={ROSE} />
  </svg>
);

/**
 * The shop's motto, "Honesty is the capital of business", acted out: the buyer
 * pays, the seller hands over the parcel, finds a coin too many and gives it
 * back. Then the words light up. It pauses while it is off the screen.
 */
export function Motto() {
  const stage = useRef<HTMLDivElement>(null);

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
        <span aria-hidden="true" className="contents">
          <Seller />
          <Buyer />
          <span className="motto-fly" data-item="pay"><span><Coin /></span></span>
          <span className="motto-fly" data-item="extra"><span><Coin /></span></span>
          <span className="motto-fly" data-item="parcel"><span><Parcel /></span></span>
          <span className="motto-fly" data-item="back"><span><Coin /></span></span>
          <span className="motto-joy">
            {[0, 1, 2].map((i) => <span key={i} style={{ "--i": i } as React.CSSProperties}><svg viewBox="0 0 24 24"><path d={GLINT_PATH} fill="#fff" /></svg></span>)}
          </span>
        </span>
        <p lang="bn" className="motto-text font-motto text-[1.45rem] font-semibold leading-[1.45] text-accent sm:text-3xl lg:text-[2.1rem]">
          {SITE_MOTTO.split(" ").map((word, i) => (
            <Fragment key={word}>
              <span className="motto-word" data-word={word} style={{ "--i": i } as React.CSSProperties}>{word}</span>{" "}
            </Fragment>
          ))}
        </p>
      </div>
    </Reveal>
  );
}
