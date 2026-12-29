/**
 * The drawings of the footer motto (Motto.tsx): a jewellery shop, its seller
 * and four customers. Each moving part is an element of its own, so the browser
 * can move it without redrawing the picture around it.
 */
import type { ReactNode } from "react";

const GOLD = "#f5b73c";
const GOLD_LIGHT = "#ffe2a3";
const GOLD_DARK = "#a8680c";
const CREAM = "#fff3dc";
const WINE = "#7a1f3d";
const WINE_DARK = "#4f1229";
const INK = "#2a1a14";
const HAIR = "#2f1d18";
const DIAMOND = "#dff6ff";

function Gem({ x, y, s = 1, fill = DIAMOND }: { x: number; y: number; s?: number; fill?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-5 0l2.5-3.5h5L5 0 0 6z" fill={fill} />
      <path d="M-5 0H5M-2 0L0 6 2 0 0-3.5z" fill="none" stroke="#fff" strokeOpacity="0.8" strokeWidth="0.7" strokeLinejoin="round" />
    </g>
  );
}

/** A velvet bust wearing a necklace. */
function Bust({ x, y, gem }: { x: number; y: number; gem: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-10 0c0-8 6-7 7-12v-6h6v6c1 5 7 4 7 12z" fill={WINE} />
      <path d="M-4.5-9.5C-3 0 3 0 4.5-9.5" fill="none" stroke={GOLD} strokeWidth="1.6" />
      <path d="M-6.5-6C-4 5 4 5 6.5-6" fill="none" stroke={GOLD} strokeWidth="1.2" strokeDasharray="0.1 1.9" strokeLinecap="round" />
      <Gem x={0} y={-1.5} s={0.5} fill={gem} />
    </g>
  );
}

function Ring({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-7 9h14l-1.5-5h-11z" fill="#c9476b" />
      <circle r="4" fill="none" stroke={GOLD} strokeWidth="1.6" />
      <Gem x={0} y={-5.5} s={0.62} />
    </g>
  );
}

