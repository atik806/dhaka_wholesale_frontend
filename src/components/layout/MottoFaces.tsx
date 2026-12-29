/**
 * The heads of the people in MottoScene.tsx. Everyone has a face of their own:
 * its outline, eyes, brows, nose and lips are given in a FaceLook, and drawn
 * here with the same light, which comes from the left. A head is drawn four
 * times its size, with the base of the neck at 0,0, and looks to the left.
 */
import type { ReactNode } from "react";

const GOLD = "#f5b73c";
const GOLD_DARK = "#b9770f";
const INK = "#1c0f0b";

/** From the space of a head to the space of the scene. */
const scale = (size = 1) => `scale(${0.23 * size})`;

const n = (value: number) => +value.toFixed(1);

type Smile = "gentle" | "teeth" | "laugh";

export interface FaceLook {
  /** Names its gradients. */
  id: string;
  /** Skin in the light, as it is, and in the shadow; and the colour of fine lines on it. */
  light: string;
  skin: string;
  tone: string;
  line: string;
  /** The size of the head next to the others. */
  size?: number;
  /** The contour of the face. */
  outline: string;
  eyes: {
    /** The height they are at, and how far they are from each other. */
    y: number;
    apart?: number;
    wide: number;
    high: number;
    /** How much the outer corner is raised. */
    tilt: number;
    iris: string;
    /** How strong the lashes are, and how far they go past the corner. */
    lash: number;
    wing?: number;
    /** From the lashes to the fold of the lid. */
    fold: number;
    /** Eyeshadow. */
    shadow?: string;
    /** Kohl along the lower lid. */
    kohl?: boolean;
  };
  brows: { y: number; long: number; arch: number; thick: number; drop: number; color: string };
  nose: { wide: number; long: number };
  lips: { y: number; wide: number; up: number; low: number; color: string; dark: string };
  /** How she smiles with the parcel, and whether she looks down. */
  smile: Smile;
  shy?: boolean;
  /** How much colour is in the cheeks. */
  blush: number;
  /** Hair or cloth behind the head, and over the face. */
  behind?: ReactNode;
  hair?: ReactNode;
  /** On the skin, below the eyes and lips: freckles or make-up. */
  marks?: ReactNode;
  /** Over the eyes and lips: glasses or a nose ring. */
  front?: ReactNode;
}

/* ------------------------------------------------------------- Drawing --- */

/** Neck, ear and face, with everything that does not move. */
export function Head({ id, light, skin, tone, line, size, outline, nose, behind, hair, marks }: FaceLook) {
  return (
    <g transform={scale(size)}>
      <defs>
        <linearGradient id={`mf-${id}`} x1="0" y1="0.3" x2="1" y2="0.55"><stop stopColor={light} /><stop offset="0.55" stopColor={skin} /><stop offset="1" stopColor={tone} /></linearGradient>
      </defs>
      {behind}
      <path d="M-20-50C-18-20-19 0-27 14-14 34 20 34 32 14 25 2 25-20 27-50z" fill={skin} />
      <path d="M-19-34C-6-14 18-18 26-40 25-20 25-8 28 6 12-2-10-12-19-20z" fill={tone} opacity="0.75" />
      <path d="M44-104c8-6 15 1 13 13-1 9-6 18-12 17z" fill={skin} /><path d="M49-98c5-1 5 6 2 14" fill="none" stroke={line} strokeWidth="1.6" strokeLinecap="round" opacity="0.6" />
      <path d={outline} fill={`url(#mf-${id})`} />
      {/* The side of the nose, its bridge and its tip */}
      <g transform={`translate(-17 -62) scale(${nose.wide} ${nose.long})`}>
        <path d="M6-36C3-26 3-16 8-9c4 5 2 9-3 9C0-1-2-8-1-16-1-24 1-31 6-36z" fill={tone} opacity="0.6" />
        <path d="M-2-30C-3-22-6-15-7-9" fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="3.4" strokeLinecap="round" />
        <path d="M-6-30C-7-22-12-14-12-7c0 4 3 6 6 6" fill="none" stroke={line} strokeWidth="1.3" strokeLinecap="round" strokeOpacity="0.55" />
        <path d="M-7-1c2 2 6 2 8 0M9-8c4 3 3 8-2 8" fill="none" stroke={line} strokeWidth="1.5" strokeLinecap="round" opacity="0.8" />
        <ellipse cx="3.6" cy="-1.2" rx="2.6" ry="1.2" transform="rotate(-14 3.6 -1.2)" fill={line} /><ellipse cx="-7.4" cy="-1.8" rx="1.6" ry="1" fill={line} opacity="0.8" />
      </g>
      {marks}
      {hair}
    </g>
  );
}

