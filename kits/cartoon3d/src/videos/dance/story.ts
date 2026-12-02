// S007 "The Dancing Plague of 1518": shots timed to the Charon voiceover (S007/voice/words.json, 55.25 s).
// One world (a Strasbourg grain-market square, cathedral to the north) and 15 shots. The last shot pushes into the
// exact framing of shot 1's first frame, so the Short loops ("...five hundred years ago," -> "A city once tried...").
import { D0 } from "../bridge/story";
export { D0 };
export const FPS = 30;
export const TOTAL = 1658;
export type V3 = [number, number, number];
export type Light = "day" | "golden";
export type Cast = "band" | "alone" | "close" | "join" | "fall" | "doctors" | "market" | "shock" | "starve" | "none" | "fear" | "march" | "loop";
export type ShotDef = { id: number; a: number; b: number; light: Light; cast: Cast; stage: boolean };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 136, light: "day", cast: "band", stage: true },        // hook: a city hired a band
  { id: 2, a: 136, b: 200, light: "day", cast: "none", stage: false },     // July 1518. Strasbourg.
  { id: 3, a: 200, b: 297, light: "day", cast: "alone", stage: false },    // a woman steps into the street... No music.
  { id: 4, a: 297, b: 393, light: "day", cast: "close", stage: false },    // she can't stop. not for hours. for days.
  { id: 5, a: 393, b: 534, light: "day", cast: "join", stage: false },     // neighbours join in... 400 dancers
  { id: 6, a: 534, b: 582, light: "day", cast: "fall", stage: false },     // some dance until they collapse
  { id: 7, a: 582, b: 690, light: "day", cast: "doctors", stage: false },  // doctors: hot blood. dance it out.
  { id: 8, a: 690, b: 858, light: "day", cast: "market", stage: true },    // grain market, stage, drummers + pipers
  { id: 9, a: 858, b: 900, light: "day", cast: "shock", stage: true },     // Wait... it got worse?
  { id: 10, a: 900, b: 1030, light: "golden", cast: "starve", stage: true },// You see, Strasbourg was starving. Famine, disease
  { id: 11, a: 1030, b: 1120, light: "golden", cast: "none", stage: true }, // old legend: anger Saint Vitus
  { id: 12, a: 1120, b: 1314, light: "golden", cast: "fear", stage: true }, // fear itself spreads, like a contagion
  { id: 13, a: 1314, b: 1480, light: "day", cast: "march", stage: true },  // council bans dancing, sends them to the shrine
  { id: 14, a: 1480, b: 1588, light: "day", cast: "none", stage: true },   // by September it's over. nobody knows why
  { id: 15, a: 1588, b: TOTAL, light: "day", cast: "loop", stage: true },  // but we do know that 500 years ago, -> loop
];
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };

export const WOMAN_AT: V3 = [2.4, D0, 3.6];
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
/** dolly toward the look point: the subject grows by ~rate per frame (exp), since frame f0 */
const dolly = (pos: V3, look: V3, f: number, f0: number, rate: number, fov = 40, roll = 0): Cam => {
  const k = Math.exp(-rate * Math.max(0, f - f0));
  return { pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, fov, roll };
};
/** ease burst: a quick glide from cam a to cam b over n frames starting at f1 */
const burst = (a: Cam, b: Cam, f: number, f1: number, n: number): Cam => {
  const k = glide((f - f1) / n);
  const m = (x: number[], y: number[]) => x.map((v, i) => v + (y[i] - v) * k) as V3;
  return { pos: m(a.pos, b.pos), look: m(a.look, b.look), fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k };
};
const S1 = (f: number) => dolly([0, D0 + 4.2, 17], [0, D0 + 2.0, -8], f, 0, 0.0016, 42);
export const camAt = (id: number, f: number): Cam => {
  switch (id) {
    case 1: return S1(f);
    case 2: return dolly([22, D0 + 30, 52], [-4, D0 + 34, -60], f, 136, 0.002, 50);
    case 3: return dolly([4.6, D0 + 1.7, 12.5], [WOMAN_AT[0], D0 + 1.25, WOMAN_AT[2]], f, 200, 0.0025, 40);
    case 4: return dolly([WOMAN_AT[0] + 0.6, D0 + 1.6, WOMAN_AT[2] + 3.4], [WOMAN_AT[0], D0 + 1.35, WOMAN_AT[2]], f, 297, 0.0022, 38, -0.03);
    case 5: return burst(dolly([0, D0 + 5.5, 19], [0, D0 + 1.2, 1], f, 393, 0.0012, 44), dolly([0, D0 + 8, 24], [0, D0 + 1, -1], f, 393, 0.0012, 46), f, 470, 30);
    case 6: return dolly([-2.5, D0 + 2.8, 11.5], [1.8, D0 + 0.6, 3.2], f, 534, 0.003, 40, 0.03);
    case 7: return dolly([7.4, D0 + 1.65, 9.6], [5.2, D0 + 1.55, 4.6], f, 582, 0.0022, 38);
    case 8: return burst(dolly([1.5, D0 + 2.6, 9], [0, D0 + 2.0, -8], f, 690, 0.0015, 42), dolly([-4, D0 + 3.2, 7], [0, D0 + 2.2, -8.5], f, 690, 0.0015, 40), f, 780, 30);
    case 9: return dolly([-1.0, D0 + 1.7, 3.1], [-1.5, D0 + 1.6, 0.6], f, 858, 0.006, 34, 0.04);
    case 10: return dolly([-10, D0 + 1.8, 13], [-16.5, D0 + 2.6, -1], f, 900, 0.0018, 42);
    case 11: return dolly([6, D0 + 1.6, 12], [-6, D0 + 40, -64], f, 1030, 0.0015, 46);
    case 12: return dolly([9, D0 + 15, 15], [0, D0 + 0.5, 0], f, 1120, 0.0012, 44);
    case 13: return dolly([5, D0 + 2.6, 15], [0, D0 + 1.3, -3], f, 1314, 0.0016, 42);
    case 14: return dolly([0, D0 + 4.2, 17], [0, D0 + 2.0, -8], f, 1530, 0.0014, 42);
    default: {
      // loop: start a little wider and land exactly on shot 1's first frame at TOTAL
      const k = Math.exp(0.0016 * (TOTAL - f)), c = S1(0);
      return { ...c, pos: c.look.map((v, i) => v + (c.pos[i] - v) * k) as V3 };
    }
  }
};
/** depth of field per shot: cInf (CoC px at infinity) — close-ups blur the background more */
export const dofAt = (id: number) => ({ 4: 9, 6: 7, 7: 7, 9: 12, 3: 5 } as Record<number, number>)[id] ?? 3;

// ---------------- crowd ----------------
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
export { hh };
/** dancer spots in the square, south of the stage (stage at z -11..-7) */
export const SPOTS: V3[] = (Array.from({ length: 90 }, (_, i) => {
  // fill from the centre outward so a growing crowd grows around the first dancer
  const r = 1.4 * Math.sqrt(i + 0.5), a = i * 2.39996 + 0.4;
  return [2 + r * Math.cos(a) + (hh(i, 1) - 0.5) * 0.6, D0, 3.5 + r * Math.sin(a) * 0.75 + (hh(i, 2) - 0.5) * 0.6];
}) as V3[]).map((p, i) => (i === 0 ? WOMAN_AT : p)).filter((p) => Math.abs(p[0]) < 16 && p[2] > -5.5 && p[2] < 15);