export function Shop() {
  return (
    <span className="motto-seller">
      <svg viewBox="0 0 160 150">
        {/* The lit room */}
        <path d="M10 36h128v66H10z" fill="#f8dfae" />
        <path d="M10 36h128v26H10z" fill="#fff1cf" />
        <path d="M30 40l-14 34h28zM74 40L60 74h28z" fill="#fffaf0" opacity="0.7" />
        <path d="M30 34v7M74 34v7" stroke={GOLD_DARK} strokeWidth="1" />
        <path d="M25.5 45a4.5 4.5 0 0 1 9 0zM69.5 45a4.5 4.5 0 0 1 9 0z" fill={GOLD} />
        {/* Necklaces on a glass shelf, earrings on the wall */}
        <Bust x={30} y={74} gem="#e5484d" />
        <Bust x={56} y={74} gem="#2fa36b" />
        <path d="M17 75h54" stroke={GOLD_DARK} strokeWidth="2" strokeLinecap="round" />
        <path d="M118 52h14M125 52v18M120 70h10" stroke={GOLD_DARK} strokeWidth="1.5" strokeLinecap="round" />
        <path d="M120 53v4M130 53v4" stroke={GOLD} strokeWidth="1.2" />
        <Gem x={120} y={60} s={0.55} fill="#e5484d" />
        <Gem x={130} y={60} s={0.55} fill="#e5484d" />
        {/* The honest scale */}
        <path d="M40 81v17M34 98.5h12M27 84h26M27 84l-5 8h10zM53 84l-5 8h10z" fill="none" stroke={GOLD_DARK} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        {/* The seller: white shirt, navy waistcoat, gold tie */}
        <path d="M74 104c0-18 7-26 22-26s22 8 22 26z" fill="#fffdf8" />
        <path d="M80 104V83l8-4 8 11 8-11 8 4v21z" fill="#1f3a5c" />
        <path d="M94 88.5h4l1.5 11-3.5 4-3.5-4z" fill={GOLD} />
      </svg>
      <span className="motto-head">
        <svg viewBox="0 0 160 150">
          <path d="M91 70h10v10l-5 5-5-5z" fill="#b57a4e" />
          <ellipse cx="96" cy="60" rx="12.5" ry="13.5" fill="#cf9566" />
          <path d="M83 60c-2-12 4-17.5 13-17.5S111 47 109 60c-1.5-1-2.5-4-3-7-6 1.5-13 .5-17-3-1.5 3-3 7-6 10z" fill={HAIR} />
          <path d="M89 56.5c1.5-1.2 3.5-1.2 5 0M99.5 56.5c1.5-1.2 3.5-1.2 5 0" fill="none" stroke={HAIR} strokeWidth="1.3" strokeLinecap="round" />
          <g fill={INK}><circle cx="92" cy="60" r="1.5" /><circle cx="102" cy="60" r="1.5" /></g>
          <path d="M92.5 66c2.5 2.8 6.5 2.8 9 0" fill="none" stroke={INK} strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      </span>
      <svg viewBox="0 0 160 150">
        {/* Gold pillars, sign and scalloped canopy */}
        {[5, 135].map((x) => (
          <g key={x}>
            <path d={`M${x} 34h8v68h-8z`} fill={GOLD} />
            <path d={`M${x + 2} 34h2v68h-2z`} fill={GOLD_LIGHT} />
          </g>
        ))}
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <path key={i} d={`M${2 + i * 18} 32h18v4a9 7 0 0 1-18 0z`} fill={i % 2 ? CREAM : WINE} />)}
        <rect x="1" y="12" width="146" height="21" rx="3" fill={WINE_DARK} stroke={GOLD} strokeWidth="1.6" />
        <text x="74" y="26.5" textAnchor="middle" textLength="102" className="font-serif" fontSize="11" fontWeight="600" fill={GOLD_LIGHT}>JEWELLERY</text>
        <path d="M58 12c4-6 10-3 16-8 6 5 12 2 16 8z" fill={GOLD} />
        <Gem x={74} y={6} s={1.05} />
        {/* The glass counter */}
        <path d="M5 104h138v43a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z" fill={CREAM} />
        <path d="M5 145h138v2a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2zM5 134h138v2H5z" fill={GOLD} />
        <path d="M10 106h128v27H10z" fill={WINE_DARK} />
        <path d="M10 125h128v8H10z" fill={WINE} />
        <path d="M18 111c2 17 24 17 26 0" fill="none" stroke={GOLD} strokeWidth="2" strokeLinecap="round" />
        <path d="M22 111c2 10 16 10 18 0" fill="none" stroke={GOLD_LIGHT} strokeWidth="1.2" strokeDasharray="0.1 2" strokeLinecap="round" />
        <Gem x={31} y={125} s={0.75} fill="#e5484d" />
        <Ring x={59} y={119} />
        <Ring x={77} y={119} />
        <g fill="none" stroke={GOLD} strokeWidth="1.8"><ellipse cx="97" cy="119" rx="7" ry="8" /><ellipse cx="101" cy="119" rx="7" ry="8" stroke={GOLD_LIGHT} /></g>
        <path d="M119 110v4M130 110v4" stroke={GOLD} strokeWidth="1.3" strokeLinecap="round" />
        <path d="M115.5 121a3.5 7 0 0 1 7 0zM126.5 121a3.5 7 0 0 1 7 0z" fill={GOLD} />
        <g fill={GOLD_LIGHT}><circle cx="119" cy="123.5" r="1.3" /><circle cx="130" cy="123.5" r="1.3" /></g>
        <path d="M46 106h9l-14 27h-9zM112 106h5l-14 27h-5z" fill="#fff" opacity="0.16" />
        <path d="M2 98h144a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2z" fill={GOLD} />
        <path d="M2 98h144a2 2 0 0 1 2 2H0a2 2 0 0 1 2-2z" fill={GOLD_LIGHT} />
      </svg>
      <span className="motto-arm">
        <svg viewBox="0 0 160 150"><path d="M113 89l30 2.5" stroke="#fffdf8" strokeWidth="9" strokeLinecap="round" /><path d="M143 87v9" stroke={GOLD} strokeWidth="1.6" /><circle cx="149" cy="92" r="4.7" fill="#cf9566" /></svg>
      </span>
      {[0, 1, 2].map((i) => <span key={i} className="motto-gem" data-gem={i}><Glimmer /></span>)}
    </span>
  );
}

export const Glimmer = () => (
  <svg viewBox="0 0 24 24"><path d="M12 0c.9 7.2 3.8 11.1 12 12-8.2.9-11.1 4.8-12 12-.9-7.2-3.8-11.1-12-12C8.2 11.1 11.1 7.2 12 0Z" fill="#fff" /></svg>
);

