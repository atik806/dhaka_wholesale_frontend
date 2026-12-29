"use client";

/**
 * The small story beside the footer motto (Motto.tsx). A delivery man goes from
 * door to door: he knocks, a woman opens, he tells her who the parcel is from,
 * and she takes it with a smile. The door closes, he takes the next parcel from
 * his bag and walks to the next house, where someone else lives. The movement is
 * in globals.css; this file has the drawings, all in one 400 by 270 space.
 * People are built like puppets: a Joint turns around its own point and carries
 * whatever is inside it, so a forearm follows its upper arm and a parcel follows
 * the hand. Each joint is an element, which the browser can move by itself.
 */
import { useState, type AnimationEvent, type CSSProperties, type ReactNode } from "react";

type Point = readonly [number, number];

const SCENE = { width: 400, height: 270 };

const GOLD = "#f5b73c";
const GOLD_LIGHT = "#ffe2a3";
const GOLD_DARK = "#b9770f";
const INK = "#20100b";
const HAIR = "#2a1712";

/** Scene units as a CSS length; --u is set in globals.css. */
const u = (n: number) => `calc(var(--u) * ${+n.toFixed(2)})`;

function Joint({ name, at, from = [0, 0], turns, children }: { name: string; at: Point; /** Where the parent joint is. */ from?: Point; /** Angles its keyframes use. */ turns?: Record<string, number>; children: ReactNode }) {
  const angles = Object.fromEntries(Object.entries(turns ?? {}).map(([pose, angle]) => [`--${pose}`, `${angle.toFixed(1)}deg`]));
  return (
    <span className="mj" data-j={name} style={{ left: u(at[0] - from[0]), top: u(at[1] - from[1]), ...angles } as CSSProperties}>
      {children}
    </span>
  );
}

/** A piece of drawing. `box` is x, y, width, height; `from` is the joint it hangs on. */
function Art({ box: [x, y, w, h], from = [0, 0], name, children }: { box: readonly [number, number, number, number]; from?: Point; name?: string; children: ReactNode }) {
  return (
    <svg data-j={name} viewBox={`${x} ${y} ${w} ${h}`} style={{ left: u(x - from[0]), top: u(y - from[1]), width: u(w), height: u(h) }}>
      {children}
    </svg>
  );
}

/* ---------------------------------------------------------------- Arms --- */

const UPPER = 28;
const FORE = 24;
const DEG = 180 / Math.PI;

/** An angle, moved by full turns so that it is not above `most`. */
const upTo = (angle: number, most: number) => most - ((((most - angle) % 360) + 360) % 360);

interface Pose {
  /** Where the wrist is. */
  at: Point;
  /** Where the fingers point: 0 is down, 90 is left, 180 is up, -90 is right. */
  hand: number;
  /** The side the elbow points to, if it is not the usual one: 1 left, -1 right. */
  bend?: 1 | -1;
  /** How far the whole body leans in this pose. */
  lean?: number;
}

/** Someone steps forward and leans to give or take the parcel. */
interface Step {
  by: number;
  lean: number;
}

/** A place in the scene, in the space of a person who stands at `at` but is drawn at `home`. */
function own([x, y]: Point, at: Point, home: Point, { by, lean }: Step, tall = 1): Point {
  const dx = x - at[0] - by;
  const dy = y - at[1];
  const cos = Math.cos(lean / DEG);
  const sin = Math.sin(lean / DEG);
  return [home[0] + (dx * cos + dy * sin) / tall, home[1] + (dy * cos - dx * sin) / tall];
}

type HandShape = "easy" | "fist" | "open";

/** A hand that hangs from its wrist at 0,0. `thumb` is the side of the thumb. */
function Hand({ shape, thumb, skin, shade }: { shape: HandShape; thumb: 1 | -1; skin: string; shade: string }) {
  const line = { fill: "none", stroke: shade, strokeWidth: 0.6, strokeLinecap: "round" } as const;
  return (
    <g transform={`scale(${thumb} 1)`}>
      {shape === "easy" && (
        <>
          <path d="M2.3 1.5C4.6 2.6 5.7 4.9 5.5 7.3c-.1 1.4-1.7 1.5-2.1.2C3 6.2 2.5 5.3 1.6 4.8z" fill={skin} stroke={shade} strokeWidth="0.5" />
          <path d="M-2.6-1.5C-3.5 2-3.6 5-3.1 7.6-2.7 10.6-1.7 13-.3 13.4 1.2 13.6 2.5 11.6 2.9 8.2 3.3 5 3.3 2 2.6-1.5z" fill={skin} />
          <path d="M-3.1 4.5c-.1 5.5 1.4 8.7 2.8 8.9 1.5.2 2.8-1.8 3.2-5.2M-1.2 8.6l.4 3.5M.8 8.6L.9 12" {...line} />
        </>
      )}
      {shape === "fist" && (
        <>
          <path d="M-2.7-1.5C-4.4 1-4.7 5.8-3.5 7.9-1.7 9.8 2.7 9.7 4.1 7.6 5 5.3 4.5 1 2.7-1.5z" fill={skin} />
          <path d="M-3.5 7.9C-1.7 9.8 2.7 9.7 4.1 7.6M-1.6 5.2l-.2 3.7M.4 5.3v3.9M2.3 5l.3 3.7M3.9 2.3C1.9 2.7 0 3.6-1 5" {...line} />
        </>
      )}
      {shape === "open" && (
        <>
          <g fill="none" stroke={skin} strokeLinecap="round"><path d="M2.6 1.8l3.9 3.4" strokeWidth="2.3" /><path d="M2.5 5.6l1.7 5.6M.9 6.3l.5 6.7M-.9 6.3l-.6 6.3M-2.5 5.4l-1.7 5" strokeWidth="1.9" /></g>
          <path d="M-2.6-1.5l-1 5.5C-3.5 7.6 3.5 7.6 3.6 4l-1-5.5z" fill={skin} /><path d="M-1.9 4.6c1.2-.9 2.7-.9 3.8-.1" {...line} />
        </>
      )}
    </g>
  );
}

interface ArmProps {
  name: string;
  shoulder: Point;
  from: Point;
  bend: 1 | -1;
  /** The biggest angle of the elbow; it decides which way round the forearm swings. */
  most?: number;
  poses: Record<string, Pose>;
  skin: string;
  shade: string;
  thumb: 1 | -1;
  /** A second shape of the hand, for a moment that the keyframes choose. */
  other?: HandShape;
  sleeve: ReactNode;
  /** Sleeve end, bangles or a watch, on the forearm. */
  cuff?: ReactNode;
  /** Something in the hand. It stays upright however the arm turns. */
  held?: ReactNode;
}

/** Limbs are drawn hanging down. The angles of every pose follow from where its wrist has to be. */
function Arm({ name, shoulder, from, bend, most = 180, poses, skin, shade, thumb, other, sleeve, cuff, held }: ArmProps) {
  const upper: Record<string, number> = {};
  const fore: Record<string, number> = {};
  const wrist: Record<string, number> = {};
  const level: Record<string, number> = {};
  for (const [pose, { at, hand, bend: side = bend, lean = 0 }] of Object.entries(poses)) {
    const dx = at[0] - shoulder[0];
    const dy = at[1] - shoulder[1];
    const d = Math.min(Math.hypot(dx, dy), UPPER + FORE - 0.01);
    const turn = -Math.atan2(dx, dy) + side * Math.acos((UPPER ** 2 + d ** 2 - FORE ** 2) / (2 * UPPER * d));
    const elbow = [shoulder[0] - UPPER * Math.sin(turn), shoulder[1] + UPPER * Math.cos(turn)];
    upper[pose] = upTo(turn * DEG, 200);
    fore[pose] = upTo(-Math.atan2(at[0] - elbow[0], at[1] - elbow[1]) * DEG - upper[pose], most);
    level[pose] = -upper[pose] - fore[pose] - lean;
    wrist[pose] = upTo(hand + level[pose], 180);
  }
  const palm = { thumb, skin, shade };
  return (
    <Joint name={name} at={shoulder} from={from} turns={upper}>
      <Art box={[-10, -9, 20, 44]}>{sleeve}</Art>
      <Joint name={`${name}-fore`} at={[0, UPPER]} turns={fore}>
        {held && <Joint name={`${name}-held`} at={[0, FORE]} turns={level}>{held}</Joint>}
        <Joint name={`${name}-wrist`} at={[0, FORE]} turns={wrist}>
          <Art name={other && "hand"} box={[-9, -4, 18, 20]}><Hand shape="easy" {...palm} /></Art>
          {other && <Art name="other-hand" box={[-9, -4, 18, 20]}><Hand shape={other} {...palm} /></Art>}
        </Joint>
        <Art box={[-10, -8, 20, 36]}>
          <path d="M-4.3 0a4.3 4.3 0 0 1 8.6 0C4.5 6 3.3 14 2.7 24a2.7 2.7 0 0 1-5.4 0C-3.3 14-4.5 6-4.3 0z" fill={skin} />
          {cuff}
        </Art>
      </Joint>
    </Joint>
  );
}

const longSleeve = (fill: string) => <path d="M-6.8 1C-6.8-8 6.8-8 6.8 1L5.4 28a5.4 5.4 0 0 1-10.8 0z" fill={fill} />;
const longCuff = (fill: string, trim: string) => <><path d="M-5.4 0a5.4 5.4 0 0 1 10.8 0L4.1 21.5h-8.2z" fill={fill} /><path d="M-4.2 19.5h8.4l-.1 2.6h-8.2z" fill={trim} /></>;
const shortSleeve = (fill: string, skin: string, trim: string) => (
  <>
    <path d="M-4.8 4h9.6L4.3 28a4.3 4.3 0 0 1-8.6 0z" fill={skin} />
    <path d="M-6.7 1C-6.7-8 6.7-8 6.7 1l.4 12.5H-7.1z" fill={fill} />
    <path d="M-7.1 12h14.2l.1 2.8H-7.2z" fill={trim} />
  </>
);
const bangles = (colors: string[]) => colors.map((color, i) => <path key={i} d={`M-3.4 ${21.5 - i * 2}q3.4 1.5 6.8 0`} fill="none" stroke={color} strokeWidth="1.4" strokeLinecap="round" />);