/** The lids of an open eye. The outer corner is on the right. */
function lids({ wide, high, tilt }: FaceLook["eyes"], happy: boolean) {
  const a = wide / 2;
  const top = high * (happy ? 0.86 : 1);
  const low = happy ? 2.4 : 5.4;
  return {
    a,
    top,
    upper: `C${n(-a * 0.6)} ${n(-top * 1.2)} ${n(a * 0.35)} ${n(-top * 1.3)} ${n(a)} ${-tilt}`,
    lower: `C${n(a * 0.55)} ${n(low * 1.25)} ${n(-a * 0.35)} ${n(low * 1.35)} ${n(-a)} 2.5`,
  };
}

function Eye({ id, far, look, tone, line, happy }: { id: string; far?: boolean; look: FaceLook["eyes"]; tone: string; line: string; happy: boolean }) {
  const { lash, wing = 1, fold, shadow, kohl, tilt, iris } = look;
  const { a, top, upper, lower } = lids(look, happy);
  const start = `M${n(-a)} 2.5`;
  const crease = `M${n(-a * 0.78)} ${n(-top * 0.42 - fold)}C${n(-a * 0.4)} ${n(-top * 1.12 - fold)} ${n(a * 0.45)} ${n(-top * 1.2 - fold)} ${n(a * 1.02)} ${n(-tilt - fold * 0.7)}`;
  return (
    <>
      <clipPath id={id}><path d={`${start}${upper}${lower}z`} /></clipPath>
      {shadow && <path d={`${start}C${n(-a * 0.7)} ${n(-top * 1.2 - fold * 2)} ${n(a * 0.5)} ${n(-top * 1.35 - fold * 2.2)} ${n(a + 5)} ${-tilt - 4}L${n(a)} ${-tilt}z`} fill={shadow} opacity="0.7" />}
      <g clipPath={`url(#${id})`}>
        <path d="M-20-20h40v40h-40z" fill="#fffaf6" />
        <g transform={`translate(${far ? 2.6 : -2.4} -0.8)`}><circle r="7" fill={INK} /><circle r="6.1" fill={iris} /><path d="M-4.6 2.2a5.2 5.2 0 0 0 9.2 0C3 4.6-3 4.6-4.6 2.2z" fill="#fff" opacity="0.28" /><circle r="3.1" fill="#0d0605" /></g>
        <path d={`${start}${upper}`} fill="none" stroke="#3a1c14" strokeOpacity="0.32" strokeWidth="5" />
        <circle cx={far ? 4.8 : -4.6} cy="-3.4" r="1.9" fill="#fff" /><circle cx={far ? 0.6 : -0.2} cy="1.8" r="0.9" fill="#fff" opacity="0.75" />
      </g>
      <path d={`M${n(a)} ${-tilt}${lower}`} fill="none" stroke={kohl ? INK : line} strokeWidth={kohl ? 1.6 : 1.1} strokeOpacity={kohl ? 0.85 : 0.6} />
      <path d={`${start}${upper}l${n(wing * 4)} ${n(-wing * 2.6)}C${n(a * 0.45)} ${n(-top * 1.3 - lash * 1.5)} ${n(-a * 0.6)} ${n(-top * 1.2 - lash)} ${n(-a)} 2.5z`} fill={INK} />
      {lash > 1.6 && <path d={`M${n(a * 0.62)} ${n(-top * 0.78)}l3.4-3.6M${n(a * 0.86)} ${n(-top * 0.5)}l4-3`} stroke={INK} strokeWidth="1.3" strokeLinecap="round" />}
      <path d={crease} fill="none" stroke={line} strokeWidth="1.2" strokeLinecap="round" strokeOpacity="0.75" />
      {happy && <path d={`M${n(-a * 0.6)} 7.4C${n(-a * 0.2)} 9.4 ${n(a * 0.4)} 9 ${n(a * 0.85)} 5.6`} fill="none" stroke={tone} strokeWidth="1.6" strokeLinecap="round" strokeOpacity="0.7" />}
    </>
  );
}