interface Look {
  skin: string;
  /** Behind the head, moving with it. */
  behind?: ReactNode;
  /** Hair and everything worn on the head. */
  head: ReactNode;
  /** Clothes, from the neck down. */
  body: ReactNode;
  /** One leg, hanging from 50,96. The other is a darker copy of it. */
  leg: (dark: boolean) => ReactNode;
  /** Upper sleeve and what is worn on the wrist; the arm runs from 49,72 to 18,84. */
  sleeve: string;
  longSleeve?: boolean;
  wrist?: ReactNode;
}

function Person({ look, visit }: { look: Look; visit: number }) {
  return (
    <>
      <span className="motto-leg"><svg viewBox="0 0 110 150"><g transform="translate(11 0)">{look.leg(true)}</g></svg></span>
      <span className="motto-leg" data-front=""><svg viewBox="0 0 110 150">{look.leg(false)}</svg></span>
      <svg viewBox="0 0 110 150">{look.body}</svg>
      <span className="motto-head">
        <svg viewBox="0 0 110 150">
          {look.behind}
          <path d="M53 52h9.5v12a4.7 4.7 0 0 1-9.5 0z" fill={look.skin} />
          <path d="M53 55.5c3 2.5 7 2.5 9.5 0V59c-3 2-6.5 1.5-9.5-1z" fill="#000" opacity="0.14" />
          <ellipse cx="56.5" cy="42" rx="12.5" ry="13.5" fill={look.skin} />
          <g fill="#e8607a" opacity="0.4"><circle cx="47.5" cy="47.5" r="2.3" /><circle cx="62.5" cy="47.5" r="2.3" /></g>
          <path d="M46 38.8c1.3-1.2 3.3-1.3 4.8-.4M56.5 38.4c1.5-.9 3.6-.8 5 .4" fill="none" stroke={HAIR} strokeWidth="1.1" strokeLinecap="round" />
          <g fill={INK}><ellipse cx="48.8" cy="43" rx="1.5" ry="1.9" /><ellipse cx="58.7" cy="43" rx="1.5" ry="1.9" /></g>
          <path d="M46.3 42.3c1-1.9 3.7-2.2 5-.4M56.2 41.9c1.3-1.8 4-1.5 5 .4" fill="none" stroke={INK} strokeWidth="1" strokeLinecap="round" />
          <path d="M49.5 49c2 2.8 6 2.8 8 0" fill="none" stroke="#b3243f" strokeWidth="1.7" strokeLinecap="round" />
          {look.head}
        </svg>
      </span>
      <span className="motto-arm">
        <span className="motto-held"><svg viewBox="0 0 110 150"><g transform="translate(18 85)"><BagPair visit={visit} /></g></svg></span>
        <svg viewBox="0 0 110 150">
          <path d="M49 72L22 82.5" stroke={look.skin} strokeWidth="6.5" strokeLinecap="round" />
          <circle cx="18" cy="84" r="4.3" fill={look.skin} />
          <path d={look.longSleeve ? "M49 72L27 80.5" : "M49 72l-10 3.9"} stroke={look.sleeve} strokeWidth="9.5" strokeLinecap="round" />
          {look.wrist}
        </svg>
      </span>
    </>
  );
}

/** Bangles: short bands across the forearm. */
const bands = (colors: string[]) => colors.map((color, i) => <path key={i} d={`M${24 + i * 2.6} ${78 - i}l3 7.5`} stroke={color} strokeWidth="1.9" strokeLinecap="round" />);

