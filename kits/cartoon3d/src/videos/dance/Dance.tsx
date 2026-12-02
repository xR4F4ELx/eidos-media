// S007 test Short in the 2D-in-3D style: the Strasbourg dancing plague. Same post chain as the bridge kit
// (ink -> lens blur -> bloom + tone map + grade), hard cuts only, burned-in key-word captions from the voice timings.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, getInputProps, useCurrentFrame, staticFile, delayRender, continueRender } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { DanceWorld } from "./world";
import { InkPass, noInkFallback } from "../bridge/ink";
import { LensBlur } from "../bridge/lensblur";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from "../bridge/grade";
import { Kick } from "../bridge/Kick";
import { TOTAL, shotAt, dofAt, FPS } from "./story";
import WORDS from "./words.json";

export const DANCE_FRAMES = TOTAL;
type PostToggles = { ink: boolean; lens: boolean; bloom: boolean; grade: boolean; caps: boolean };
const toggles = (): PostToggles => ({ ink: true, lens: true, bloom: true, grade: true, caps: true, ...((getInputProps() as { post?: Partial<PostToggles> }).post ?? {}) });
const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.5, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 });
  const mip = b.mipmapBlurPass, setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};
const fwd = new THREE.Vector3();

const Inner: React.FC = () => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();
  const world = useMemo(() => new DanceWorld(), []);
  const on = useMemo(toggles, []);
  const fx = useMemo(() => ({
    ink: new InkPass(scene, camera as THREE.PerspectiveCamera),
    lens: new LensBlur({ maxCoC: 24, nearScale: 1.2 }),
    bloom: makeBloom(),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
    grade: new GradeEffect(GRADES.day, GRADE_STRENGTH.day),
  }), [camera, scene]);
  useEffect(() => () => fx.ink.dispose(), [fx]);
  const post = useMemo(() => (
    <EffectComposer multisampling={((getInputProps() as any).msaa ?? 4)}>
      {on.ink ? <primitive object={fx.ink} dispose={null} /> : null}
      {on.lens ? <primitive object={fx.lens.pre} dispose={null} /> : null}
      {on.lens ? <primitive object={fx.lens.main} dispose={null} /> : null}
      {on.bloom ? <primitive object={fx.bloom} dispose={null} /> : null}
      <primitive object={fx.tone} dispose={null} />
      {on.grade ? <primitive object={fx.grade} dispose={null} /> : null}
    </EffectComposer>
  ), [fx, on]);
  const cam = camera as THREE.PerspectiveCamera;
  const target = world.update(f, cam, scene);
  noInkFallback(world.root);
  const s = shotAt(f);
  cam.getWorldDirection(fwd);
  fx.lens.focus = Math.max(0.3, target.clone().sub(cam.position).dot(fwd));
  fx.lens.cInf = dofAt(s.id);
  gradeFor(fx.grade, s.light);
  return (<><primitive object={world.root} dispose={null} />{post}<Kick /></>);
};

// ---------------- captions: 1-3 word chunks, key words in gold ----------------
type W = { text: string; start: number; end: number };
const KEY = new Set(["band.", "1518,", "strasbourg.", "dance.", "music.", "days.", "400", "dancers.", "collapse.", "hot", "blood.", "dance", "out.",
  "stage,", "drummers", "pipers", "worse?", "starving.", "famine,", "disease,", "saint", "vitus,", "curse,", "contagion.", "bans", "shrine", "september,", "over.", "why", "500", "plague", "deadly", "doctors"]);
const CHUNKS: { words: W[]; a: number; b: number }[] = (() => {
  const ws = WORDS as W[], out: { words: W[]; a: number; b: number }[] = [];
  let cur: W[] = [];
  const push = () => { if (cur.length) out.push({ words: cur, a: cur[0].start, b: cur[cur.length - 1].end }); cur = []; };
  for (const w of ws) { cur.push(w); if (cur.length >= 3 || /[.,?!]$/.test(w.text)) push(); }
  push();
  for (let i = 0; i < out.length - 1; i++) out[i].b = Math.max(out[i].b, Math.min(out[i + 1].a, out[i].b + 0.4));
  return out;
})();
const Captions: React.FC = () => {
  const f = useCurrentFrame(), t = f / FPS;
  const c = CHUNKS.find((x) => t >= x.a - 0.03 && t < x.b) ;
  if (!c) return null;
  const pop = Math.min(1, (t - c.a + 0.03) / 0.08);
  return (
    <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 1210 }}>
      <div style={{ transform: `scale(${0.86 + 0.14 * pop})`, display: "flex", flexWrap: "wrap", justifyContent: "center", rowGap: 6, width: 920, fontFamily: "'Arial Black', 'DejaVu Sans', sans-serif", fontWeight: 900,
        fontSize: 84, lineHeight: 1.05, letterSpacing: -1, textTransform: "uppercase", WebkitTextStroke: "14px #1b1420", paintOrder: "stroke fill" }}>
        {c.words.map((w, i) => {
          const k = KEY.has(w.text.toLowerCase().replace(/['’]s\b/, "")) || KEY.has(w.text.toLowerCase());
          const spoken = t >= w.start - 0.03;
          return <span key={i} style={{ color: k ? "#ffcf3a" : "#ffffff", opacity: spoken ? 1 : 0.0, marginRight: 22 }}>{w.text.replace(/[,]$/, "")}</span>;
        })}
      </div>
    </AbsoluteFill>
  );
};

const dprOverride = () => (getInputProps() as { post?: { dpr?: number } }).post?.dpr;
export const DanceShort: React.FC = () => {
  const on = toggles();
  return (
    <AbsoluteFill style={{ background: "#cfe3f2" }}>
      <ThreeCanvas width={1080} height={1920} {...(dprOverride() ? { dpr: dprOverride() } : {})} shadows gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
        camera={{ fov: 40, near: 0.2, far: 1500 }}>
        <Inner />
      </ThreeCanvas>
      {on.caps ? <Captions /> : null}
    </AbsoluteFill>
  );
};