/** A closed lid with its lashes; it covers an open eye. */
function Lid({ look, skin, line }: { look: FaceLook["eyes"]; skin: string; line: string }) {
  const { wide, high, tilt, lash, shadow } = look;
  const a = wide / 2;
  const edge = `C${n(-a * 0.4)} 7.6 ${n(a * 0.45)} 7.4 ${n(a)} ${n(1 - tilt)}`;
  return (
    <>
      <path d={`M${n(-a - 0.6)} 2.5C${n(-a * 0.6)} ${n(-high * 1.45)} ${n(a * 0.4)} ${n(-high * 1.6)} ${n(a + 1.5)} ${-tilt - 1}L${n(a)} ${n(1 - tilt)}C${n(a * 0.45)} 9 ${n(-a * 0.4)} 9 ${n(-a)} 2.5z`} fill={skin} />
      {shadow && <path d={`M${n(-a)} 2.5C${n(-a * 0.6)} ${n(-high * 1.2)} ${n(a * 0.4)} ${n(-high * 1.35)} ${n(a + 3)} ${-tilt - 2}L${n(a)} ${n(1 - tilt)}C${n(a * 0.45)} 7.4 ${n(-a * 0.4)} 7.6 ${n(-a)} 2.5z`} fill={shadow} opacity="0.8" />}
      <path d={`M${n(-a * 0.7)} ${n(-high * 0.62)}C${n(-a * 0.3)} ${n(-high * 1.2)} ${n(a * 0.4)} ${n(-high * 1.25)} ${n(a * 0.95)} ${n(-tilt - 3)}`} fill="none" stroke={line} strokeWidth="1.1" strokeLinecap="round" strokeOpacity="0.6" />
      <path d={`M${n(-a)} 2.5${edge}`} fill="none" stroke={INK} strokeWidth={0.9 + lash * 0.6} strokeLinecap="round" />
      {lash > 1.6 && <path d={`M${n(-a * 0.3)} 6l-1.2 3.4M${n(a * 0.15)} 6.4l.3 3.6M${n(a * 0.55)} 5l2 3.4M${n(a * 0.88)} ${n(2.4 - tilt)}l3.4 2.4`} stroke={INK} strokeWidth="1.2" strokeLinecap="round" />}
    </>
  );
}

/** Both eyes or both brows. The far one is a little narrower, and mirrored. */
function pair({ eyes: { y, apart = 46 } }: FaceLook, draw: (far: boolean) => ReactNode, dy = 0) {
  return (
    <>
      <g transform={`translate(${n(-10 - apart / 2)} ${y + dy}) scale(-0.82 1)`}>{draw(true)}</g>
      <g transform={`translate(${n(-10 + apart / 2)} ${y + dy})`}>{draw(false)}</g>
    </>
  );
}

/** Closed for a moment. */
export function Blink(look: FaceLook) {
  return <g transform={scale(look.size)}>{pair(look, () => <Lid look={look.eyes} skin={look.skin} line={look.line} />)}{look.front}</g>;
}

function Lips({ y, wide, up, low, color, dark, line, tone, smile }: FaceLook["lips"] & { line: string; tone: string; smile?: Smile }) {
  const w = wide * (smile ? (smile === "gentle" ? 1.18 : 1.22) : 1);
  const left = -w * 0.45;
  const right = w * 0.55;
  const corner = smile ? -3.8 : -2.5;
  const open = smile === "laugh" ? 9 : smile === "teeth" ? 5.4 : 0;
  const thin = smile ? 0.78 : 1;
  const full = open ? 0.8 : 0.6;
  const middle = smile ? 2 : 1.3;
  /** A curve between the corners, whose middle is at `at`. */
  const curve = (at: number, back?: boolean) => {
    const pull = n((at - corner * 0.25) / 0.75);
    return back ? `C${n(right * full)} ${pull} ${n(left * full)} ${pull} ${n(left)} ${corner}` : `C${n(left * full)} ${pull} ${n(right * full)} ${pull} ${n(right)} ${corner}`;
  };
  const top = middle - up * thin;
  const from = `M${n(left)} ${corner}`;
  return (
    <g transform={`translate(-13 ${y})`}>
      <ellipse cx={n(w * 0.04)} cy={n(middle + open + low * thin + 3.4)} rx={n(w * 0.2)} ry="1.8" fill={tone} opacity="0.7" />
      {open > 0 && <><path d={`${from}${curve(middle - 0.6)}${curve(middle + open + 1, true)}z`} fill="#5c1420" /><path d={`${from}${curve(middle - 0.6)}${curve(middle + Math.min(open, 5.6), true)}z`} fill="#fffdf9" /></>}
      {smile === "laugh" && <path d={`M${n(left * 0.42)} ${middle + open - 0.6}q${n(w * 0.22)}-3.6 ${n(w * 0.44)} 0-${n(w * 0.22)} 3.4-${n(w * 0.44)} 0z`} fill="#dd6a78" />}
      <path d={`${from}${curve(middle + open)}${curve(middle + open + low * thin, true)}z`} fill={color} />
      <ellipse cx={n(w * 0.02)} cy={n(middle + open + low * thin * 0.48)} rx={n(w * 0.15)} ry={n(low * 0.17)} fill="#fff" opacity="0.38" />
      <path d={`${from}C${n(left * 0.6)} ${n(corner - up * 0.4)} ${n(-w * 0.24)} ${n(top)} ${n(-w * 0.13)} ${n(top)}Q${n(-w * 0.05)} ${n(top)} ${n(-w * 0.02)} ${n(top + up * 0.28)}Q${n(w * 0.03)} ${n(top)} ${n(w * 0.1)} ${n(top)}C${n(w * 0.26)} ${n(top)} ${n(right * 0.7)} ${n(corner - up * 0.3)} ${n(right)} ${corner}${curve(middle, true)}z`} fill={color} />
      <path d={`${from}${curve(middle)}`} fill="none" stroke={dark} strokeWidth={open ? 0.8 : 1.4} strokeLinecap="round" />
      {smile && <path d={`M${n(left - 4)} ${corner - 5}q-3.4 4-1.6 8.4M${n(right + 4)} ${corner - 5.4}q4.4 4 2.2 9`} fill="none" stroke={line} strokeWidth="1.2" strokeLinecap="round" strokeOpacity="0.2" />}
    </g>
  );
}