const BRIDE: Look = {
  skin: "#d9a273",
  leg: (dark) => (
    <>
      <path d="M46 122h8v22h-8z" fill={dark ? "#b3132c" : "#d11f3a"} />
      <path d="M39 149c0-3.5 3.5-5.5 7.5-5.5H54v5.5z" fill={dark ? "#c98a1e" : "#f5b73c"} />
    </>
  ),
  sleeve: "#a5122e",
  wrist: bands(["#fff", GOLD, "#d8273f", GOLD, "#fff"]),
  behind: (
    <>
      <path d="M40 46C36 28 45 17 58 17s22 9 22 25c0 18 5 34 8 52-7 4-15 4-21 0 1-14 0-24-4-32z" fill="#c4152f" />
      <path d="M72 21c5 4 8 12 8 21 0 18 5 34 8 52" fill="none" stroke={GOLD} strokeWidth="2.6" strokeLinecap="round" />
      <g fill={GOLD}><circle cx="73" cy="52" r="1" /><circle cx="76" cy="64" r="1" /><circle cx="72" cy="74" r="1" /><circle cx="79" cy="80" r="1" /></g>
    </>
  ),
  head: (
    <>
      <path d="M43.5 41c-.5-9 4-14.5 13-14.5S70 32 69 42c-2-5-6-9-12.5-11C50 33 45.5 36 43.5 41z" fill={HAIR} />
      <path d="M41.5 46C38 29 46 18.5 57.5 18.5S75 28 72.5 48" fill="none" stroke={GOLD} strokeWidth="3" strokeLinecap="round" />
      <path d="M41.5 46C38 29 46 18.5 57.5 18.5S75 28 72.5 48" fill="none" stroke="#fff3dc" strokeWidth="1" strokeDasharray="0.1 2.6" strokeLinecap="round" />
      {/* Tikli, bindi, nose ring with its chain, jhumka */}
      <path d="M55.5 24v8.5" stroke={GOLD} strokeWidth="1.3" /><circle cx="55.5" cy="34" r="2" fill={GOLD} /><circle cx="55.5" cy="34" r="0.9" fill="#e5484d" />
      <circle cx="53.7" cy="38.6" r="1.1" fill="#d8273f" />
      <g fill="#fff"><circle cx="50" cy="36.6" r="0.5" /><circle cx="47.7" cy="37" r="0.5" /><circle cx="58" cy="36.3" r="0.5" /><circle cx="60.5" cy="36.5" r="0.5" /></g>
      <circle cx="51" cy="47.3" r="2" fill="none" stroke={GOLD} strokeWidth="0.9" /><path d="M53 47.5c5 1.5 11 .5 15-2" fill="none" stroke={GOLD} strokeWidth="0.7" />
      <path d="M69 47v3" stroke={GOLD} strokeWidth="1.2" /><path d="M66 55a3 5 0 0 1 6 0z" fill={GOLD} /><circle cx="69" cy="56.5" r="0.9" fill="#fff3dc" />
    </>
  ),
  body: (
    <>
      <path d="M45 90l-10 53h48l-8-53z" fill="#d11f3a" />
      <path d="M52 92l-5 45M59 92l-1 45M66 92l3 45" stroke="#a5122e" strokeWidth="1.5" />
      <path d="M36 137h46l1 7H35z" fill={GOLD} /><path d="M37 140.5h44" stroke="#a5122e" strokeWidth="1.2" strokeDasharray="1.5 2" />
      <path d="M46 65c7-4 17-4 23 0 5 4 5 12 6 26H45c0-12-3-21 1-26z" fill="#a5122e" />
      <path d="M44 100c-1-5 0-9 2-12l20-24c5 0 8 3 9 9l3 43c-12-1-26-6-34-16z" fill="#d11f3a" />
      <path d="M44.5 98C52 88 60 76 66 64" fill="none" stroke={GOLD} strokeWidth="3" /><path d="M44 100c8 10 22 15 34 16" fill="none" stroke={GOLD} strokeWidth="3" />
      <g fill={GOLD}><circle cx="62" cy="86" r="1.3" /><circle cx="69" cy="78" r="1.3" /><circle cx="70" cy="94" r="1.3" /><circle cx="59" cy="99" r="1.3" /><circle cx="70" cy="107" r="1.3" /><circle cx="43" cy="116" r="1.2" /><circle cx="63" cy="126" r="1.2" /><circle cx="76" cy="130" r="1.2" /><circle cx="50" cy="130" r="1.2" /></g>
      {/* Choker and long necklace */}
      <path d="M52 63.5c2 4 9.5 4 11.5 0" fill="none" stroke={GOLD} strokeWidth="2.6" /><path d="M49.5 65c2 17 14 17 16 0" fill="none" stroke={GOLD} strokeWidth="1.5" /><circle cx="57.5" cy="78" r="2.6" fill={GOLD} /><circle cx="57.5" cy="78" r="1.2" fill="#2fa36b" />
    </>
  ),
};