/* -------------------------------------------------------------- Parcel --- */

/** A cardboard parcel with the shop's label. Its middle is at 0,0. */
function ParcelArt() {
  return (
    <>
      <path d="M-18-10.5l5-5.5h26l5 5.5z" fill="#e9c08a" />
      <path d="M-3.5-10.5l1-5.5h5l1 5.5z" fill="#fff3dc" opacity="0.75" />
      <rect x="-18" y="-10.5" width="36" height="26" rx="1.5" fill="url(#mt-card)" />
      <path d="M-3.5-10.5h7v8l-1.75-1.5L0-2.5l-1.75-1.5-1.75 1.5z" fill="#fff3dc" opacity="0.85" />
      <rect x="-13" y="0" width="26" height="11" rx="1.5" fill="#fffdf8" />
      <path d="M-10.5 3.5h2l1 4.5h4.2l.8-3.2h-5.4" fill="none" stroke="#12344d" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M0 4h10M0 7h7" stroke="#12344d" strokeWidth="1.3" strokeLinecap="round" />
    </>
  );
}

const PARCEL_BOX = [-19, -17, 38, 34] as const;

/* --------------------------------------------------------------- Faces --- */

type Eyes = "open" | "lowered" | "joy";
type Mouth = "calm" | "soft" | "grin" | "laugh";

interface FaceProps {
  skin: string;
  shade: string;
  lips?: string;
  iris?: string;
  /** Eyeshadow. */
  lid?: string;
  /** How wide the face is; 1 is an oval. */
  cheeks?: number;
  /** How big the eyes are. */
  gaze?: number;
  man?: boolean;
}

/** Everyone looks to the left; the delivery man's head is mirrored. The neck joint is at 0,0. */
function Face({ skin, shade, cheeks = 1 }: FaceProps) {
  return (
    <>
      <path d="M-5-9h11l1 13c-3 4-10 4-13 0z" fill={skin} />
      <path d="M-5-7C-1-2 4-3 6.2-8l.4 6C3 1.5-2 1-5-2z" fill={shade} opacity="0.55" />
      <g transform={`scale(${cheeks} 1)`}>
        <ellipse cx="13.2" cy="-19.5" rx="2.5" ry="3.9" fill={skin} /><path d="M13.5-21.5c1 1 1 3 0 4" fill="none" stroke={shade} strokeWidth="0.7" strokeLinecap="round" />
        <path d="M-13.4-23C-14-13.5-11-7-4.6-3.4c1.7.9 3.9.9 5.6 0C8.5-7 13-13.5 13.3-23 13.5-33 7.5-38.5-.2-38.5S-13.2-33-13.4-23z" fill={skin} />
        <path d="M13.3-23C13-13.5 8.5-7 1-3.4c-1.7.9-3.9.9-5.6 0C4-5 9.5-12 10-23c.2-6-1-10-3-13 4 2.5 6.4 7 6.3 13z" fill={shade} opacity="0.28" />
      </g>
    </>
  );
}

function Eye({ x, wing, man, iris = "#5a3018", lid, gaze = 1 }: { x: number; wing: 1 | -1 } & Pick<FaceProps, "man" | "iris" | "lid" | "gaze">) {
  return (
    <g transform={`translate(${x} -20) scale(${gaze})`}>
      {lid && <path d="M-3.8.2C-2.6-5 2.4-5 3.9-.4 2-3 -2-3 -3.8.2z" fill={lid} opacity="0.75" />}
      <path d="M-3.3.6C-2.2-2.7 2-2.8 3.4-.1 2.3 2.3-1.9 2.7-3.3.6z" fill="#fff" />
      <circle cx="-0.5" cy="-0.2" r="2.15" fill={iris} /><circle cx="-0.5" cy="-0.2" r="1.25" fill="#160a06" />
      <circle cx="0.3" cy="-1" r="0.75" fill="#fff" /><circle cx="-1.3" cy="0.8" r="0.35" fill="#fff" opacity="0.8" />
      <path d={wing > 0 ? "M-3.5.7C-2.3-3.2 2.1-3.3 3.9-.4" : "M-3.8.2C-2.5-3.3 1.9-3.3 3.5.2"} fill="none" stroke={INK} strokeWidth={man ? 1 : 1.35} strokeLinecap="round" />
      {!man && <path d={wing > 0 ? "M3.7-.6l1.9-1.5M2.7-1.7l1.3-1.6" : "M-3.6 0l-1.7-1.4M-2.7-1.2l-1.2-1.5"} stroke={INK} strokeWidth="0.85" strokeLinecap="round" />}
    </g>
  );
}

/** Brows, eyes, nose and mouth. Everyone has two: at the door, and with the parcel. */
function Features({ skin, shade, lips = "#c2374f", man, eyes, mouth, glow, ...eye }: FaceProps & { eyes: Eyes; mouth: Mouth; glow: number }) {
  const line = man ? "#8c4032" : lips;
  return (
    <>
      <g fill="#f0647c" opacity={glow}><ellipse cx="-9.5" cy="-14" rx="2.7" ry="1.9" /><ellipse cx="6.3" cy="-14" rx="3.2" ry="2" /></g>
      <path d={man ? "M-11-25.8c1.5-1.5 4-1.9 6-1.1M1-27c2.2-1.3 5.3-1.2 7.4.6" : "M-10.9-26c1.5-1.7 3.7-2.2 5.7-1.5M1.2-27.6c2.3-1.2 5.2-.9 7.3.9"} fill="none" stroke={HAIR} strokeWidth={man ? 1.9 : 1.15} strokeLinecap="round" />
      {eyes === "open" && <><Eye x={-7.7} wing={-1} man={man} {...eye} /><Eye x={4} wing={1} man={man} {...eye} /></>}
      {eyes === "lowered" && (
        <g strokeLinecap="round">
          <path d="M-11.2-20.4c.6-3 6-3 7-.1-1.4 2.6-5.8 2.5-7 .1zM.6-20.5c.8-3 6-3 6.9 0-1.3 2.6-5.6 2.6-6.9 0z" fill={eye.lid ?? skin} />
          <path d="M-11.2-20.4c1.2 2.4 5.6 2.5 7-.1M.6-20.5c1.3 2.6 5.6 2.6 6.9 0" fill="none" stroke={INK} strokeWidth="1.35" /><path d="M-10.9-19.7l-1.4 1M-9.2-18.7l-.7 1.3M7.2-19.9l1.5 1M5.6-18.8l.8 1.3" stroke={INK} strokeWidth="0.85" />
        </g>
      )}
      {eyes === "joy" && (
        <g fill="none" stroke={INK} strokeWidth="1.35" strokeLinecap="round">
          <path d="M-11-19.2c.9-2.5 5-2.8 6.3-.3M.6-19.5c1.2-2.7 5.6-2.7 6.9.2" />
          {!man && <path d="M-10.9-19.4l-1.5-.9M7.4-19.5l1.7-1M-9.9-20.7l-1-1.2M6.3-20.9l1.2-1.3" strokeWidth="0.85" />}
        </g>
      )}
      <path d="M-3.7-18c-.5 2.5-1.9 4-1.5 5 .4.8 1.5.8 2.5.6" fill="none" stroke={shade} strokeWidth="0.95" strokeLinecap="round" strokeLinejoin="round" />
      {mouth === "calm" && man && <path d="M-6-9.4c2 2.3 6 2.4 8.5-.3" fill="none" stroke={line} strokeWidth="1.3" strokeLinecap="round" />}
      {mouth === "calm" && !man && <><path d="M-6.4-10.6c1.6.7 2.9-.1 4.1.2 1.3-.4 2.9.3 5-.4-1.7 2.2-7.3 2.5-9.1.2z" fill={line} /><path d="M-5.3-9.6c1.7 2.6 5.5 2.5 7-.2-2.1 1-4.9 1.1-7 .2z" fill={line} opacity="0.75" /><path d="M-7.2-11l.9.6M3.5-11.1l-.9.7" stroke={shade} strokeWidth="0.7" strokeLinecap="round" /></>}
      {mouth === "soft" && <><path d="M-7-10.7c2.3 3.2 7.6 3.2 10-.2" fill="none" stroke={line} strokeWidth="1.5" strokeLinecap="round" /><path d="M-4.6-8c1.5 1.9 4 1.9 5.3-.1-1.7.7-3.6.7-5.3.1z" fill={line} /><path d="M-7.9-11.2l1 .8M3.9-11.5l-1 .9" stroke={shade} strokeWidth="0.8" strokeLinecap="round" /></>}
      {mouth === "grin" && <><path d="M-7-10.7c3 .8 7.2.7 10.2-.2-1 5.4-9 5.6-10.2.2z" fill="#fff" stroke={line} strokeWidth="1.2" strokeLinejoin="round" /><path d="M-8-11.3l1 .7M4.1-11.5l-1 .8" stroke={shade} strokeWidth="0.8" strokeLinecap="round" /></>}
      {mouth === "laugh" && (
        <>
          <path d="M-7.2-10.6c3 .9 7.7.8 10.7-.2-.6 6.4-9.3 6.8-10.7.2z" fill="#7d1a2c" stroke={line} strokeWidth="1" strokeLinejoin="round" />
          <path d="M-6.5-10.3c2.8.8 6.6.7 9.3-.2-.4 2.3-8.6 2.7-9.3.2z" fill="#fff" />
          <path d="M-4.7-6.8c1.5-1.2 4.2-1.3 5.7-.2-1.4 1.6-4.2 1.7-5.7.2z" fill="#e8697c" />
        </>
      )}
    </>
  );
}

/* ----------------------------------------------------- The five women --- */

/** Where her feet are drawn, and where she stands in the doorway. */
const G: Point = [280, 240];
const G_AT: Point = [268, 240];
const NECK: Point = [280, 107];