/** What changes when someone smiles: brows, eyes, cheeks and lips. */
export function Features({ happy = false, ...look }: FaceLook & { happy?: boolean }) {
  const { id, skin, tone, line, size, eyes, brows, lips, smile, shy, blush, front } = look;
  const { long, arch, thick, drop } = brows;
  const mood = happy ? "b" : "a";
  return (
    <g transform={scale(size)}>
      <radialGradient id={`mf-${id}-${mood}`}><stop stopColor="#ee6a78" stopOpacity={n(blush * (happy ? 10 : 7)) / 10} /><stop offset="1" stopColor="#ee6a78" stopOpacity="0" /></radialGradient>
      <g fill={`url(#mf-${id}-${mood})`}><ellipse cx="-40" cy={eyes.y + 25} rx="13" ry="12" /><ellipse cx="24" cy={eyes.y + 26} rx="19" ry="14" /></g>
      {pair(look, () => (
        <path
          transform={`translate(${n(-long * 0.46)} ${brows.y - eyes.y - (happy ? 2 : 0)})`}
          d={`M0 ${n(thick * 0.3)}C${n(long * 0.3)} ${-arch} ${n(long * 0.62)} ${n(-arch * 1.25)} ${long} ${drop}C${n(long * 0.62)} ${n(thick * 0.72 - arch * 1.2)} ${n(long * 0.3)} ${n(thick - arch)} 1 ${n(thick * 1.25)}-.6 ${n(thick)}-.6 ${n(thick * 0.6)} 0 ${n(thick * 0.3)}z`}
          fill={brows.color}
        />
      ))}
      {pair(look, (far) => (happy && shy ? <Lid look={eyes} skin={skin} line={line} /> : <Eye id={`mf-${id}-${mood}${far ? "f" : "n"}`} far={far} look={eyes} tone={tone} line={line} happy={happy} />))}
      <Lips {...lips} line={line} tone={tone} smile={happy ? smile : undefined} />
      {front}
    </g>
  );
}

/** Fine lines that follow the hair. */
const strands = (d: string, color: string, opacity = 0.5) => <path d={d} fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeOpacity={opacity} />;

/** The shadow that hair throws on the forehead, along the hairline. */
const under = (d: string, color: string) => <><path d={d} fill="none" stroke={color} strokeWidth="19" strokeOpacity="0.28" /><path d={d} fill="none" stroke={color} strokeWidth="11" strokeOpacity="0.3" /></>;

/** A plait that hangs from x, y, one knot under the other. */
const plait = (x: number, y: number, knots: number, slant: number, fill: string) => (
  <g transform={`translate(${x} ${y})`}>
    {Array.from({ length: knots }, (_, i) => {
      const w = 17 - i * 0.7;
      return (
        <g key={i} transform={`translate(${n(slant * i)} ${i * 22})`}>
          <path d={`M0-14C${-w}-16 ${-w - 2} 4 ${n(-w * 0.5)} 14-4 19 3 18 5 13 ${w + 2} 6 ${w}-15 0-14z`} fill={fill} />
          <path d={`M${n(-w * 0.8)}-4C-8 2-3 8 2 15M${n(w * 0.8)}-6C8-1 3 5-2 9M${n(-w * 0.4)}-9C-4-4 0 1 3 7`} fill="none" stroke="#7a5546" strokeWidth="1.3" strokeLinecap="round" strokeOpacity="0.65" />
        </g>
      );
    })}
  </g>
);

/* -------------------------------------------------------------- People --- */