const MODERN: Look = {
  skin: "#d59c6e",
  leg: (dark) => (
    <>
      <path d="M44 95h13l1 49H44z" fill={dark ? "#6f9dcc" : "#8db9e2"} />
      <path d="M44 138h14" stroke={dark ? "#5b88b8" : "#6b9aca"} strokeWidth="1.2" />
      <path d="M38 149c0-3.5 3.5-5.5 7.5-5.5H58v5.5z" fill={dark ? "#dfe6ee" : "#fff"} />
    </>
  ),
  sleeve: "#f2795f",
  longSleeve: true,
  wrist: <path d="M23.3 78.3l3 7.5" stroke={GOLD_LIGHT} strokeWidth="2.2" strokeLinecap="round" />,
  behind: <path d="M43 40c-1-13 5-19 14.5-19S74 28 74 41c0 9 4 14 1 26-6 4-13 3-17-1H44c-4-7 0-16-1-26z" fill="#5a3322" />,
  head: (
    <>
      <path d="M43.3 43c-2-13 3-20 13.7-20 11 0 16 8 14.5 21-2-3-3.5-8-4-13-5 3.5-13 4-19 2-2 2-4 6-5.2 10z" fill="#5a3322" />
      <path d="M70 36c3 8 1 17 3 27" fill="none" stroke="#8a5233" strokeWidth="1.6" strokeLinecap="round" />
      {/* Sunglasses pushed up, hoop earring */}
      <path d="M44 29.5c4-3 8-4 12-4M56 25.5c4 0 8 1 11.5 3.5" stroke={GOLD} strokeWidth="1.2" fill="none" /><g fill="#23364a" stroke={GOLD} strokeWidth="0.9"><ellipse cx="50" cy="28.5" rx="4.8" ry="3.4" transform="rotate(-14 50 28.5)" /><ellipse cx="62" cy="28.3" rx="4.8" ry="3.4" transform="rotate(12 62 28.3)" /></g>
      <circle cx="69" cy="52" r="2.9" fill="none" stroke={GOLD} strokeWidth="1.3" />
    </>
  ),
  body: (
    <>
      <path d="M45 94h25l1 12H44z" fill="#8db9e2" />
      <path d="M46 65c7-4 17-4 23 0l1 36H46z" fill="#fff" />
      <path d="M46 65l6-2 2 40H42c0-14 0-30 4-38zM69 65l-7-2-1 40h14c0-14-2-30-6-38z" fill="#f2795f" />
      <path d="M52 63l-3 12 5 3M62 63l4 12-4.5 3" fill="none" stroke="#c9533b" strokeWidth="1.3" strokeLinejoin="round" />
      <path d="M54 66.5c1.5 4 5.5 4 7 0" fill="none" stroke={GOLD} strokeWidth="1" /><Gem x={57.5} y={71.5} s={0.38} />
      <path d="M69 68c8 8 12 18 12 28" fill="none" stroke={GOLD} strokeWidth="1.6" /><path d="M71 96h20a2 2 0 0 1 2 2v13a3 3 0 0 1-3 3H72a3 3 0 0 1-3-3V98a2 2 0 0 1 2-2z" fill="#fff3dc" /><path d="M69 98h24c0 6-5 8-12 8s-12-2-12-8z" fill="#f3d9a6" /><circle cx="81" cy="106" r="1.9" fill={GOLD} />
    </>
  ),
};

