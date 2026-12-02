// The Strasbourg grain market, 1518: one square ringed by gabled houses, the cathedral spire to the north, a wooden
// stage that the council builds (shots 8+), the band and the dancers as lit flat cards (bridge kit cards + shading).
import * as THREE from "three";
import { Batch, boxGeo, V, lam, house, quad, tri, setDetailFilter, detailFromCameras } from "../bridge/build";
import { rep, ctex, planksHD, beamHD, stoneHD, cobbleHD, grassHD, cloudHD, roofHD } from "../bridge/paint";
import { Pen, bodyFront, townsfolk, fxDrum, fxNote, fxContact, Outfit, Expr, FrontOpts, INK, SKINS } from "../bridge/toon";
import { LIGHTS, LOOK } from "../bridge/lights";
import { TONE, CHAR, untone } from "../bridge/shade";
import { NOINK } from "../bridge/ink";
import { Pool, Actor, Fx } from "../bridge/cast";
import { FPS, D0, SHOTS, SPOTS, camAt, hh, V3, smooth, ShotDef } from "./story";

const plane = (x0: number, x1: number, z0: number, z1: number, y: number, ru: number, rv: number) => {
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2);
  const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * ru, uv.getY(i) * rv);
  return g;
};
const discTex = () => ctex("sunDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
const bannerTex = () => ctex("danceBanner", 512, 128, (g) => {
  g.fillStyle = "#c8323a"; g.fillRect(0, 0, 512, 128);
  g.fillStyle = "#f3d35a"; for (let x = 0; x < 512; x += 64) { g.beginPath(); g.moveTo(x, 128); g.lineTo(x + 32, 84); g.lineTo(x + 64, 128); g.fill(); }
  g.fillStyle = "#f7f1e1"; g.fillRect(0, 0, 512, 14);
});
const roseTex = () => ctex("rose", 256, 256, (g) => {
  g.fillStyle = "#c9b79c"; g.fillRect(0, 0, 256, 256);
  g.fillStyle = "#2c3a6b"; g.beginPath(); g.arc(128, 128, 96, 0, 7); g.fill();
  g.strokeStyle = "#e9dcc0"; g.lineWidth = 7;
  for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + 96 * Math.cos(a), 128 + 96 * Math.sin(a)); g.stroke(); }
  g.beginPath(); g.arc(128, 128, 30, 0, 7); g.stroke(); g.beginPath(); g.arc(128, 128, 96, 0, 7); g.stroke();
});

// ---------------- people ----------------
const DANCE_COATS = ["#3f6fb5", "#8c3b4a", "#5d7a3a", "#b5653f", "#2f5f6a", "#7b5ac9", "#a8823a"];
const dancerOutfit = (i: number): Outfit => {
  const o = townsfolk(i);
  o.jacket = DANCE_COATS[i % 7]; o.skin = SKINS[(i * 3) % 4];
  if (i % 2) { o.hat = i % 4 === 1 ? "bonnet" : "hair"; o.hair = ["#5a3b2a", "#2a201a", "#a0652f"][i % 3]; o.dress = ["#d9a441", "#c25a7a", "#5a8fc2", "#e6dccd"][i % 4]; }
  else { o.hat = i % 6 === 0 ? "tophat" : i % 6 === 2 ? "cap" : "hair"; o.cap = "#6a4a3a"; o.hair = ["#5a3b2a", "#2a201a"][i % 2]; }
  return o;
};
const WOMAN: Outfit = { jacket: "#c25a3a", pants: "#3b3f52", boots: "#4a3426", skin: SKINS[0], hat: "bonnet", dress: "#e6c35a" };
const DOCTOR = (v: number): Outfit => ({ jacket: "#2b2533", pants: "#2b2533", boots: INK, hat: "tophat", skin: SKINS[v ? 2 : 1], moustache: v ? "#d9d3c8" : "#3a2a20", build: v ? "stout" : "adult", buttons: "#c9b36a" });
const PIPER = (v: number): Outfit => ({ jacket: v ? "#2f6a43" : "#c8323a", pants: "#3b3f52", boots: "#4a3426", hat: "cap", cap: v ? "#c8323a" : "#2f6a43", skin: SKINS[v + 1] });
const DRUMMER = (v: number): Outfit => ({ jacket: v ? "#f3d35a" : "#3f6fb5", pants: "#3b3f52", boots: "#4a3426", hat: "hair", hair: "#5a3b2a", skin: SKINS[(v * 3) % 4] });