/** A child: round cheeks, a small nose and big dark eyes under a fringe. */
const school: FaceLook = {
  id: "school",
  size: 1.1,
  light: "#fff1e6",
  skin: "#fbe0cf",
  tone: "#efbda3",
  line: "#b9775c",
  outline: "M-51-110C-54-98-53-90-54-82-60-70-58-56-49-46-41-36-28-31-14-31 4-31 28-36 42-50 52-62 51-82 50-98 51-134 36-160 0-160-35-160-49-134-51-110z",
  eyes: { y: -85, apart: 49, wide: 29, high: 12.4, tilt: 0, iris: "#4a2a18", lash: 1.5, wing: 0.5, fold: 3 },
  brows: { y: -109, long: 22, arch: 4, thick: 3, drop: 1, color: "#4b322a" },
  nose: { wide: 0.78, long: 0.62 },
  lips: { y: -48, wide: 23, up: 3.6, low: 5, color: "#e58d8b", dark: "#a84f55" },
  smile: "laugh",
  blush: 0.6,
  marks: <g fill="#c98567" opacity="0.6">{[[-36, -68], [-31, -64], [-41, -63], [6, -68], [12, -64], [18, -69], [13, -72]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="1" />)}</g>,
  behind: (
    <>
      <path d="M-58-70C-72-140-40-180 0-180S74-140 62-68L40-50h-80z" fill="url(#mt-black)" />
      {plait(-62, -48, 5, -2, "url(#mt-black)")}{plait(66, -48, 5, 2, "url(#mt-black)")}
      {[-71, 75].map((x) => <g key={x} transform={`translate(${x} 58)`}><path d="M-9 4C-12 18-9 30-4 36 2 34 8 32 10 28 12 18 10 8 8 4z" fill="url(#mt-black)" /><path d="M0 0C-10-14-26-14-28-4-28 8-12 10 0 2 12 10 28 8 28-4 26-14 10-14 0 0z" fill="#fff" stroke="#d5dfe8" strokeWidth="1.5" /><circle r="5" fill="#e23b47" /></g>)}
    </>
  ),
  hair: (
    <>
      {under("M-50-98C-46-112-36-120-28-120L22-121C36-120 44-112 48-98", "#d48e74")}
      <path d="M-56-88C-66-140-42-178 0-178S68-140 56-84C52-94 50-104 46-114 42-120 38-124 34-126 34-120 32-118 28-117 26-120 24-122 22-124 20-119 16-117 10-117 8-119 7-121 6-124 2-118-4-116-10-117-12-119-12-121-12-124-17-118-22-116-28-117-30-119-30-121-30-124-38-118-48-104-56-88z" fill="url(#mt-black)" />
      {strands("M-46-124C-40-142-26-152-10-154M-28-124C-24-138-14-148 2-152M-8-124C-6-136 2-146 12-150M14-124C16-134 18-142 22-148M36-124C38-132 38-138 36-146", "#8a6455", 0.55)}
      <path d="M-55-138C-38-176 34-180 57-136" fill="none" stroke="#fff" strokeWidth="9" strokeLinecap="round" /><path d="M-54-135C-36-171 34-175 56-133" fill="none" stroke="#cfdbe6" strokeWidth="2" strokeLinecap="round" />
      <circle cx="53" cy="-70" r="4" fill={GOLD} />
    </>
  ),
};

/** A long oval face, hazel almond eyes, straight brows and a slim nose. */
const hijabi: FaceLook = {
  id: "hijabi",
  light: "#fff4ec",
  skin: "#fce5d8",
  tone: "#eec3ae",
  line: "#b27d68",
  outline: "M-50-114C-53-102-51-94-50-88-52-78-50-66-45-55-39-40-27-23-14-22 0-22 22-38 34-54 44-66 48-82 48-98 49-132 34-160 0-160-34-160-48-138-50-114z",
  eyes: { y: -92, apart: 45, wide: 27, high: 8, tilt: 3, iris: "#7f7434", lash: 2.4, wing: 1.1, fold: 3.4, shadow: "#dfae9c" },
  brows: { y: -112, long: 30, arch: 3.2, thick: 5, drop: 1, color: "#54382b" },
  nose: { wide: 0.86, long: 1.02 },
  lips: { y: -45, wide: 25, up: 4.8, low: 6, color: "#cc7078", dark: "#8c3b48" },
  smile: "gentle",
  blush: 0.4,
  hair: (
    <>
      {/* Hijab: around the face, under the chin, and draped over the shoulders */}
      <path fillRule="evenodd" d="M0-180C-46-180-66-146-64-98-62-70-72-44-86-18-98 6-96 34-80 52-46 90 46 94 98 54 118 36 112 4 98-20 82-46 80-72 78-104 76-152 50-180 0-180zM-4-140C22-140 43-124 44-94 44-62 12-27-13-25-34-26-49-60-49-92-49-122-34-140-4-140z" fill="url(#mt-rose)" />
      <path d="M-49-100C-47-126-32-142-2-142S42-126 44-100C38-120 26-130-4-131-32-130-44-118-49-100z" fill="#b96f69" />
      <path d="M44-96C46-62 14-24-13-23-24-23-36-34-42-50-34-20-20-8 0-8 32-14 56-56 52-104 50-120 44-130 36-134 42-122 44-110 44-96z" fill="#c97f78" opacity="0.6" />
      <path d="M-66-28C-40 10 40 12 84-26 88-20 92-14 94-8 46 32-44 30-80-6-76-14-70-20-66-28zM-88 14C-50 54 56 56 106 16 106 24 104 32 100 38 50 74-48 70-84 32-86 26-88 20-88 14z" fill="#c97f78" opacity="0.42" />
      <path d="M58-130C70-100 62-64 78-30M-58-110C-54-84-62-56-72-36M-46 60C-30 40-20 26-18 10" fill="none" stroke="#b96f69" strokeWidth="2.6" strokeLinecap="round" strokeOpacity="0.6" />
      <path d="M-40-160C-14-178 30-174 54-146" fill="none" stroke="#fff" strokeOpacity="0.5" strokeWidth="6" strokeLinecap="round" />
      <circle cx="58" cy="-26" r="7" fill="#fffaf0" stroke={GOLD} strokeWidth="3" />
    </>
  ),
};