const VILLAGE: Look = {
  skin: "#c08656",
  leg: (dark) => (
    <>
      <path d="M46 122h8v22h-8z" fill={dark ? "#a87247" : "#c08656"} />
      <path d="M39 149c0-3.5 3.5-5.5 7.5-5.5H54v5.5z" fill={dark ? "#a87247" : "#c08656"} />
      <path d="M46 142h8" stroke="#e8eef2" strokeWidth="1.8" />
    </>
  ),
  sleeve: "#d9333f",
  wrist: bands(["#2fa36b", "#e5484d", "#2fa36b", "#e5484d"]),
  behind: <circle cx="66" cy="33" r="9" fill={HAIR} />,
  head: (
    <>
      <path d="M43.5 43c-2-13 3-19.5 13.5-19.5S72.5 31 70 45c-2-6-6.5-11-13.5-14.5C50 33 45 37 43.5 43z" fill={HAIR} />
      <path d="M56.5 24v6.5" stroke="#c08656" strokeWidth="0.9" />
      {/* A long plait over the shoulder, with a red ribbon */}
      <g fill={HAIR} stroke="#4d332a" strokeWidth="0.8"><ellipse cx="71" cy="52" rx="4.3" ry="5" /><ellipse cx="72.5" cy="60" rx="4.2" ry="5" /><ellipse cx="73.5" cy="68" rx="4" ry="5" /><ellipse cx="74" cy="76" rx="3.7" ry="4.8" /><ellipse cx="74" cy="83.5" rx="3.2" ry="4.5" /></g>
      <path d="M74 88l-5.5-3v6zM74 88l5.5-3v6z" fill="#e5484d" /><path d="M72 89h4l1 8c-2 1.5-4 1.5-6 0z" fill={HAIR} />
      <g fill="#ff7a59"><circle cx="69" cy="31" r="2.6" /><circle cx="73" cy="33" r="2.6" /><circle cx="72" cy="37.5" r="2.6" /><circle cx="67.5" cy="37" r="2.6" /><circle cx="66" cy="33" r="2.6" /></g><circle cx="69.5" cy="34.5" r="1.9" fill={GOLD} />
      <circle cx="53.7" cy="37.5" r="1.3" fill="#d8273f" /><circle cx="51" cy="46.3" r="0.8" fill={GOLD} /><circle cx="68.5" cy="48" r="1.3" fill={GOLD} />
    </>
  ),
  body: (
    <>
      <path d="M45 90l-8 49h43l-6-49z" fill="#2f9e6b" /><path d="M38 133h41l1 6H37z" fill="#d9333f" /><path d="M53 93l-4 40M61 93l1 40" stroke="#237d53" strokeWidth="1.4" />
      <path d="M46 65c7-4 17-4 23 0 5 4 5 12 6 26H45c0-12-3-21 1-26z" fill="#d9333f" />
      <path d="M44.5 100c-1-5 0-9 2-12l20-24c5 0 8 3 9 9l3 40c-12-1-26-4-34-13z" fill="#2f9e6b" /><path d="M45 98C52 88 60 76 66 64M44.5 101c9 8 21 11 33.5 12" fill="none" stroke="#d9333f" strokeWidth="3" />
      <path d="M53 64c2 5 7.5 5 9.5 0" fill="none" stroke="#e8eef2" strokeWidth="1.3" strokeDasharray="0.1 1.9" strokeLinecap="round" />
      {/* A basket of flowers */}
      <path d="M71 96c0-16 24-16 24 0" fill="none" stroke="#a06a2c" strokeWidth="2.2" />
      <g><circle cx="74" cy="95" r="3.6" fill="#ff7a59" /><circle cx="80" cy="93" r="3.8" fill="#fff3dc" /><circle cx="86" cy="93.5" r="3.8" fill={GOLD} /><circle cx="92" cy="95" r="3.6" fill="#e88a9c" /></g>
      <path d="M69 97h28l-3.5 15a3 3 0 0 1-3 2.3H75.5a3 3 0 0 1-3-2.3z" fill="#d9a55c" /><path d="M70 102h26M71.5 107h23M76 97l2 17M83 97v17M90 97l-2 17" stroke="#a06a2c" strokeWidth="1.1" />
    </>
  ),
};