interface Look extends FaceProps {
  /** Her size next to the others. */
  tall: number;
  /** Her smile when she takes the parcel. */
  smile: [Eyes, Mouth];
  /** Where her free hand goes to say thank you: twice, so that it can wave. */
  thanks: [Pose, Pose];
  /** An open hand, for waving. */
  wave?: boolean;
  /** The arm is in front of her face. */
  over?: boolean;
  /** How far she hops. */
  hop?: number;
  /** Hair or cloth behind everything. */
  back?: ReactNode;
  body: ReactNode;
  /** On the head: behind the face, and over it. */
  hairBack?: ReactNode;
  hair: ReactNode;
  sleeve: ReactNode;
  cuff?: ReactNode;
}

const BRIDE: Look = {
  skin: "#f9dcc8",
  shade: "#dba58a",
  lips: "#c1142f",
  lid: "#d99a3c",
  tall: 1,
  smile: ["lowered", "soft"],
  thanks: [{ at: [265, 137], hand: -118, bend: 1 }, { at: [266, 136], hand: -122, bend: 1 }],
  back: (
    <>
      <path d="M265 82c-9 14-11 32-15 56-2 12-5 24-4 34 6 4 13 3 18-2l8-72zM296 82c9 12 11 30 16 58 4 20 7 44 7 68-7 3-16 2-22-3l-9-107z" fill="url(#mt-red)" />
      <path d="M263.5 88c-7 14-9.5 30-13.5 50-2 12-5 24-4 34M299 88c7 13 9 28 13 52 4 20 7 44 7 68" fill="none" stroke={GOLD} strokeWidth="2.6" strokeLinecap="round" />
    </>
  ),
  body: (
    <>
      <path d="M272 233c-5 0-10 2-11 6h13zM288 233c5 0 9 2 10 6h-12z" fill={GOLD} />
      <path d="M264 151c-3 28-9 57-14 84 19 5 43 5 61 0-4-28-9-57-14-84z" fill="url(#mt-red)" />
      <path d="M271 156c-3 26-7 52-10 79M277 156c-1 27-3 53-4 80M283 156c1 27 2 54 3 80" fill="none" stroke="#7d0b20" strokeOpacity="0.55" strokeWidth="1.3" />
      <path d="M251.5 226c19 5 40 5 58 0l1.5 9c-18 5-42 5-61 0z" fill={GOLD} /><path d="M252 231c19 4.5 40 4.5 58 0" fill="none" stroke="#a5122e" strokeWidth="1.4" strokeDasharray="2.2 2.2" />
      <path d="M260 121c4-6 11-8 20-8s16 2 20 8c2 11-1 21-2 32-10 4-25 4-35 0-1-11-5-21-3-32z" fill="#9c0f29" />
      <path d="M262 157c6-16 17-32 27-43 6 0 10 3 12 8 1 15 0 30-1 44-13 5-29 2-38-9z" fill="url(#mt-red)" />
      <path d="M262 157c6-16 17-32 27-43" fill="none" stroke={GOLD} strokeWidth="3.2" /><path d="M262 157c6-16 17-32 27-43" fill="none" stroke="#a5122e" strokeWidth="0.9" strokeDasharray="1.2 2" />
      <path d="M262 158c9 10 25 13 38 8" fill="none" stroke={GOLD} strokeWidth="2.4" />
      <g fill={GOLD}>{[[285, 128], [292, 136], [283, 142], [276, 150], [291, 150], [294, 124], [262, 186], [294, 182], [256, 212], [299, 210], [266, 206], [291, 200], [295, 164], [268, 170]].map(([x, y]) => <path key={`${x}-${y}`} d={`M${x} ${y - 2}l1.3 2-1.3 2-1.3-2z`} />)}</g>
      <path d="M273 112c2 6 12 6 15 0" fill="none" stroke={GOLD} strokeWidth="3.2" /><path d="M273.5 114.5c2 5 11 5 14 0" fill="none" stroke="#fff3dc" strokeWidth="0.9" strokeDasharray="0.1 1.8" strokeLinecap="round" />
      <path d="M270 114c1 18 18 20 21 1" fill="none" stroke={GOLD} strokeWidth="1.7" /><circle cx="280.5" cy="129" r="3.2" fill={GOLD} /><circle cx="280.5" cy="129" r="1.5" fill="#1f9d6b" />
    </>
  ),
  hairBack: <path d="M-17-12c-3-18 1-32 17-32s21 14 18 32c0 6 1 10 3 14l-9 5h-22l-10-5c2-4 3-9 3-14z" fill="#a90f2b" />,
  hair: (
    <>
      <path d="M-13.3-21c-1.2-11 4-18.5 13-18.5S14.5-32 13.3-20.5c-1-6-4.5-11.5-10.5-15C-3-34.5-10.5-30-13.3-21z" fill={HAIR} />
      <path d="M-15.5-12c-3-17 2-30 15.5-30s18.5 13 15.5 30" fill="none" stroke="#c4152f" strokeWidth="5" strokeLinecap="round" /><path d="M-14-13c-2.5-15 2-27 14-27s16.5 12 14 27" fill="none" stroke={GOLD} strokeWidth="2.2" strokeLinecap="round" /><path d="M-14-13c-2.5-15 2-27 14-27s16.5 12 14 27" fill="none" stroke="#fff3dc" strokeWidth="0.8" strokeDasharray="0.1 2.1" strokeLinecap="round" />
      <path d="M-1.5-38v7.5" stroke={GOLD} strokeWidth="1.2" /><path d="M-1.5-39c-4 1-7 4-9 8M-1.5-39c4 1 8 4 10.5 8" fill="none" stroke={GOLD} strokeWidth="0.9" strokeDasharray="0.1 1.5" strokeLinecap="round" /><circle cx="-1.5" cy="-29.5" r="2.3" fill={GOLD} /><circle cx="-1.5" cy="-29.5" r="1.1" fill="#e5203c" />
      <circle cx="-2" cy="-24.8" r="1.1" fill="#d3122f" />
      <circle cx="-5.2" cy="-12.3" r="1.7" fill="none" stroke={GOLD} strokeWidth="0.7" /><path d="M-3.7-13c5 2 12 1 16.5-4" fill="none" stroke={GOLD} strokeWidth="0.5" />
      <path d="M13-15v3" stroke={GOLD} strokeWidth="1" /><path d="M10-7.5a3.2 5 0 0 1 6.4 0z" fill={GOLD} /><g fill="#fff3dc"><circle cx="11.5" cy="-6.5" r="0.7" /><circle cx="13.2" cy="-6.2" r="0.7" /><circle cx="15" cy="-6.5" r="0.7" /></g>
    </>
  ),
  sleeve: shortSleeve("#9c0f29", "#f9dcc8", GOLD),
  cuff: bangles(["#fff", GOLD, "#d3122f", GOLD, "#d3122f", GOLD, "#fff"]),
};

const MODERN: Look = {
  skin: "#fbe3d3",
  shade: "#dfae95",
  lips: "#c94a55",
  iris: "#7a4a22",
  tall: 1.02,
  smile: ["joy", "laugh"],
  thanks: [{ at: [243, 108], hand: 196, bend: -1 }, { at: [251, 107], hand: 164, bend: -1 }],
  wave: true,
  back: <path d="M264 80c-6 16-3 30-7 46 5 6 12 8 18 6h18c5 1 9-1 12-5-6-16 0-32-8-48z" fill="url(#mt-brown)" />,
  body: (
    <>
      <path d="M262 233h13v7h-18c0-4 2-6 5-7zM287 233h13c3 1 5 3 5 7h-18z" fill="#fff" /><path d="M257 238.5h18v2h-18zM287 238.5h18v2h-18z" fill="#d9dfe6" />
      <path d="M264 155c-1 28-4 54-6 79h19l5-56 4 56h19c-1-26-4-52-7-79z" fill="url(#mt-denim)" /><path d="M266 160c-1 24-3 48-4 70M296 160c2 24 4 48 5 70M274 159c-1 4-4 6-8 6M289 159c1 4 3 6 7 6" fill="none" stroke="#4f7fb0" strokeWidth="0.9" strokeOpacity="0.8" />
      <path d="M263 152h35v5h-35z" fill="#7a4a2b" /><rect x="277" y="151.5" width="6.5" height="6" rx="1" fill="none" stroke={GOLD} strokeWidth="1.3" />
      <path d="M266 116c5-3 23-3 29 0l2 37h-33z" fill="#fff" /><path d="M273 113c2 6 12 6 15 0l3 2c-2 9-19 9-21 0z" fill="#fbe3d3" />
      <path d="M260 121c3-5 7-7 13-8l4 17-5 38h-15c1-16 5-32 3-47zM300 121c-3-5-7-7-12-8l-2 17 4 38h15c-1-16-7-32-5-47z" fill="url(#mt-lilac)" />
      <path d="M273 113l-6 11 6 4 4 2zM288 113l5 11-5 4-2 2z" fill="#a68fd8" /><circle cx="272" cy="149" r="1" fill="#fff" /><circle cx="290" cy="149" r="1" fill="#fff" />
      <path d="M275 116c2 7 9 7 11 0" fill="none" stroke={GOLD} strokeWidth="0.8" /><circle cx="280.5" cy="122" r="1.3" fill={GOLD} />
    </>
  ),
  hairBack: <path d="M-15-8c-5-17 0-35 15.5-35C17-43 22-26 17-9c-1 6 2 12 4 19-6 5-13 5-17 1h-9c-5 4-11 3-15-1 3-7 5-12 5-18z" fill="url(#mt-brown)" />,
  hair: (
    <>
      <path d="M-13.8-15c-3-14 1-26 13.8-26s17.5 11 14.2 26c-1.5-8-5-14-9.7-18-4 5-11 8-15 9-1.7 2.5-2.7 5.5-3.3 9z" fill="url(#mt-brown)" />
      <path d="M4.5-33c5 5 9 12 9.5 21 .5 7 3 13 2.5 20M-13.5-19c-1 9 0 16-3 24" fill="none" stroke="#a8683f" strokeWidth="1.3" strokeLinecap="round" opacity="0.8" />
      <path d="M-6-39.5C1-42 9-38 12-30" fill="none" stroke="#c98a5c" strokeWidth="1.2" strokeLinecap="round" opacity="0.7" />
      <circle cx="13.3" cy="-11.5" r="3.2" fill="none" stroke={GOLD} strokeWidth="1.2" />
      <g fill="#fff" fillOpacity="0.16" stroke="#4a2c20" strokeWidth="1"><circle cx="-7.7" cy="-20" r="5.2" /><circle cx="4.1" cy="-20" r="5.5" /><path d="M-2.5-20.5q.6-.8 1.2 0M9.6-20.5l3.6-.7" fill="none" /></g>
    </>
  ),
  sleeve: longSleeve("url(#mt-lilac)"),
  cuff: <>{longCuff("#b8a2e6", "#a68fd8")}<path d="M-3 23.2q3 1.4 6 0" fill="none" stroke={GOLD} strokeWidth="1.4" /></>,
};