/** High cheekbones and a narrow chin, light brown eyes behind glasses, loose waves. */
const modern: FaceLook = {
  id: "modern",
  light: "#fff0e5",
  skin: "#fbdecb",
  tone: "#ecb89b",
  line: "#b07355",
  outline: "M-51-114C-54-102-52-95-51-89-56-80-54-69-47-56-39-42-25-25-15-23-5-23 14-40 30-56 43-69 49-84 49-100 50-134 35-160 0-160-35-160-49-138-51-114z",
  eyes: { y: -91, apart: 46, wide: 24, high: 8.6, tilt: 2, iris: "#a06a35", lash: 2, wing: 1, fold: 3.2 },
  brows: { y: -114, long: 27, arch: 6.5, thick: 3.6, drop: 3, color: "#7a4c33" },
  nose: { wide: 0.88, long: 0.86 },
  lips: { y: -46, wide: 28, up: 4.2, low: 6.2, color: "#de6a62", dark: "#963a3c" },
  smile: "laugh",
  blush: 0.42,
  behind: <path d="M-54-120C-74-86-52-60-70-30-84-6-62 14-74 40-60 56-38 50-28 34-24 20-24 8-24-4L32-4C32 8 34 24 42 36 54 52 76 54 88 38 76 14 98-4 84-30 70-58 88-88 66-124z" fill="url(#mt-brown)" />,
  hair: (
    <>
      {under("M-50-102C-46-126-32-142-14-148 18-136 42-126 47-104", "#cf8a68")}
      <path d="M-14-150C-32-142-46-126-51-104-54-90-50-78-56-62-62-46-54-34-62-14-80-30-66-50-72-68-78-88-68-104-68-118-66-158-38-182 0-182 46-182 74-154 72-112 72-92 84-80 78-58 72-38 88-26 76-2 62-20 66-40 58-58 50-76 54-90 48-106 42-128 18-138-14-150z" fill="url(#mt-brown)" />
      {strands("M-16-154C-40-148-58-130-61-104-63-84-60-70-65-50M-14-158C-44-156-64-134-66-108M-8-152C24-146 50-130 58-104 62-88 64-78 68-60M-2-160C36-156 62-136 66-104 66-90 74-78 74-64M10-168C40-166 62-146 68-122", "#d79a66", 0.75)}
      {strands("M66-40C70-30 74-22 74-10M-66-40C-70-32-68-24-66-18", "#d79a66", 0.6)}
      <circle cx="54" cy="-58" r="12" fill="none" stroke={GOLD} strokeWidth="3.6" />
    </>
  ),
  front: (
    <g fill="#fff" fillOpacity="0.13" stroke="#33231d" strokeWidth="2.6">
      <path d="M-52-101C-46-106-26-106-20-101-18-90-20-78-28-74-34-71-42-72-46-76-52-82-53-92-52-101z" /><path d="M-7-101C0-107 26-107 33-101 35-88 32-78 24-74 16-71 6-71 0-75-6-80-8-92-7-101z" />
      <path d="M-20-97C-16-101-11-101-7-97M33-98L49-94" fill="none" strokeLinecap="round" /><path d="M-46-96l8-5M0-95l11-7" stroke="#fff" strokeOpacity="0.7" strokeLinecap="round" />
    </g>
  ),
};