const SCHOOL: Look = {
  skin: "#d29868",
  leg: (dark) => (
    <>
      <path d="M45 100h10v44H45z" fill={dark ? "#dbe4ee" : "#fff"} />
      <path d="M38 149c0-3.5 3.5-5.5 7.5-5.5H55v5.5z" fill={dark ? "#6f3828" : "#8a4a37"} />
    </>
  ),
  sleeve: "#4f93e0",
  wrist: <path d="M23.5 78.3l3 7.5" stroke="#e5484d" strokeWidth="1.9" strokeLinecap="round" />,
  behind: (
    <>
      {[41, 72].map((x, i) => (
        <g key={x}>
          <g fill={HAIR} stroke="#4d332a" strokeWidth="0.7"><ellipse cx={x} cy="50" rx="3.8" ry="4.5" /><ellipse cx={x + (i ? 1.2 : -1.2)} cy="57" rx="3.6" ry="4.5" /><ellipse cx={x + (i ? 1.8 : -1.8)} cy="64" rx="3.2" ry="4.3" /></g>
          <path d={`M${x + (i ? 2 : -2)} 69l-5.5-3.5v7zM${x + (i ? 2 : -2)} 69l5.5-3.5v7z`} fill="#fff" /><circle cx={x + (i ? 2 : -2)} cy="69" r="1.5" fill="#e5484d" />
        </g>
      ))}
    </>
  ),
  head: (
    <>
      <path d="M43.3 44c-2.5-14 3-20.5 13.7-20.5S72.5 30 70 45c-1.5-3-2.3-6-2.5-9.5-3 1-5.5.5-7.5-1-3 2-9 2.5-12.5.5-1.5 2.5-3 5-4.2 9z" fill={HAIR} />
      <path d="M44.5 33C48 25.5 64 24.5 69.5 32.5" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
    </>
  ),
  body: (
    <>
      <path d="M71 68h10c6 0 9 4 9 9v23a4 4 0 0 1-4 4H71z" fill="#f2795f" /><path d="M76 84h14v11a3 3 0 0 1-3 3H76z" fill="#d95f46" /><path d="M80 88h7" stroke={GOLD_LIGHT} strokeWidth="1.6" strokeLinecap="round" />
      <path d="M46 65c7-4 17-4 23 0 5 4 4 14 5 24l5 30c-13 4-29 4-43 0l6-30c1-10 0-20 4-24z" fill="#4f93e0" /><path d="M50 98l-4 22M58 98v23M66 98l4 22" stroke="#3a78c2" strokeWidth="1.2" />
      {/* The white cross sash, belt and collar of the uniform */}
      <path d="M48.5 65L68 91M67.5 65L46 91" stroke="#fff" strokeWidth="5.5" /><path d="M43.5 93.5h29.5" stroke="#fff" strokeWidth="4.5" /><rect x="55.5" y="91" width="5" height="5" rx="1" fill={GOLD} />
      <path d="M51 63l6.5 5.5L64 63l2.5 3-5 5-4-3-4 3-5-5z" fill="#fff" stroke="#d5dfe9" strokeWidth="0.7" />
      <path d="M70 67c3 8 4 16 3 24" fill="none" stroke="#d95f46" strokeWidth="3" />
    </>
  ),
};

/** The customers, in the order they visit the shop. */
const CUSTOMERS = [BRIDE, MODERN, VILLAGE, SCHOOL];

export function Customer({ visit }: { visit: number }) {
  return <Person look={CUSTOMERS[visit % CUSTOMERS.length]} visit={visit} />;
}

export const Coin = () => (
  <svg viewBox="0 0 24 24">
    <circle cx="12" cy="12" r="11" fill="#ffc247" stroke={GOLD_DARK} strokeWidth="1.5" />
    <path d="M9 6.5v9.5a2.5 2.5 0 0 0 5 0M6.5 10.5h8" fill="none" stroke="#8f5c00" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

const BAGS = [[WINE, CREAM], ["#1f8a7a", "#ffd7c7"], ["#c9476b", GOLD_LIGHT], ["#6b4fb3", "#ffd7e3"]];

/** Two paper bags from the shop. Their handles meet at 0,0, in the hand. */
function BagPair({ visit }: { visit: number }) {
  const [big, small] = BAGS[visit % BAGS.length];
  return (
    <>
      <path d="M3 10C3 3 1 0 0 0s7 2 11 10" fill="none" stroke={GOLD} strokeWidth="1.3" />
      <path d="M0 9h15v18H0z" fill={small} /><path d="M12 9h3v18h-3z" fill="#000" opacity="0.1" />
      <path d="M-12 11C-10 3-3 0 0 0s3 5 3 11" fill="none" stroke={GOLD} strokeWidth="1.5" />
      <path d="M-13 11l3-3 3 3 3-3.5 3.5 3.5 3-3 2.5 3z" fill="#fff" />
      <path d="M-15 10.5H6V35h-21z" fill={big} /><path d="M2 10.5h4V35H2z" fill="#000" opacity="0.16" />
      <path d="M-15 31h21v1.5h-21z" fill={GOLD} /><Gem x={-6.5} y={20.5} s={0.9} />
    </>
  );
}

export const Bags = ({ visit }: { visit: number }) => <svg viewBox="-20 -2 40 40"><BagPair visit={visit} /></svg>;