const VILLAGE: Look = {
  skin: "#f7d6bd",
  shade: "#d59f7e",
  lips: "#b93a40",
  iris: "#3d2010",
  tall: 0.96,
  smile: ["open", "grin"],
  thanks: [{ at: [259, 108], hand: 205, bend: -1 }, { at: [260, 107], hand: 208, bend: -1 }],
  over: true,
  body: (
    <>
      <path d="M271 232c-5 1-10 3-11 7h14zM288 232c5 1 10 3 11 7h-13z" fill="#f7d6bd" /><path d="M268 233.5h7M287 233.5h7" stroke="#eef3f6" strokeWidth="1.6" />
      <path d="M264 151c-3 27-7 53-12 79 18 5 40 5 57 0-4-26-8-53-12-79z" fill="url(#mt-green)" />
      <path d="M271 156c-3 25-6 49-8 73M277 156c-1 26-2 50-3 75M284 156c1 26 2 50 3 75" fill="none" stroke="#0f5a3b" strokeOpacity="0.5" strokeWidth="1.3" />
      <path d="M253.5 221c18 5 37 5 54 0l1.5 9c-17 5-39 5-57 0z" fill="#d3323e" /><path d="M254 224.5c18 4.5 36 4.5 53 0" fill="none" stroke={GOLD_LIGHT} strokeWidth="1" strokeDasharray="1.5 2" />
      <path d="M260 121c4-6 11-8 20-8s16 2 20 8c2 11-1 21-2 32-10 4-25 4-35 0-1-11-5-21-3-32z" fill="#c22b38" />
      <path d="M262 157c6-16 17-32 27-43 6 0 10 3 12 8 1 15 0 30-1 44-13 5-29 2-38-9z" fill="url(#mt-green)" />
      <path d="M262 157c6-16 17-32 27-43" fill="none" stroke="#d3323e" strokeWidth="3.6" /><path d="M262 157c6-16 17-32 27-43" fill="none" stroke={GOLD_LIGHT} strokeWidth="0.9" strokeDasharray="1.2 2" /><path d="M262 158c9 10 25 13 38 8" fill="none" stroke="#d3323e" strokeWidth="2.6" />
      <g fill={GOLD_LIGHT} opacity="0.9">{[[286, 130], [293, 140], [284, 146], [274, 152], [262, 188], [294, 184], [258, 208], [299, 206], [268, 206], [290, 204]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.1" />)}</g>
      <path d="M273 113c2 6 12 6 15 0" fill="none" stroke="#eef3f6" strokeWidth="1.7" strokeDasharray="0.1 2.2" strokeLinecap="round" />
    </>
  ),
  hairBack: <path d="M-14-14c-3-16 1-28 14.5-28S18-30 15-13c4 0 7 4 5 8-3 5-11 5-14 1h-14z" fill="url(#mt-black)" />,
  hair: (
    <>
      <path d="M-13.3-20c-1.6-13 4-20.5 13-20.5S15-32 13.4-19c-1-7-5-13-13-17C-6-33-12-28-13.3-20z" fill="url(#mt-black)" /><path d="M.4-40v4.5" stroke="#f7d6bd" strokeWidth="0.7" />
      <path d="M-9-34c3-3 6-4 8-4M4-37.5c4 1.5 7 5 8.5 9" fill="none" stroke="#6b4a3e" strokeWidth="0.9" strokeLinecap="round" />
      {/* A plait over the shoulder */}
      <g fill="url(#mt-black)" stroke="#5a3b30" strokeWidth="0.6">{[[15.5, -3], [17, 5], [18, 13], [18.3, 21], [18, 29], [17.3, 36.5]].map(([x, y], i) => <path key={y} d={`M${x - 4 + i * 0.4} ${y - 4}c-1 4 1 8 4 9 3-1 5-5 4-9-3-2-6-2-8 0z`} />)}</g>
      <path d="M17 40.5l-6-3v6.5zM17 40.5l6-3v6.5z" fill="#e23b47" /><circle cx="17" cy="40.8" r="1.5" fill="#ff7b80" /><path d="M15.5 43h3.5l.5 7c-1.5 1.5-3.5 1.5-4.5 0z" fill={HAIR} />
      <g fill="#ffb347">{[0, 60, 120, 180, 240, 300].map((a) => <ellipse key={a} cx="13" cy="-30.5" rx="1.9" ry="3" transform={`rotate(${a} 13 -27.5)`} />)}</g><circle cx="13" cy="-27.5" r="2" fill="#e2682a" />
      <circle cx="-2" cy="-25" r="1.3" fill="#d3122f" /><circle cx="-5.2" cy="-13" r="0.7" fill={GOLD} />
      <path d="M13.2-15.5v2" stroke={GOLD} strokeWidth="0.9" /><path d="M11-10.5a2.3 3.5 0 0 1 4.6 0z" fill={GOLD} />
    </>
  ),
  sleeve: shortSleeve("#c22b38", "#f7d6bd", GOLD_LIGHT),
  cuff: bangles(["#1f9d6b", "#e23b47", "#1f9d6b", "#e23b47", "#1f9d6b"]),
};

const SCHOOL: Look = {
  skin: "#fadfcc",
  shade: "#dda88c",
  lips: "#cf5a66",
  cheeks: 1.06,
  gaze: 1.14,
  tall: 0.86,
  smile: ["open", "laugh"],
  thanks: [{ at: [241, 97], hand: 194, bend: -1 }, { at: [249, 95], hand: 164, bend: -1 }],
  wave: true,
  hop: -7,
  back: <><path d="M259 124c-6 1-9 6-9 12v22c0 4 3 7 7 7h46c4 0 7-3 7-7v-22c0-6-3-11-9-12z" fill="#ef6b52" /><path d="M252 146h56v13a5 5 0 0 1-5 5h-46a5 5 0 0 1-5-5z" fill="#d2533c" /></>,
  body: (
    <>
      <path d="M262 233h13v6h-18c0-4 2-5 5-6zM287 233h13c3 1 5 2 5 6h-18z" fill="#2c2326" /><path d="M262 233h12M288 233h12" stroke="#6b5a5e" strokeWidth="1.2" />
      <path d="M264 196h12l-1 38h-12zM285 196h12l2 38h-12z" fill="#fff" /><path d="M271 200v32M291 200l1 32" stroke="#ccd8e4" strokeWidth="1" />
      <path d="M264 150c-3 18-8 36-13 53 19 5 41 5 59 0-5-17-10-35-13-53z" fill="url(#mt-blue)" /><path d="M268 156c-3 17-7 33-9 48M276 156c-1 17-3 34-4 50M285 156c1 17 3 34 4 50M293 156c3 17 6 33 9 48" fill="none" stroke="#1f5ea8" strokeOpacity="0.6" strokeWidth="1.2" />
      <path d="M260 121c4-6 11-8 20-8s16 2 20 8c2 11-1 21-2 32-10 4-25 4-35 0-1-11-5-21-3-32z" fill="url(#mt-blue)" />
      <path d="M264 118l32 31M296 118l-32 31" stroke="#fff" strokeWidth="6" /><path d="M262.5 150c11 3 24 3 35 0" fill="none" stroke="#fff" strokeWidth="5" /><rect x="277" y="148.5" width="7" height="6.5" rx="1.2" fill={GOLD} />
      <path d="M271 113l9.5 8 9-8 5 4-9 8-5-4-6 4-8-8z" fill="#fff" stroke="#ccd8e4" strokeWidth="0.7" strokeLinejoin="round" />
      <rect x="289" y="130" width="8" height="5" rx="1" fill="#fff" /><path d="M291 132.5h4" stroke="#1f5ea8" strokeWidth="0.8" />
    </>
  ),
  hairBack: (
    <>
      <path d="M-14-14c-3-16 1-28 14.5-28S18-30 15-13z" fill="url(#mt-black)" />
      {[-1, 1].map((side) => (
        <g key={side} transform={`translate(${side < 0 ? -14.5 : 15.5} -8)`}>
          <g fill="url(#mt-black)" stroke="#5a3b30" strokeWidth="0.6">{[0, 7, 14, 21].map((y) => <path key={y} d={`M${-3.7 + side * y * 0.08} ${y - 4}c-1 3.5 1 7 3.7 8 2.7-1 4.7-4.5 3.7-8-2.7-2-5-2-7.4 0z`} />)}</g>
          <path d={`M${side * 2} 27l-6.5-4v8zM${side * 2} 27l6.5-4v8z`} fill="#fff" /><circle cx={side * 2} cy="27" r="1.7" fill="#e23b47" />
        </g>
      ))}
    </>
  ),
  hair: (
    <>
      <path d="M-13.5-18c-2-14 4-22.5 13.5-22.5S15.5-32 13.5-17.5c-1-4-2.5-7-3.5-10-2 1.5-4.5 1.5-6.5 0-2 2-5 2.3-7.5.8-2 1.7-4.5 1.7-6 .7-1.5 2-2.8 5-3.5 8z" fill="url(#mt-black)" />
      <path d="M-12.5-31c5-8 20-8 25 .5" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" /><path d="M-7-36.5l1 5M0-38v5.5" stroke="#6b4a3e" strokeWidth="0.8" strokeLinecap="round" opacity="0.7" />
      <circle cx="13.3" cy="-14.5" r="1.1" fill={GOLD} />
    </>
  ),
  sleeve: shortSleeve("url(#mt-blue)", "#fadfcc", "#fff"),
  cuff: <><path d="M-3.2 20.5q3.2 1.5 6.4 0" fill="none" stroke="#2c2326" strokeWidth="1.8" /><circle cx="0" cy="21.2" r="1.8" fill="#fff" stroke="#2c2326" strokeWidth="0.7" /></>,
};

const HIJABI: Look = {
  skin: "#fce6d8",
  shade: "#e0b09a",
  lips: "#c25a62",
  iris: "#6b4526",
  lid: "#dba08f",
  tall: 0.99,
  smile: ["joy", "soft"],
  thanks: [{ at: [267, 141], hand: -104, bend: 1 }, { at: [268, 140], hand: -110, bend: 1 }],
  body: (
    <>
      <path d="M268 233c-5 1-9 3-10 6h16zM288 233c5 1 10 3 11 6h-15z" fill="#5b3a2a" />
      {/* A loose abaya down to her shoes */}
      <path d="M259 124c4-8 11-11 21-11s17 3 21 11c4 34 9 72 13 110-20 6-47 6-68 0 5-38 9-76 13-110z" fill="url(#mt-teal)" />
      <path d="M266 160c-3 25-7 49-10 73M296 158c3 25 7 50 10 75M289 170c1 22 2 44 3 65" fill="none" stroke="#0c3f49" strokeOpacity="0.55" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M276 122c-2 38-4 76-6 114M283 122c0 38 0 76 1 115" fill="none" stroke={GOLD} strokeWidth="1.4" /><path d="M279.5 126c-1 36-2 72-2.5 108" fill="none" stroke={GOLD_LIGHT} strokeWidth="2.2" strokeDasharray="0.1 6" strokeLinecap="round" />
      <path d="M247 228c21 6 46 6 66 0l1 6c-20 6-47 6-68 0z" fill={GOLD} opacity="0.9" /><path d="M248 231c20 5.5 45 5.5 65 0" fill="none" stroke="#155b66" strokeWidth="1.2" strokeDasharray="2 2.2" />
    </>
  ),
  hairBack: null,
  hair: (
    <>
      {/* Hijab: around the face, under the chin, and draped over the shoulders */}
      <path fillRule="evenodd" d="M0-43.5C-13-43.5-18-33-17-20c.5 8-1 14-5 21-3 6-3 11 1 15 8 9 30 15 42 5 5-5 4-12 1-18-4-7-4-14-4-23 0-13-5-23.5-18-23.5zM-.5-34.5c7 0 11 5 11 13.5 0 8.5-4 15-9 18-2 1.2-4 1.2-6 0-4.5-3-7.5-9.5-7.5-18 0-8.5 4.5-13.5 11.5-13.5z" fill="url(#mt-rose)" />
      <path d="M-11.7-24c.8-7 5-11 11.2-11s10 4 10.8 11c-2-4.5-5.5-7.3-10.8-7.3s-9.2 2.8-11.2 7.3z" fill="#c97f78" />
      <path d="M-13-4c5 8 18 9 25 1M-19 6c9 9 26 12 38 4M-20 13c10 9 29 12 40 5M13-33c4 8 3 18 3 27M-14.5-30c-1.5 7-1 14-1.5 20" fill="none" stroke="#c97f78" strokeWidth="1.1" strokeLinecap="round" strokeOpacity="0.85" />
      <path d="M-8-41c6-2.5 14-1 18 5" fill="none" stroke="#fff" strokeOpacity="0.45" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="13.5" cy="-7" r="1.9" fill="#fffaf0" stroke={GOLD} strokeWidth="0.7" />
    </>
  ),
  sleeve: longSleeve("url(#mt-teal)"),
  cuff: longCuff("#1b6f7b", GOLD),
};

/** In the order he visits them. */
const WOMEN = [BRIDE, HIJABI, VILLAGE, MODERN, SCHOOL];

/** The middle of the parcel while both of them have it. */
const GIFT: Point = [217, 144];
/** From the middle of a parcel to the wrist of the hand under it. */
const UNDER = 17;
const BELOW = 16;
const HER_STEP: Step = { by: -6, lean: -4.5 };

function Woman({ visit }: { visit: number }) {
  const { tall, smile, thanks, wave, over, hop = 0, back, body, hairBack, hair, sleeve, cuff, ...face } = WOMEN[visit % WOMEN.length];
  const arm = { skin: face.skin, shade: face.shade, sleeve, cuff, from: G };
  const lean = HER_STEP.lean;
  /* She takes the parcel from below with both hands, and one of them says thank you. */
  const left = {
    rest: { at: [270, 158], hand: -62 },
    reach: { at: own([GIFT[0] + 11, GIFT[1] + 20], G_AT, G, HER_STEP, tall), hand: 84, bend: -1, lean },
    hold: { at: [258, 174], hand: -66 },
    thanks: thanks[0],
    again: thanks[1],
  } satisfies Record<string, Pose>;
  const holds: Pose = { at: [292, 174], hand: 74 };
  const right = {
    rest: { at: [290, 158], hand: 62 },
    reach: { at: own([GIFT[0] + UNDER, GIFT[1] + BELOW], G_AT, G, HER_STEP, tall), hand: 84, lean },
    hold: holds,
    thanks: holds,
    again: holds,
  } satisfies Record<string, Pose>;
  const leftArm = <Arm {...arm} name="her-left" shoulder={[264, 125]} bend={1} most={90} thumb={-1} other={wave ? "open" : undefined} poses={left} />;
  return (
    <span className="motto-person" style={{ "--tall": tall, "--hop": hop, "--by": HER_STEP.by, "--lean": `${lean}deg` } as CSSProperties}>
      <Joint name="woman" at={G_AT}>
        <Art from={G} box={[236, 74, 90, 170]}>{back}{body}</Art>
        {!over && leftArm}
        <Arm
          {...arm}
          name="her-right"
          shoulder={[296, 125]}
          bend={-1}
          thumb={-1}
          poses={right}
          held={<Art box={[-46, -44, 56, 52]}><g transform={`scale(${1 / tall}) translate(${-UNDER} ${-BELOW})`}><ParcelArt /></g></Art>}
        />
        <Joint name="her-head" at={NECK} from={G}>
          <Art box={[-26, -48, 54, 102]}>{hairBack}<Face {...face} />{hair}</Art>
          <Art name="calm" box={[-15, -32, 28, 28]}><Features {...face} eyes="open" mouth="calm" glow={0.3} /></Art>
          <Art name="happy" box={[-15, -32, 28, 28]}><Features {...face} eyes={smile[0]} mouth={smile[1]} glow={0.5} /></Art>
        </Joint>
        {over && leftArm}
      </Joint>
    </span>
  );
}

/* ---------------------------------------------------- The delivery man --- */

const B: Point = [160, 246];
const B_AT: Point = [166, 246];
const HIS_SKIN = { skin: "#f6d3b8", shade: "#cf9a78", man: true } as const;
const HIS_STEP: Step = { by: 5, lean: 4 };
const HIS_NEAR = {
  hold: { at: [157, 165], hand: -80 },
  offer: { at: own([GIFT[0] - UNDER, GIFT[1] + BELOW], B_AT, B, HIS_STEP), hand: -84, lean: HIS_STEP.lean },
  rest: { at: [143, 171], hand: 4 },
  pick: { at: [119, 111], hand: -96, bend: -1 },
} satisfies Record<string, Pose>;
const HIS_FAR = {
  rest: { at: [181, 171], hand: -4 },
  ready: { at: [205, 115], hand: -112 },
  knock: { at: [214, 111], hand: -92 },
  under: { at: own([GIFT[0] - 11, GIFT[1] + 20], B_AT, B, HIS_STEP), hand: -84, lean: HIS_STEP.lean },
  lift: { at: [182, 127], hand: 172 },
  salute: { at: [194, 95], hand: 142 },
  front: { at: [199, 163], hand: -36 },
  back: { at: [166, 170], hand: 14 },
} satisfies Record<string, Pose>;

/** The four moments of a step: swinging through, landing, standing on it, pushing off. */
const THIGH = [-9, -23, -2, 19];
const SHIN = [46, 4, 4, 12];

/** One leg. The other one is half a step behind it. */
function Leg({ hip, color, half }: { hip: number; color: string; half?: boolean }) {
  const steps = (angles: number[]) => Object.fromEntries(angles.map((_, i) => [`p${i + 1}`, angles[(i + (half ? 2 : 0)) % 4]]));
  return (
    <Joint name="thigh" at={[hip, 176]} from={B} turns={steps(THIGH)}>
      <Art box={[-10, -8, 20, 50]}><path d="M-9.5-6h19L8 33a8 8 0 0 1-16 0z" fill={color} /></Art>
      <Joint name="shin" at={[0, 33]} turns={steps(SHIN)}>
        <Art box={[-12, -9, 34, 48]}>
          <path d="M-7 26H7.5c6.5 1 10.5 4 11.5 9H-8c-1-3 0-6 1-9z" fill="#fff" /><path d="M-8.3 34h27.5v3H-8.3z" fill={GOLD} /><path d="M6 27.5l3 3M9.5 28.5l3 3" stroke="#c9d3dc" strokeWidth="1" strokeLinecap="round" />
          <path d="M-8 0a8 8 0 0 1 16 0L7.5 28h-15z" fill={color} />
        </Art>
      </Joint>
    </Joint>
  );
}

function DeliveryMan() {
  const arm = { skin: HIS_SKIN.skin, shade: HIS_SKIN.shade, sleeve: shortSleeve("url(#mt-amber)", HIS_SKIN.skin, "#12344d"), from: B, thumb: 1 } as const;
  return (
    <span className="motto-person" style={{ "--by": HIS_STEP.by, "--lean": `${HIS_STEP.lean}deg` } as CSSProperties}>
      <Joint name="man" at={B_AT}>
        <Arm {...arm} name="his-far" shoulder={[176, 122]} bend={1} other="fist" poses={HIS_FAR} />
        <Leg hip={172} color="#cdb68d" half />
        <Leg hip={153.5} color="#ead8b4" />
        {/* The delivery bag on his back; its lid opens for the next parcel */}
        <Joint name="lid" at={[106, 107]} from={B}><Art box={[-1, -9, 44, 12]}><rect x="0" y="-6" width="42" height="8" rx="2.5" fill="#1d4a6b" stroke={GOLD} strokeWidth="1.3" /></Art></Joint>
        <Art from={B} box={[104, 100, 92, 90]}>
          <rect x="106" y="108" width="42" height="50" rx="4" fill="#12344d" stroke={GOLD} strokeWidth="1.4" /><path d="M106 116h42" stroke={GOLD} strokeWidth="1.2" />
          <path d="M114 126h3l2.5 11h12l2.5-8h-15.5" fill="none" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" /><circle cx="121.5" cy="141" r="1.5" fill="#fff" /><circle cx="130" cy="141" r="1.5" fill="#fff" />
          {/* Polo shirt and belt */}
          <path d="M141 122c4-9 12-12 22-12 9 0 16 3 19 11 3 15 1 34 0 53-12 5-28 5-39 0-1-18-4-36-2-52z" fill="url(#mt-amber)" />
          <path d="M146 134c1 13 0 26 1 38M176 130c1 8 1 16-1 24" fill="none" stroke="#b96f00" strokeWidth="1.2" strokeOpacity="0.6" strokeLinecap="round" />
          <path d="M143 170c12 4 27 4 39 0v5c-12 4-27 4-39 0z" fill="#4a3527" /><path d="M150 112c-5 6-7 16-6 28 0 7 1 12 3 17" fill="none" stroke="#12344d" strokeWidth="4.5" strokeLinecap="round" /><rect x="163" y="171.5" width="7" height="5.5" rx="1" fill={GOLD_LIGHT} />
          <path d="M155 110c3 5 7 8 11 9 4-2 7-5 8-9l4 3c-1 6-5 11-10 14-7-3-13-8-16-14z" fill="#12344d" /><path d="M167 120v13" stroke="#b96f00" strokeWidth="1" /><circle cx="167.5" cy="126" r="0.8" fill="#fff" /><circle cx="167.5" cy="131" r="0.8" fill="#fff" />
          <circle cx="175" cy="139" r="4.5" fill="#fff" /><path d="M172.7 137.5h1l.6 2.7h2.4l.6-2h-3.3" fill="none" stroke="#12344d" strokeWidth="0.8" strokeLinecap="round" strokeLinejoin="round" />
        </Art>
        <Joint name="his-head" at={[164, 112]} from={B}>
          <Art box={[-26, -50, 52, 60]}>
            <g transform="scale(-1 1)">
              <path d="M-12-22c-2-12 3-18 13-18s16 8 14 21c-1 4-1 7-3 10-3 1-5-1-5-4z" fill="url(#mt-black)" />
              <Face {...HIS_SKIN} />
              <path d="M13.3-24c.5 5 .3 9-.6 12-2-2-2.5-6-2.3-10z" fill={HAIR} />
            </g>
          </Art>
          <Art name="his-calm" box={[-14, -32, 28, 28]}><g transform="scale(-1 1)"><Features {...HIS_SKIN} eyes="open" mouth="calm" glow={0.12} /></g></Art>
          <Art name="his-happy" box={[-14, -32, 28, 28]}><g transform="scale(-1 1)"><Features {...HIS_SKIN} eyes="joy" mouth="laugh" glow={0.2} /></g></Art>
          <Art box={[-20, -50, 48, 26]}>
            <path d="M-14.5-28C-17-42-8-47.5 1-47.5S16-41 14.5-29c-9-4-20-4-29 1z" fill="url(#mt-amber)" /><path d="M-2-47.3c-3 5-4 11-3.5 17" fill="none" stroke="#b96f00" strokeWidth="0.9" strokeOpacity="0.7" />
            <path d="M-1-30.5c8-1.5 19-1 26 3.5.8 1.2-.6 2-2 1.7C15-27.5 6-27.5-1-27z" fill="#12344d" /><path d="M-14.5-28c9-5 20-5 29-1l-.4 2.4c-9-3.5-19.5-3.5-28 .8z" fill="#12344d" />
            <circle cx="6.5" cy="-38.5" r="4.3" fill="#fff" /><path d="M4.2-40h1l.7 2.8h2.3l.6-2H5.5" fill="none" stroke="#12344d" strokeWidth="0.85" strokeLinecap="round" strokeLinejoin="round" />
          </Art>
        </Joint>
        <Arm {...arm} name="his-near" shoulder={[148, 122]} bend={1} poses={HIS_NEAR} held={<Art box={[PARCEL_BOX[0] + UNDER, PARCEL_BOX[1] - BELOW, 38, 34]}><g transform={`translate(${UNDER} ${-BELOW})`}><ParcelArt /></g></Art>} />
      </Joint>
    </span>
  );
}

/* ----------------------------------------------------------- The street --- */

/** The far houses repeat after this many units, so they can scroll without an end. */
const FAR = 130;

/** The colours that every drawing uses, and the far houses. */
function Backdrop() {
  const gradient = (id: string, from: string, to: string) => <linearGradient id={`mt-${id}`} x1="0" y1="0" x2="0.3" y2="1"><stop stopColor={from} /><stop offset="1" stopColor={to} /></linearGradient>;
  return (
    <Art name="far" box={[0, 0, SCENE.width, SCENE.height]}>
      <defs>
        {gradient("card", "#dba768", "#c48a49")}{gradient("red", "#e0243f", "#a90f2b")}{gradient("green", "#2fa673", "#177a50")}{gradient("blue", "#5b9fe8", "#3277c4")}{gradient("lilac", "#c9b6f0", "#a48bd9")}{gradient("denim", "#8fbbe4", "#5f91c4")}{gradient("brown", "#6d3f28", "#3f2117")}{gradient("black", "#3f2720", "#1d0f0b")}{gradient("amber", "#ffbd3d", "#f09a00")}{gradient("cream", "#fffaf0", "#ecd9b8")}{gradient("teal", "#23808d", "#12525e")}{gradient("rose", "#fbd0c4", "#e7a49a")}
        <linearGradient id="mt-shade" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff" stopOpacity="0.12" /><stop offset="0.5" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.3" /></linearGradient>
        <radialGradient id="mt-lamp"><stop stopColor="#ffdf9a" stopOpacity="0.85" /><stop offset="1" stopColor="#ffc247" stopOpacity="0" /></radialGradient>
      </defs>
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i} transform={`translate(${i * FAR} 0)`}>
          <path d="M0 241V150h22v-14h20v32h16v-50h8v-8h14v8h10v66h14v-28h26v85z" fill="#1d4a6b" opacity="0.3" />
          <g fill="#fff3c4" opacity="0.6"><path d="M6 160h4v5H6zM28 146h4v5h-4zM28 170h4v5h-4zM64 130h4v5h-4zM74 130h4v5h-4zM64 152h4v5h-4zM74 174h4v5h-4zM110 168h4v5h-4zM120 182h4v5h-4z" /></g>
        </g>
      ))}
    </Art>
  );
}