/** A broad, warm face with full lips, strong brows and eyes lined with kohl. */
const village: FaceLook = {
  id: "village",
  light: "#fde8d4",
  skin: "#f6d3b8",
  tone: "#e2aa87",
  line: "#a0664a",
  outline: "M-51-112C-54-100-53-94-53-87-59-76-58-60-50-47-43-34-30-25-14-24 6-24 29-32 42-49 51-62 51-82 50-98 51-132 36-160 0-160-35-160-49-136-51-112z",
  eyes: { y: -90, apart: 47, wide: 28, high: 9.6, tilt: 1, iris: "#38200f", lash: 2, wing: 0.7, fold: 3, kohl: true },
  brows: { y: -111, long: 31, arch: 5, thick: 5.4, drop: 3, color: "#22120d" },
  nose: { wide: 1.14, long: 0.92 },
  lips: { y: -46, wide: 28, up: 5.8, low: 7.6, color: "#c4595a", dark: "#7f2a33" },
  smile: "teeth",
  blush: 0.45,
  marks: <circle cx="14" cy="-40" r="1.9" fill="#4a261a" />,
  behind: <><path d="M-54-80C-66-144-38-180 0-180S72-142 60-76L30-60z" fill="url(#mt-black)" /><path d="M44-92C66-100 88-86 86-64 84-42 58-38 44-52z" fill="url(#mt-black)" /></>,
  hair: (
    <>
      {under("M-51-96C-46-124-30-141-10-150 22-137 45-118 51-90", "#c07a58")}
      <path d="M-10-152C-30-142-46-124-52-94-66-140-40-178 0-178S68-140 54-86C46-118 24-138-10-152z" fill="url(#mt-black)" /><path d="M-10-152C-8-162-4-170 0-177" fill="none" stroke="#e9bfa0" strokeWidth="2.6" strokeLinecap="round" />
      {strands("M-14-152C-34-146-48-130-54-112M-10-160C-34-158-52-142-57-122M-4-152C24-146 44-130 53-106M0-160C30-158 52-140 57-114M8-170C34-168 54-152 60-130", "#7d5848", 0.6)}
      {plait(74, -34, 9, 0.6, "url(#mt-black)")}
      <g transform="translate(79 172)"><path d="M0-6C-14-18-28-16-28-4-28 8-12 8 0 0 12 8 28 8 28-4 28-16 14-18 0-6z" fill="#e23b47" /><circle cy="-3" r="5.5" fill="#ff7b80" /><path d="M-8 2C-10 18-6 30-2 36 6 34 10 20 8 2z" fill="#22120d" /></g>
      <g transform="translate(56 -122)"><g fill="#ffb347">{[0, 60, 120, 180, 240, 300].map((a) => <ellipse key={a} cy="-12" rx="7.6" ry="12" transform={`rotate(${a})`} />)}</g><g fill="#ff9330">{[30, 90, 150, 210, 270, 330].map((a) => <ellipse key={a} cy="-7" rx="4.4" ry="7" transform={`rotate(${a})`} />)}</g><circle r="5.5" fill="#c9501c" /></g>
      <circle cx="-15" cy="-116" r="4.6" fill="#c8102e" /><circle cx="-6" cy="-66" r="2.4" fill={GOLD} stroke={GOLD_DARK} strokeWidth="0.8" />
      <path d="M53-74v7" stroke={GOLD_DARK} strokeWidth="3" /><path d="M43-50C43-62 48-67 53-67s10 5 10 17z" fill={GOLD} /><path d="M45-54h16" stroke={GOLD_DARK} strokeWidth="1.6" /><circle cx="53" cy="-46" r="3" fill={GOLD} />
    </>
  ),
};

