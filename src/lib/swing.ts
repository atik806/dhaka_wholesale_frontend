/** Something that hangs from a thread and can be pushed. */
export interface Hanging {
  el: HTMLElement;
  /** The swing that is playing: angle and speed at every step of it. */
  angles: number[];
  speeds: number[];
  play?: Animation;
}

const STEP = 1 / 60;

/**
 * Works the whole swing out at once and hands it to the browser, which then
 * plays it smoothly even while the page is busy.
 */
export function swing(card: Hanging, force: number) {
  const at = card.play?.playState === "running" ? Math.round(Number(card.play.currentTime) / 1000 / STEP) : Infinity;
  let angle = card.angles[at] ?? 0;
  let speed = Math.max(-90, Math.min(90, (card.speeds[at] ?? 0) + force));
  card.angles = [angle];
  card.speeds = [speed];
  while ((Math.abs(angle) > 0.04 || Math.abs(speed) > 0.4) && card.angles.length < 400) {
    speed += (-36 * angle - 1.7 * speed) * STEP;
    angle = Math.max(-15, Math.min(15, angle + speed * STEP));
    card.angles.push(angle);
    card.speeds.push(speed);
  }
  card.play?.cancel();
  card.play = card.el.animate(
    { transform: card.angles.filter((_, i) => i % 3 === 0).map((a) => `rotate(${a.toFixed(2)}deg)`) },
    { duration: card.angles.length * STEP * 1000 },
  );
}