const cloud = (x: number, y: number, size: number, fill = "#fff") => <path key={`${x}-${y}`} transform={`translate(${x} ${y}) scale(${size})`} d="M-26 8c-9 0-10-12-1-13 1-9 14-12 19-4 5-9 21-7 22 4 11-2 14 13 3 13z" fill={fill} opacity="0.9" />;

interface Hour {
  /** The sky, from top to bottom. */
  sky: string;
  /** Laid over the street. */
  light?: string;
  /** Lamps are on. */
  lamps?: boolean;
  art: ReactNode;
}

const DAY: Hour = {
  sky: "linear-gradient(#62b6ee, #d9f1fb 85%)",
  art: <><circle cx="40" cy="78" r="26" fill="#fff3b8" opacity="0.45" /><circle cx="40" cy="78" r="15" fill="#ffd75e" />{cloud(108, 92, 0.9)}{cloud(20, 116, 0.7)}{cloud(166, 40, 0.7)}<path d="M66 60q4-4 7 0 3-4 7 0M84 70q3-3 5 0 2-3 5 0" fill="none" stroke="#35627f" strokeWidth="1.3" strokeLinecap="round" /></>,
};
const SUNSET: Hour = {
  sky: "linear-gradient(#e9788a, #fbb06e 50%, #ffe0a0 85%)",
  light: "rgb(214 84 60 / 0.18)",
  lamps: true,
  art: <><circle cx="96" cy="150" r="42" fill="#fff0b8" opacity="0.4" /><circle cx="96" cy="150" r="25" fill="#fff0b0" />{cloud(40, 84, 0.9, "#ffd0b8")}{cloud(138, 104, 0.7, "#ffc4b4")}</>,
};
const NIGHT: Hour = {
  sky: "linear-gradient(#0e2238, #31536f 90%)",
  light: "rgb(9 24 48 / 0.5)",
  lamps: true,
  art: <><circle cx="112" cy="84" r="22" fill="#fff8dc" opacity="0.12" /><path d="M118 72a14 14 0 1 0 6 20 12 12 0 0 1-6-20z" fill="#fff4cf" /><g fill="#fff">{[[18, 40], [44, 76], [74, 30], [84, 112], [140, 62], [156, 30], [24, 130], [170, 98], [60, 96]].map(([x, y], i) => <circle key={x} cx={x} cy={y} r={0.7 + (i % 3) * 0.4} />)}</g></>,
};
const MORNING: Hour = {
  sky: "linear-gradient(#8ccdf4, #ffe6c2 80%)",
  art: <><circle cx="80" cy="128" r="36" fill="#fff6d6" opacity="0.6" /><circle cx="80" cy="128" r="19" fill="#ffe08a" />{cloud(36, 78, 0.8)}{cloud(134, 96, 0.9)}</>,
};