/** Dressed for her wedding: thin arched brows, winged eyes, red lips, and dots of sandalwood on her forehead. */
const bride: FaceLook = {
  id: "bride",
  light: "#ffeee1",
  skin: "#f9dac7",
  tone: "#e8b195",
  line: "#a9674d",
  outline: "M-49-116C-52-104-51-96-50-89-55-79-53-67-46-54-39-40-27-26-14-24 0-24 20-37 33-53 44-66 47-82 47-98 48-132 34-160 0-160-33-160-47-140-49-116z",
  eyes: { y: -91, apart: 46, wide: 29, high: 8.8, tilt: 4, iris: "#54301a", lash: 3.2, wing: 1.9, fold: 4, shadow: "#c8792f", kohl: true },
  brows: { y: -114, long: 31, arch: 8, thick: 3, drop: 2, color: "#2a1610" },
  nose: { wide: 0.92, long: 0.95 },
  lips: { y: -45, wide: 25, up: 6, low: 7.4, color: "#c4122f", dark: "#7a0a1e" },
  smile: "gentle",
  shy: true,
  blush: 0.55,
  marks: <g fill="#fff">{[[-50, -106], [-47, -115], [-41, -122], [-33, -126], [-25, -127], [-1, -128], [9, -128], [19, -126], [28, -121], [35, -114], [40, -106]].map(([x, y], i) => <circle key={x} cx={x} cy={y} r={i % 2 ? 1.5 : 2.2} />)}</g>,
  behind: <path d="M-72-50C-84-136-54-186 2-186S96-136 82-48C82-22 90-2 102 14 84 26 60 28 44 20L-36 20C-56 28-78 26-94 14-80-2-72-24-72-50z" fill="#8f0c24" />,
  hair: (
    <>
      {under("M-49-102C-44-126-30-141-10-149 24-137 42-121 48-94", "#c98462")}
      <path d="M-10-150C-30-142-44-126-50-100-60-142-38-172 0-172S62-142 50-92C42-122 24-138-10-150z" fill="url(#mt-black)" />
      {strands("M-14-152C-34-144-46-132-52-114M-4-152C24-144 42-130 51-104M4-162C30-158 48-144 55-122", "#7d5848", 0.55)}
      <path d="M-66-46C-78-128-50-176 2-176S88-128 76-46" fill="none" stroke="#c4152f" strokeWidth="19" strokeLinecap="round" /><path d="M-59-48C-69-124-44-168 2-168S80-124 68-48" fill="none" stroke={GOLD} strokeWidth="8" strokeLinecap="round" /><path d="M-59-48C-69-124-44-168 2-168S80-124 68-48" fill="none" stroke="#fff3dc" strokeWidth="3" strokeDasharray="0.1 8" strokeLinecap="round" />
      {/* Tikli on the parting, with its chains */}
      <path d="M-10-156C-28-152-42-140-51-122M-10-156C14-152 38-138 49-116" fill="none" stroke={GOLD} strokeWidth="3" strokeDasharray="0.1 4.6" strokeLinecap="round" /><path d="M-10-162C-11-150-13-144-14-138" stroke={GOLD} strokeWidth="3.4" fill="none" /><circle cx="-14.5" cy="-131" r="8" fill={GOLD} stroke={GOLD_DARK} strokeWidth="1" /><circle cx="-14.5" cy="-131" r="4" fill="#d3122f" /><circle cx="-15" cy="-120.5" r="2.4" fill="#fff3dc" />
      <circle cx="-15.5" cy="-112" r="4.4" fill="#d3122f" />
      <path d="M52-74v10" stroke={GOLD_DARK} strokeWidth="3.4" /><path d="M39-40C39-56 45-64 52-64s13 8 13 24z" fill={GOLD} /><path d="M41-46h22" stroke={GOLD_DARK} strokeWidth="1.8" /><path d="M42-36h20" stroke="#fff3dc" strokeWidth="4.6" strokeDasharray="0.1 6.5" strokeLinecap="round" />
    </>
  ),
  front: <g fill="none" stroke={GOLD}><circle cx="-29" cy="-55" r="8.5" strokeWidth="2.6" /><path d="M-21-57C0-50 32-58 49-80" strokeWidth="1.8" strokeDasharray="2.6 1.4" /><circle cx="-31" cy="-47" r="1.8" fill="#d3122f" stroke="none" /></g>,
};

/** The delivery man: a firm jaw, straight brows and dark eyes. His head is mirrored in the scene. */
const man: FaceLook = {
  id: "man",
  light: "#fce3cf",
  skin: "#f5d0b4",
  tone: "#dda582",
  line: "#93583c",
  outline: "M-51-114C-54-102-52-94-51-88-54-77-53-64-49-51-44-37-31-24-16-23 2-23 23-34 35-51 44-64 48-82 48-98 49-134 35-160 0-160-35-160-49-138-51-114z",
  eyes: { y: -91, apart: 46, wide: 24, high: 8.4, tilt: 0, iris: "#4a2a17", lash: 0.9, wing: 0.3, fold: 2.8 },
  brows: { y: -109, long: 28, arch: 3.4, thick: 5, drop: 2, color: "#23130e" },
  nose: { wide: 1.02, long: 0.98 },
  lips: { y: -44, wide: 29, up: 3.4, low: 5, color: "#c9806c", dark: "#7f3d31" },
  smile: "laugh",
  blush: 0.25,
  behind: <path d="M-50-112C-56-160-30-178 2-178S66-140 60-92C58-76 56-60 48-50 40-46 34-60 34-72z" fill="url(#mt-black)" />,
  hair: <>{under("M-52-114C-30-124 24-124 50-112", "#b9785a")}<path d="M52-122C54-98 52-82 46-66 40-76 39-100 41-122z" fill="#2a1712" /></>,
};

export const FACES = { school, hijabi, modern, village, bride, man };