const q8 = (x: number) => Math.round((((x % 1) + 1) % 1) * 8) / 8;
const q = (v: number, n = 40) => Math.round(v * n) / n;
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];
type P = { key: string; draw: (p: Pen) => void; x: number; y: number; z: number; roll?: number; size: [number, number, number]; mirror?: boolean };
type F = { key: string; cw: number; ch: number; draw: (p: Pen) => void; x: number; y: number; z: number; w: number; h: number; flat?: boolean; rot?: number };

export class DanceWorld {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private sunDisc: THREE.Sprite;
  private clouds: THREE.Mesh[] = [];
  private cloudMaps: Record<"day" | "golden", THREE.Texture[]>;
  private stage = new THREE.Group();
  private frustum = new THREE.Frustum(); private m4 = new THREE.Matrix4(); private sph = new THREE.Sphere(); private v = new THREE.Vector3();
  private sunCache = new Map<number, THREE.Vector3>();

  constructor() {
    const R = this.root;
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el)); c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el)); c = mix(c, c4, smoothstep(e.z, e.w, el)); gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK); R.add(this.sky);
    this.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(6.0, 4.4, 2.4), fog: false, depthWrite: false }));
    this.sunDisc.frustumCulled = false; this.sunDisc.layers.set(NOINK); R.add(this.sunDisc);
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6); this.sun.castShadow = true; this.sun.shadow.mapSize.set(4096, 4096);
    R.add(this.hemi, this.sun, this.sun.target);
    this.cloudMaps = { day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)), golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)) };
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.3, d = 620 + (i % 3) * 60, w = 130 + (i % 4) * 30;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      m.position.set(Math.cos(a) * d, 120 + (i % 4) * 38, Math.sin(a) * d); m.scale.set(w, w / 2, 1); m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }

    // ---- ground ----
    const b = new Batch();
    const cob = lam("cobbleHD", () => ({ map: cobbleHD() })), gr = lam("grassHD", () => ({ map: grassHD() }));
    b.add(plane(-60, 60, -60, 60, D0, 30, 30), cob);
    for (const [x0, x1, z0, z1] of [[-900, -60, -900, 900], [60, 900, -900, 900], [-60, 60, -900, -60], [-60, 60, 60, 900]] as const)
      b.add(plane(x0, x1, z0, z1, D0 - 0.01, (x1 - x0) / 4, (z1 - z0) / 4), gr);

    // far houses: painted windows only (no 3D sills / lintels whose ink lines would flicker)
    const lens: V3[] = []; for (const sh of SHOTS) for (let f = sh.a; f < sh.b; f += 10) lens.push(camAt(sh.id, f).pos);
    setDetailFilter(detailFromCameras(lens, 15));
    // ---- houses round the square (fronts face in), streets left open at the corners and mid-sides ----
    const ring = (from: number, to: number, place: (c: number, w: number, h: number, si: number) => void, seed: number) => {
      let c = from, k = 0;
      while (c < to) {
        const w = [7, 9, 8][(k + seed) % 3], h = [8.4, 9.8, 11.2][(k * 2 + seed) % 3];
        if (c + w > to) break;
        place(c + w / 2, w, h, (k * 3 + seed) % 8); c += w + 0.2; k++;
      }
    };
    ring(-27, -3, (c, w, h, si) => house(b, c, -24, 0, w, 8, h, si), 1);                      // north row, west half
    ring(3, 27, (c, w, h, si) => house(b, c, -24, 0, w, 8, h, si), 2);                        // north row, east half
    ring(-27, 27, (c, w, h, si) => house(b, c, 26, Math.PI, w, 8, h, si), 3);                 // south row
    ring(-20, 22, (c, w, h, si) => house(b, -24, c, Math.PI / 2, w, 8, h, si), 4);            // west row
    ring(-20, 22, (c, w, h, si) => house(b, 24, c, -Math.PI / 2, w, 8, h, si), 5);            // east row
    // second ring behind (roof line depth)
    ring(-60, 60, (c, w, h, si) => house(b, c, -36, 0, w, 8, h + 1.4, si), 6);
    ring(-40, 40, (c, w, h, si) => house(b, c, 40, Math.PI, w, 8, h, si), 7);

    // ---- cathedral (north, behind the rows): nave, west front, rose window, the single north tower + spire ----
    const st = lam("cathStone", () => ({ map: stoneHD("cathHD", ["#d9a7a0", "#cf9c94", "#e0b1a8", "#c8938c"], "#9e6f6a") })); // Vosges pink sandstone
    const sl = lam("cathRoof", () => ({ map: roofHD("#8f97a8", true), side: THREE.DoubleSide }));
    const CZ = -62;
    b.add(boxGeo(V(-9, D0, CZ - 50), V(9, D0 + 24, CZ), 6), st);                                     // nave
    b.add(quad(V(-9.4, D0 + 23.6, CZ - 50), V(-9.4, D0 + 23.6, CZ + 0.4), V(0, D0 + 33, CZ + 0.4), V(0, D0 + 33, CZ - 50), 12, 3), sl);
    b.add(quad(V(9.4, D0 + 23.6, CZ + 0.4), V(9.4, D0 + 23.6, CZ - 50), V(0, D0 + 33, CZ - 50), V(0, D0 + 33, CZ + 0.4), 12, 3), sl);
    b.add(boxGeo(V(-14, D0, CZ - 6), V(14, D0 + 40, CZ + 2), 6), st);                                // west front
    b.add(quad(V(-4, D0 + 22, CZ + 2.05), V(4, D0 + 22, CZ + 2.05), V(4, D0 + 30, CZ + 2.05), V(-4, D0 + 30, CZ + 2.05)), lam("rose", () => ({ map: roseTex() })));
    for (const x of [-11, -5.5, 5.5, 11]) b.add(boxGeo(V(x - 0.8, D0, CZ + 2), V(x + 0.8, D0 + 40, CZ + 3), 4), st);  // buttresses
    b.add(boxGeo(V(-14, D0 + 40, CZ - 6), V(-2, D0 + 62, CZ + 2), 4), st);                           // north tower (south never built)
    b.add(boxGeo(V(-12.5, D0 + 62, CZ - 4.5), V(-3.5, D0 + 70, CZ + 0.5), 4), st);
    const spire = new THREE.ConeGeometry(4.8, 26, 8, 1); b.add(spire, st, new THREE.Matrix4().makeTranslation(-8, D0 + 83, CZ - 2));
    b.add(new THREE.CylinderGeometry(0.25, 0.25, 4, 6), st, new THREE.Matrix4().makeTranslation(-8, D0 + 98, CZ - 2));

    // ---- hills ----
    const hill = new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2);
    const hm = [lam("hillA", () => ({ color: "#78b257" })), lam("hillB", () => ({ color: "#6aa24e" })), lam("hillC", () => ({ color: "#8bbf63" }))];
    ([[-360, 250, 190, 52, 120], [140, 380, 240, 64, 140], [430, 150, 170, 48, 130], [-440, -130, 190, 44, 150], [-90, -390, 250, 58, 140],
      [320, -330, 210, 54, 130], [520, -60, 160, 40, 120], [-560, 60, 200, 46, 140]] as const).forEach(([x, z, sx, sy, sz], i) =>
      b.add(hill, hm[i % 3], new THREE.Matrix4().compose(V(x, D0 - 2, z), new THREE.Quaternion(), V(sx, sy, sz))));
    setDetailFilter(null);
    b.build(R);

    // ---- the stage (toggled per shot) ----
    const sb = new Batch();
    const pl = lam("planksHD", () => ({ map: rep(planksHD(), 0.5, 0.5) })), bm = lam("beamHD", () => ({ map: beamHD() }));
    sb.add(boxGeo(V(-4, D0 + 0.95, -11.5), V(4, D0 + 1.1, -6.5), 1), pl);
    for (const x of [-3.8, -1.3, 1.3, 3.8]) for (const z of [-11.3, -6.7]) sb.add(boxGeo(V(x - 0.15, D0, z - 0.15), V(x + 0.15, D0 + 0.95, z + 0.15)), bm);
    sb.add(boxGeo(V(-4, D0 + 0.55, -6.6), V(4, D0 + 0.95, -6.45)), bm);
    for (const x of [-3.9, 3.9]) sb.add(boxGeo(V(x - 0.12, D0 + 1.1, -11.4), V(x + 0.12, D0 + 4.6, -11.16)), bm);
    sb.add(boxGeo(V(-4.1, D0 + 4.4, -11.4), V(4.1, D0 + 4.6, -11.16)), bm);
    sb.build(this.stage);
    const ban = new THREE.Mesh(new THREE.PlaneGeometry(7.8, 1.0), lam("banner", () => ({ map: bannerTex(), side: THREE.DoubleSide })));
    ban.position.set(0, D0 + 3.9, -11.2); this.stage.add(ban);
    this.stage.traverse((o) => { o.castShadow = true; o.receiveShadow = true; });
    R.add(this.stage);
  }

  private shotSun(s: ShotDef) {
    let v = this.sunCache.get(s.id); if (v) return v;
    const L = LIGHTS[s.light];
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) { const c = camAt(s.id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1; fx += x / n; fz += z / n; }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(s.light === "golden" ? 35 : L.az), el = THREE.MathUtils.degToRad(s.light === "golden" ? 10 : L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(s.id, v); return v;
  }
  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const s = SHOTS.find((x) => f >= x.a && f < x.b) ?? SHOTS[SHOTS.length - 1], id = s.id, t = f / FPS, L = LIGHTS[s.light], K = LOOK[s.light];
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.2; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    cam.layers.enable(NOINK);
    const focus = V(...c.look), dist = cam.position.distanceTo(focus), sunDir = this.shotSun(s);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    let Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 12, 95); if (s.light === "golden") Rr = Math.max(Rr, 30);
    this.sun.position.copy(focus).addScaledVector(sunDir, 220); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera; sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad; CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg)); su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar; scene.fog = this.fog; scene.background = null;
    this.sunDisc.visible = s.light === "golden";
    this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 900); this.sunDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.7)));
    for (let i = 0; i < this.clouds.length; i++) { const m = this.clouds[i]; m.lookAt(cam.position.x, m.position.y, cam.position.z); (m.material as THREE.MeshBasicMaterial).map = this.cloudMaps[s.light][i % 4]; }
    this.stage.visible = s.stage;

    // ---- cast ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const sx = sunDir.dot(right), light = Math.round(Math.atan2(-sunDir.y, sx) / (Math.PI / 4)) * (Math.PI / 4);
    const places: P[] = [], fxs: F[] = [];
    const person = (key: string, o: Outfit, x: number, y: number, z: number, fo: FrontOpts, roll = 0, seed = 1) => {
      const d = cam.position.distanceTo(this.v.set(x, y + 1.2, z));
      const [w, h, k] = tier(d), f2: FrontOpts = { ...fo, light, seed };
      places.push({ key: `${key}|${JSON.stringify(f2, (_k, v) => (typeof v === "number" ? q(v) : v))}`, draw: (p) => bodyFront(p, o, f2), x, y, z, roll, size: [w, h, k] });
      const cc = "#9a9ab4";
      fxs.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x, y: y + 0.022, z, w: 0.6, h: 0.45, flat: true });
    };
    const blinkOf = (i: number) => (Math.round(t * FPS + hh(i, 9) * 90) % 97 < 4 ? 1 : 0);
    const dancer = (i: number, pos: V3, expr: Expr, energy = 1, mode: FrontOpts["mode"] = "march") => {
      if (!(i === 0 && (s.cast === "alone" || s.cast === "close")) && Math.hypot(cam.position.x - pos[0], cam.position.z - pos[2]) < 2.6) return; // never block the lens
      const rate = 1.6 + hh(i, 3) * 0.9, ph = q8(t * rate + hh(i, 4));
      const sway = Math.sin(2 * Math.PI * (t * rate * 0.5 + hh(i, 5)));
      const fo: FrontOpts = mode === "fall" ? { mode, expr } : { mode, phase: ph, expr, lift: 70 + 50 * energy, tilt: Math.round(sway * 4) / 4 * 0.18 * energy,
        headTilt: Math.round(-sway * 4) / 4 * 0.15, wave: i % 3 === 0 ? q8(t * rate) : undefined, blink: blinkOf(i) };
      person(`d${i % 14}`, i === 0 ? WOMAN : dancerOutfit(i), pos[0], pos[1], pos[2], fo, mode === "fall" ? 0 : Math.round(sway * 4) / 4 * 0.07 * energy, (i % 7) + 1);
    };
    const crowd = (n: number, exprs: Expr[], from = 0) => { for (let i = from; i < Math.min(n, SPOTS.length); i++) dancer(i, SPOTS[i], exprs[i % exprs.length], 0.7 + 0.3 * hh(i, 6)); };
    const band = (notes: boolean) => {
      const bt = t * 2.2; // ~132 bpm drumming
      for (const [v, x] of [[0, -2.6], [1, 2.6]] as const) {
        person(`drum${v}`, DRUMMER(v), x, D0 + 1.1, -9.4, { mode: "stand", expr: "grin", wave: q8(bt + v * 0.5), blink: blinkOf(70 + v) }, 0, 3 + v);
        fxs.push({ key: "drum", cw: 260, ch: 230, draw: (p) => fxDrum(p), x: x + 0.05, y: D0 + 1.1 + 0.75, z: -9.0, w: 0.75, h: 0.66 });
      }
      for (const [v, x] of [[0, -0.9], [1, 0.9]] as const) person(`pipe${v}`, PIPER(v), x, D0 + 1.1, -10.0, { mode: "stand", expr: "whistle", headTilt: 0.08 * Math.sin(t * 3 + v), blink: blinkOf(80 + v) }, 0, 5 + v);
      if (notes) for (let k = 0; k < 6; k++) {
        const u = (t * 0.45 + k / 6) % 1, x0 = (k % 2 ? 0.9 : -0.9) + Math.sin(u * 6 + k) * 0.6;
        fxs.push({ key: `note${k % 2}`, cw: 220, ch: 260, draw: (p) => fxNote(p, k % 2, "#1f2a44"), x: x0 + u * (k % 2 ? 1.5 : -1.5), y: D0 + 3.0 + u * 2.6, z: -9.8, w: 0.45 * (1 - u * 0.4), h: 0.53 * (1 - u * 0.4), rot: Math.sin(u * 5 + k) * 0.3 });
      }
    };
    const dazed: Expr[] = ["dazed", "pained", "nervous", "dazed", "shock"];
    switch (s.cast) {
      case "band": case "loop": band(true); crowd(40, dazed); break;
      case "alone": dancer(0, SPOTS[0], f < 260 ? "neutral" : "dazed", smooth((f - 215) / 40)); break;
      case "close": dancer(0, SPOTS[0], "pained", 1); break;
      case "join": crowd(1 + Math.floor(44 * smooth((f - 400) / 120)), dazed); break;
      case "fall": {
        const falls: Record<number, number> = { 2: 540, 5: 556, 8: 566, 1: 572 };
        for (let i = 0; i < 30; i++) dancer(i, SPOTS[i], dazed[i % 5], 0.8, falls[i] !== undefined && f >= falls[i] ? "fall" : "march");
        break;
      }
      case "doctors": {
        crowd(30, dazed);
        person("doc0", DOCTOR(0), 6.2, D0, 6.4, { mode: "stand", expr: f < 645 ? "stern" : "grin", look: -0.4, blink: blinkOf(90) }, 0, 2);
        person("doc1", DOCTOR(1), 5.0, D0, 5.7, { mode: "stand", expr: "stern", look: 0.3, wave: f > 650 ? q8(t * 2) : undefined, blink: blinkOf(91) }, 0, 6);
        break;
      }
      case "market": band(true); crowd(60, dazed); break;
      case "shock": band(false); crowd(50, ["shock", "dazed", "pained"]); break;
      case "starve": for (let i = 0; i < 6; i++) person(`st${i}`, dancerOutfit(i + 20), -15 - (i % 3) * 1.6 + hh(i, 7), D0, -2 + (i >> 1) * 2.2 + hh(i, 8), { mode: "stand", expr: i % 2 ? "pained" : "nervous", look: 0.3, blink: blinkOf(100 + i) }, 0, i + 1); break;
      case "fear": crowd(Math.round(24 + 60 * smooth((f - 1150) / 140)), dazed); break;
      case "march": for (let i = 0; i < 24; i++) {
        const u = (f - 1314) / FPS, x = -1.6 + (i % 3) * 1.6 + (hh(i, 7) - 0.5) * 0.4, z = 1 + (i / 3 | 0) * 1.6 - u * 1.0;
        person(`m${i % 10}`, dancerOutfit(i), x, D0, z, { mode: "stroll", phase: q8(u * 1.0 + (i % 2) * 0.5), expr: i % 3 ? "dazed" : "relief", blink: blinkOf(i) }, 0, (i % 7) + 1);
      } break;
      default: break;
    }

    // ---- bind cards ----
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let ai = 0; const used: Actor[] = [];
    for (const p of places) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1, p.z), 3.5))) continue;
      const a = this.actor(ai++), [w, h, k] = p.size;
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true; a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set(1, 1, 1); a.mesh.castShadow = L.actorShadow; used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0; const fused: Fx[] = [];
    for (const p of fxs) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const e = this.fx(fi++);
      e.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw); e.use(false); e.mesh.visible = true; e.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0); else { e.mesh.quaternion.copy(cam.quaternion); e.mesh.rotateZ(p.rot ?? 0); }
      e.mesh.scale.set(p.w, p.h, 1); fused.push(e);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const e of fused) e.bind();
    return focus;
  }
}