const DOOR = { left: 228, right: 332, top: 52, bottom: 240 };

/** Light and dark on top of the door's own colour. */
const panel = (x: number, y: number, w: number, h: number) => (
  <g key={`${x}-${y}`}><rect x={x} y={y} width={w} height={h} rx="2" fill="#000" opacity="0.24" /><rect x={x + 3} y={y + 3} width={w - 6} height={h - 6} rx="1.5" fill="#fff" opacity="0.1" /><path d={`M${x + 3} ${y + h - 3}V${y + 3}h${w - 6}`} fill="none" stroke="#fff" strokeOpacity="0.45" strokeWidth="1" /></g>
);
const knocker = <><circle cx="280" cy="92" r="3.5" fill={GOLD} /><path d="M273 94c0 11 14 11 14 0" fill="none" stroke={GOLD} strokeWidth="2.6" strokeLinecap="round" /></>;
const letterbox = <><rect x="270" y="141" width="20" height="10" rx="1.5" fill={GOLD} /><path d="M274 146h12" stroke="#7a4d08" strokeWidth="1.3" strokeLinecap="round" /></>;

const SCOOTER = (
  <g>
    <circle cx="34" cy="228" r="17" fill="#22303b" /><circle cx="34" cy="228" r="9" fill="#dfe7ee" /><circle cx="34" cy="228" r="3" fill="#7c8d9b" /><circle cx="106" cy="228" r="17" fill="#22303b" /><circle cx="106" cy="228" r="9" fill="#dfe7ee" /><circle cx="106" cy="228" r="3" fill="#7c8d9b" />
    <path d="M34 228l14-62" stroke="#b8c6d1" strokeWidth="5" strokeLinecap="round" />
    <path d="M44 160c6-3 12-1 13 5l6 40c1 5 4 8 9 8h8c2-14 8-22 20-25l20-3c6 6 8 17 6 27-10-4-24-3-32 8-2 3-5 5-9 5H66c-8 0-14-5-16-13z" fill="url(#mt-cream)" />
    <path d="M18 222c1-14 12-21 24-18l3 11c-9-3-17 0-21 8z" fill={GOLD} /><path d="M52 170l7 38" stroke={GOLD} strokeWidth="3" strokeLinecap="round" /><path d="M86 205c6-8 18-11 38-10" fill="none" stroke={GOLD} strokeWidth="3" strokeLinecap="round" />
    <path d="M76 184c10-5 30-6 48-4 3 1 3 6 0 7-18 1-32 2-44 6-5 1-8-6-4-9z" fill="#5b3a2a" />
    <path d="M46 160l-6-15M32 146c5-4 12-4 18 0" fill="none" stroke="#22303b" strokeWidth="4" strokeLinecap="round" /><circle cx="38" cy="160" r="6.5" fill="#fff3c9" stroke="#b8c6d1" strokeWidth="2" /><path d="M46 142l5-10" stroke="#b8c6d1" strokeWidth="1.6" /><ellipse cx="53" cy="129" rx="4.5" ry="3.2" fill="#b8c6d1" />
    <rect x="76" y="142" width="50" height="38" rx="4" fill="#12344d" /><rect x="76" y="142" width="50" height="38" rx="4" fill="none" stroke={GOLD} strokeWidth="1.6" /><path d="M76 152h50" stroke={GOLD} strokeWidth="1.6" />
    <path d="M89 159h3l2.5 10h11l2.5-7.5H93.5" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /><circle cx="96" cy="172.8" r="1.4" fill="#fff" /><circle cx="104" cy="172.8" r="1.4" fill="#fff" />
  </g>
);

interface Home {
  hour: Hour;
  wall: string;
  roof: string;
  door: string;
  /** The wall inside. */
  room: string;
  /** What is on the door. */
  carving: ReactNode;
  /** What stands on the pavement before the house. */
  beside: ReactNode;
  /** Its lights, which the evening does not darken. */
  glow?: ReactNode;
}

/** In the order he visits them: the day goes on while he works. */
const HOMES: Home[] = [
  {
    hour: DAY,
    wall: "#f3cd84",
    roof: "#b65a40",
    door: "#1c7f78",
    room: "#b9ddd8",
    beside: SCOOTER,
    carving: <>{panel(238, 62, 38, 62)}{panel(284, 62, 38, 62)}{panel(238, 168, 38, 62)}{panel(284, 168, 38, 62)}{panel(238, 134, 84, 24)}{knocker}{letterbox}</>,
  },
  {
    hour: DAY,
    wall: "#a5d2c4",
    roof: "#5c8f83",
    door: "#8a5430",
    room: "#f1c98a",
    carving: (
      <>
        <path d="M242 160V96c0-24 22-32 38-38 16 6 38 14 38 38v64z" fill="#000" opacity="0.26" /><path d="M247 156V98c0-19 18-27 33-33 15 6 33 14 33 33v58z" fill="none" stroke={GOLD} strokeOpacity="0.8" strokeWidth="1.4" />
        <g fill="none" stroke={GOLD_LIGHT} strokeOpacity="0.75" strokeWidth="1.3">{[[280, 98], [262, 128], [298, 128]].map(([x, y]) => <path key={`${x}-${y}`} d={`M${x - 8} ${y - 8}h16v16h-16zM${x} ${y - 11.3}l11.3 11.3-11.3 11.3-11.3-11.3z`} />)}</g>
        {panel(242, 172, 76, 56)}
      </>
    ),
    beside: (
      <>
        <path d="M4 246c-4-22 2-46 20-54 6-16 30-20 42-8 18-2 28 14 26 28 8 10 8 24 2 34z" fill="#2f7f56" /><path d="M14 240c2-20 14-34 32-38M50 242c0-18 8-32 24-38" fill="none" stroke="#1f5f40" strokeWidth="1.6" strokeLinecap="round" />
        <g fill="#f58aa8">{[[24, 200], [44, 184], [62, 196], [80, 206], [34, 216], [58, 218], [84, 228], [16, 226], [46, 236], [70, 238]].map(([x, y]) => <g key={`${x}-${y}`}><circle cx={x - 2.5} cy={y} r="3" /><circle cx={x + 2.5} cy={y} r="3" /><circle cx={x} cy={y - 3} r="3" /><circle cx={x} cy={y + 2.5} r="3" /><circle cx={x} cy={y} r="1.7" fill="#ffe08a" /></g>)}</g>
      </>
    ),
  },
  {
    hour: SUNSET,
    wall: "#dba274",
    roof: "#9c5030",
    door: "#3f7fc0",
    room: "#f6d596",
    carving: <>{[245, 262.5, 280, 297.5, 315].map((x) => <path key={x} d={`M${x} 53v187`} stroke="#12324f" strokeOpacity="0.45" strokeWidth="1.5" />)}<path d="M230 78h100v14H230zM230 196h100v14H230z" fill="#2c5f96" /><path d="M234 194l92-100" stroke="#2c5f96" strokeWidth="11" /><g fill={GOLD_LIGHT}>{[[236, 85], [280, 85], [324, 85], [236, 203], [280, 203], [324, 203]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.7" />)}</g></>,
    beside: (
      <>
        <path d="M44 246c-3-40-2-70 4-96l8 2c-6 26-5 54 0 94z" fill="#9a7a4c" /><path d="M43 220l12-3M43 200l10-3M44 180l9-3" stroke="#73582f" strokeWidth="1.5" />
        <g fill="#3d9a5d"><path d="M50 152C35 128 15 124 2 134c9 16 29 24 48 18zM52 152c-10-28-2-52 14-62 10 18 4 44-14 62zM52 152c14-24 36-28 52-18-8 18-30 26-52 18z" /></g><g fill="#2b7a47"><path d="M50 153c-20-6-40 2-46 18 18 6 38-2 46-18zM54 153c20-4 38 6 42 22-18 4-36-6-42-22z" /></g><path d="M50 152C36 138 18 132 4 134M52 150c0-22 4-42 13-56M54 151c14-12 30-18 46-17" fill="none" stroke="#a8dba0" strokeOpacity="0.7" strokeWidth="1.2" />
        <path d="M74 226h24c4 8 2 16-4 20H78c-6-4-8-12-4-20z" fill="#c4683f" /><path d="M72 222h28v5H72z" fill="#dd8558" /><path d="M75 233c8 3 15 3 23 0" fill="none" stroke="#f3c79b" strokeWidth="1.3" strokeDasharray="2 2" />
      </>
    ),
  },
  {
    hour: NIGHT,
    wall: "#bd6f66",
    roof: "#f1dcc0",
    door: "#e2a32f",
    room: "#f3b762",
    carving: <><circle cx="280" cy="96" r="23" fill="#7a4d08" opacity="0.5" /><circle cx="280" cy="96" r="19" fill="#ffe9b8" /><path d="M280 77v38M261 96h38" stroke="#a8701a" strokeWidth="2.5" />{panel(240, 168, 80, 60)}{letterbox}</>,
    beside: (
      <>
        <path d="M36 246V104c0-14 24-16 26-4" fill="none" stroke="#8aa0b0" strokeWidth="4" strokeLinecap="round" /><path d="M30 246h12l-2-12h-8z" fill="#8aa0b0" /><path d="M52 100h20l5 10H47z" fill="#b8c6d1" />
        <path d="M58 216h46M58 224h46" stroke="#8f6a55" strokeWidth="5" strokeLinecap="round" /><path d="M54 232h54" stroke="#a87c60" strokeWidth="5" strokeLinecap="round" /><path d="M62 212v34M100 212v34" stroke="#3a4e5e" strokeWidth="3.5" strokeLinecap="round" />
      </>
    ),
    glow: <><circle cx="62" cy="106" r="44" fill="url(#mt-lamp)" /><path d="M50 110h24c-2 7-22 7-24 0z" fill="#ffe9b0" /></>,
  },
  {
    hour: MORNING,
    wall: "#b2b5e8",
    roof: "#6b6db0",
    door: "#dd6350",
    room: "#f7cd80",
    carving: <>{panel(240, 62, 80, 66)}<path d="M280 74l5.5 11.5 12.5 1.5-9.2 8.6 2.4 12.4-11.2-6-11.2 6 2.4-12.4-9.2-8.6 12.5-1.5z" fill={GOLD_LIGHT} />{panel(240, 168, 80, 60)}{letterbox}</>,
    beside: (
      <>
        <g fill="none" stroke="#dfe7ee" strokeWidth="3"><circle cx="26" cy="227" r="17" /><circle cx="88" cy="227" r="17" /></g><g stroke="#dfe7ee" strokeOpacity="0.45" strokeWidth="0.8"><path d="M26 210v34M9 227h34M14 215l24 24M38 215l-24 24M88 210v34M71 227h34M76 215l24 24M100 215l-24 24" /></g>
        <path d="M26 227l10-34M37 199l36 1M38 203l20 26 15-29M58 229l30-2-16-28-3-9" fill="none" stroke="#ff8f73" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" /><path d="M61 188h15" stroke="#5b3a2a" strokeWidth="5" strokeLinecap="round" /><path d="M36 193l-3-9 12-2" fill="none" stroke="#b8c6d1" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /><circle cx="58" cy="229" r="4" fill="#b8c6d1" />
        <path d="M10 190h22l-3 16H13z" fill="#d9a05f" /><path d="M11 195h20M12 200h18M17 190l1 16M24 190l-1 16" stroke="#9a6630" strokeWidth="0.9" /><g fill="#ffd34d"><circle cx="16" cy="187" r="3.5" /><circle cx="26" cy="188" r="3" /></g><circle cx="21" cy="185" r="3.8" fill="#ff8fa3" />
      </>
    ),
  },
];

/** The hour at a house. While he walks there, its sky comes over the one before. */
function Sky({ visit }: { visit: number }) {
  const { sky, art } = HOMES[visit % HOMES.length].hour;
  return <span style={{ background: sky }}><Art box={[0, 0, SCENE.width, SCENE.height]}>{art}</Art></span>;
}

/** Garden wall and pavement; they meet the next ones without a seam. */
const Ground = () => (
  <Art box={[0, 0, SCENE.width, SCENE.height]}>
    <path d="M-1 204h402v38H-1z" fill="#d8c6a6" /><path d="M-1 200h402v6H-1z" fill="#f1e6cf" /><path d="M20 216h22M70 226h24M120 214h20M150 230h18" stroke="#8a7350" strokeOpacity="0.3" strokeWidth="1.4" strokeLinecap="round" />
    <path d="M-1 241h402v15H-1z" fill="#cbd4da" /><path d="M-1 256h402v6H-1z" fill="#a3b0b9" /><path d="M-1 262h402v10H-1z" fill="#667683" /><path d="M46 241l-4 15M126 241l-3 15M206 241l-1 15M366 241l4 15" stroke="#a3b0b9" strokeWidth="1.2" />
  </Art>
);

/** A house, in the light of its own hour, and what stands before it. */
function House({ visit, number }: { visit: number; number: number }) {
  const { wall, roof, beside, hour } = HOMES[visit % HOMES.length];
  return (
    <Art box={[0, 0, SCENE.width, SCENE.height]}>
      {/* House */}
      <path d="M194 14h207v227H194z" fill={wall} /><path d="M194 14h207v227H194z" fill="url(#mt-shade)" /><path d="M194 0h207v8H194z" fill={wall} /><path d="M186 6h215v8H186z" fill={roof} /><path d="M190 14h211v5H190z" fill="#000" opacity="0.16" />
      <g stroke="#fff" strokeOpacity="0.35" strokeWidth="1.3" strokeLinecap="round"><path d="M356 40h14M200 66h10M352 146h18M348 154h9M199 196h12M202 204h9M202 130h9" /></g>
      {/* Frame, step and mat */}
      <path d="M216 241V50c0-5 3-8 8-8h112c5 0 8 3 8 8v191z" fill="url(#mt-cream)" /><path d="M210 36c0-3 2-5 5-5h130c3 0 5 2 5 5v3H210z" fill="#fffaf0" /><path d="M210 39h140v3H210z" fill={GOLD} />
      <path d="M208 240h144l6 8H202z" fill="#e6ebee" /><path d="M202 248h156v5H202z" fill="#b0bcc4" />
      <path d="M236 241h88l4 5h-96z" fill="#b5573f" /><path d="M242 243.5h76" stroke="#f6d3a8" strokeWidth="1" strokeDasharray="3 2.5" />
      {/* Plant, light and number */}
      <g transform="translate(9 0)"><path d="M361 216c-14-4-18-16-16-26 10 3 17 13 16 26zM361 216c12-5 17-16 14-27-10 4-16 15-14 27zM361 214c-7-13-5-27 1-35 7 9 7 23-1 35z" fill="#3f9a6b" /><path d="M361 214c-7-13-5-27 1-35" fill="#2f7f56" /><path d="M348 214h27l-4 27h-19z" fill="#e58a5e" /><path d="M346 211h31v6h-31z" fill="#f0a078" /></g>
      {hour.light && <path d="M194 0h207v241h-49v-1H208v1h-14zM208 240h144l6 8v5H202v-5zM186 6h8v8h-8z" fill={hour.light} />}
      <rect x="356.5" y="57" width="24" height="14" rx="3" fill="#12344d" /><text x="368.5" y="67.5" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#fffaf0">{number}</text>
      {beside}
    </Art>
  );
}

/** The room behind the door, and the lights. */
function Room({ visit }: { visit: number }) {
  const { room, glow, hour } = HOMES[visit % HOMES.length];
  return (
    <Art box={[0, 0, SCENE.width, SCENE.height]}>
      <path d={`M${DOOR.left} ${DOOR.top}h104v188H${DOOR.left}z`} fill={room} /><path d={`M${DOOR.left} ${DOOR.top}h104v188H${DOOR.left}z`} fill="url(#mt-shade)" />
      <path d="M228 204h104v36H228z" fill="#c78d4e" /><path d="M228 204h104" stroke="#9a6630" strokeWidth="1.5" /><path d="M236 214h40M284 222h42M232 230h36" stroke="#a9723a" strokeWidth="1" strokeLinecap="round" />
      <rect x="291" y="76" width="20" height="25" rx="1.5" fill="#fff" stroke={GOLD_DARK} strokeWidth="1.6" /><path d="M293 97l5-8 4 5 3-4 4 7z" fill="#7fb8a4" /><circle cx="305" cy="83" r="2" fill="#f0955c" />
      <path d="M228 241V52h104v189" fill="none" stroke={GOLD_DARK} strokeOpacity="0.5" strokeWidth="1.2" />
      {hour.lamps && <circle cx="368" cy="106" r="34" fill="url(#mt-lamp)" />}
      <path d="M362 86h12M368 82v4M360 94l3-8h10l3 8z" fill={GOLD_DARK} stroke={GOLD_DARK} strokeWidth="1.5" strokeLinejoin="round" /><path d="M361 94h14l-2 20h-10z" fill={hour.lamps ? "#fff0c2" : "#f4f1e6"} stroke={GOLD_DARK} strokeWidth="1.5" />{hour.lamps && <path d="M368 100c3 4 3 8 0 9-3-1-3-5 0-9z" fill="#ff9d2e" />}
      {glow}
    </Art>
  );
}

/** Hinged on the right; it swings into the house. */
function Door({ visit }: { visit: number }) {
  const hinge: Point = [DOOR.right, DOOR.top];
  const { door, carving } = HOMES[visit % HOMES.length];
  return (
    <Joint name="door" at={hinge}>
      <Art from={hinge} box={[DOOR.left, DOOR.top, 104, 189]}>
        <path d="M228 52h104v189H228z" fill={door} /><path d="M228 52h104v189H228z" fill="url(#mt-shade)" />
        {carving}
        <rect x="231" y="140" width="6" height="20" rx="2" fill={GOLD_DARK} /><path d="M234 146h11" stroke={GOLD} strokeWidth="3" strokeLinecap="round" /><circle cx="234" cy="155" r="1.2" fill="#3a2408" />
      </Art>
    </Joint>
  );
}

const Glimmer = () => <svg viewBox="0 0 24 24"><path d="M12 0c.9 7.2 3.8 11.1 12 12-8.2.9-11.1 4.8-12 12-.9-7.2-3.8-11.1-12-12C8.2 11.1 11.1 7.2 12 0Z" fill="#ffab24" /></svg>;

/* ------------------------------------------------------------ The story --- */

/** One house, as in globals.css. */
const HOUSE_MS = 14000;

const anyNumber = () => 2 + Math.floor(Math.random() * 198);

export default function MottoScene() {
  /* `late` is how far his clock already was when the house changed: a frame, or much more after a visit to another tab. */
  const [{ visit, late, numbers }, setStop] = useState(() => ({ visit: 0, late: 0, numbers: [anyNumber(), anyNumber()] }));

  /* He is always there, so his clock decides when the next house becomes this one. */
  const nextHouse = (event: AnimationEvent) => {
    if (event.animationName !== "mt-man") return;
    const clock = (event.target as Element).getAnimations().find((a) => (a as CSSAnimation).animationName === "mt-man");
    const progress = clock?.effect?.getComputedTiming().progress ?? 0;
    const number = anyNumber();
    setStop((stop) => ({ visit: stop.visit + 1, late: Math.round(progress * HOUSE_MS), numbers: [stop.numbers[1], number] }));
  };

  /* Every layer of the street has this house and the next one. */
  const both = (layer: string, className: string, draw: (n: number) => ReactNode) =>
    [visit, visit + 1].map((n) => (
      <div key={`${layer}-${n}`} className={className} data-now={n === visit || undefined} style={visit > 0 ? ({ "--at": `${-late}ms` } as CSSProperties) : undefined}>
        {draw(n)}
      </div>
    ));

  return (
    <div className="motto-scene" onAnimationIteration={nextHouse}>
      <div className="motto-street">
        {both("sky", "motto-hour", (n) => <Sky visit={n} />)}
        <Backdrop />
        {both("ground", "motto-stop", () => <Ground />)}
        {both("light", "motto-hour motto-light", (n) => <span style={{ background: HOMES[n % HOMES.length].hour.light }} />)}
        {both("house", "motto-stop", (n) => <House visit={n} number={numbers[n - visit]} />)}
        {both("home", "motto-stop", (n) => <><Room visit={n} />{n === visit && <Woman visit={n} />}<Door visit={n} /></>)}
      </div>
      <DeliveryMan />
      <span className="motto-knock">knock</span>
      <span className="motto-knock" data-second="">knock</span>
      <span className="motto-say">This is a parcel from <b>Dhaka Wholesale</b></span>
      <span className="motto-joy">
        {[0, 1, 2].map((i) => <span key={i} style={{ "--i": i } as CSSProperties}><Glimmer /></span>)}
      </span>
    </div>
  );
}
