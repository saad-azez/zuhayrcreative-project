"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { sceneDprCap } from "@/app/lib/device";
import { tuneRendererForProduction } from "@/app/lib/threeRenderer";

/**
 * The desk under the brief (draft, 26 Nov): a black lacquer desk seen from
 * above, the studio's stationery scattered on it (letterhead, envelopes with
 * a wax seal, cards, a folio, a print, a chrome pen), and paper planes that
 * glide in and land among it as the pointer comes near. When the brief is
 * sent, every plane takes off together.
 *
 * Cost: ~30 small meshes. The shadow map is drawn once (nothing that casts
 * moves; the planes carry soft blob shadows instead), the loop is on demand,
 * and it only runs while a plane is in the air or the camera is easing.
 */

const CREAM = "#efe9de";
const INK = "#0d0b0b";
const RED = "#dc143c";
const ADDRESS = ["Unit 2904-05, 29/F,", "Universal Trade Centre,", "3 Arbuthnot Road, Hong Kong"];

/* ── Stationery artwork, drawn once onto canvases ───────────────────────── */

const loadImage = (src: string) =>
  new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });

function sheet(w: number, h: number, base: string, grain = 0.05) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  g.fillStyle = base;
  g.fillRect(0, 0, w, h);
  // Paper tooth: sparse light and dark flecks.
  const n = Math.round((w * h) / 90);
  for (let i = 0; i < n; i++) {
    g.fillStyle = Math.random() > 0.5 ? `rgba(255,255,255,${grain})` : `rgba(0,0,0,${grain})`;
    g.fillRect(Math.random() * w, Math.random() * h, 1.4, 1.4);
  }
  return { c, g };
}

const mono = (px: number) => `500 ${px}px ui-monospace, "SF Mono", Menlo, monospace`;

function spaced(g: CanvasRenderingContext2D, text: string, x: number, y: number, gap: number) {
  let cx = x;
  for (const ch of text) {
    g.fillText(ch, cx, y);
    cx += g.measureText(ch).width + gap;
  }
}

type Art = Record<
  "letterDark" | "letterCream" | "envBack" | "envFront" | "envDark" | "cardDark" | "cardCream" | "crimson" | "print" | "folio" | "blob" | "soft",
  THREE.Texture
>;

async function drawArt(): Promise<Art> {
  const [word, mark, photo] = await Promise.all([
    loadImage("/shop/brand/zc-wordmark.webp"),
    loadImage("/shop/brand/zc-mark.webp"),
    loadImage("/contact/print.jpg"),
  ]);
  const frame = () => new Promise((r) => requestAnimationFrame(r));
  const out: Partial<Art> = {};
  const tex = (c: HTMLCanvasElement) => {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  };

  // Black letterhead: the wordmark in colour, a short note in white.
  {
    const { c, g } = sheet(724, 1024, "#0e0c0c", 0.035);
    if (word) g.drawImage(word, 56, 60, 300, (300 * word.height) / word.width);
    g.fillStyle = "rgba(255,255,255,0.5)";
    g.font = mono(13);
    spaced(g, "ZUHAYR CREATIVE  ·  HONG KONG", 56, 196, 3);
    g.fillStyle = "rgba(255,255,255,0.14)";
    g.fillRect(56, 222, 612, 1);
    g.fillStyle = "#f4f1ec";
    g.font = `600 38px Georgia, "Times New Roman", serif`;
    g.fillText("Let's build something", 56, 320);
    g.fillStyle = RED;
    g.fillText("remarkable.", 56, 368);
    g.fillStyle = "rgba(255,255,255,0.42)";
    for (let i = 0; i < 9; i++) g.fillRect(56, 440 + i * 30, i % 4 === 3 ? 320 : 612 - ((i * 53) % 120), 2);
    g.fillStyle = "rgba(255,255,255,0.5)";
    g.font = mono(12);
    ADDRESS.forEach((l, i) => g.fillText(l, 56, 900 + i * 22));
    g.fillStyle = RED;
    g.fillRect(0, 1016, 724, 8);
    out.letterDark = tex(c);
  }
  await frame();

  // Cream letterhead: the mark, typed lines, a signature rule.
  {
    const { c, g } = sheet(724, 1024, CREAM);
    if (mark) {
      g.globalCompositeOperation = "multiply";
      g.drawImage(mark, 40, 36, 150, 150);
      g.globalCompositeOperation = "source-over";
    }
    g.fillStyle = INK;
    g.font = mono(13);
    spaced(g, "BRIEF", 562, 96, 6);
    g.fillStyle = "rgba(13,11,11,0.5)";
    g.font = mono(11);
    spaced(g, "NO. 0412", 562, 122, 3);
    g.fillStyle = "rgba(13,11,11,0.25)";
    g.fillRect(56, 214, 612, 1);
    g.fillStyle = "rgba(13,11,11,0.62)";
    for (let i = 0; i < 14; i++) g.fillRect(56, 270 + i * 32, i % 5 === 4 ? 260 : 612 - ((i * 37) % 150), 2);
    g.fillStyle = RED;
    g.fillRect(56, 800, 150, 2);
    g.fillStyle = "rgba(13,11,11,0.5)";
    g.font = mono(12);
    ADDRESS.forEach((l, i) => g.fillText(l, 56, 900 + i * 22));
    out.letterCream = tex(c);
  }
  await frame();

  // Cream envelope, back: the flap's folds as soft shading.
  {
    const { c, g } = sheet(1024, 700, CREAM);
    const fold = (pts: number[][], a: number) => {
      const grd = g.createLinearGradient(pts[0][0], pts[0][1], pts[2][0], pts[2][1]);
      grd.addColorStop(0, `rgba(0,0,0,${a})`);
      grd.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = grd;
      g.beginPath();
      pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.closePath();
      g.fill();
    };
    fold([[0, 700], [512, 330], [1024, 700]], 0.07);
    fold([[0, 0], [512, 400], [1024, 0]], 0.1);
    g.strokeStyle = "rgba(0,0,0,0.16)";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(512, 400);
    g.lineTo(1024, 0);
    g.stroke();
    out.envBack = tex(c);
  }
  await frame();

  // Cream envelope, front: the address typed, a crimson stamp.
  {
    const { c, g } = sheet(1024, 700, CREAM);
    g.fillStyle = "rgba(13,11,11,0.78)";
    g.font = mono(24);
    ["Zuhayr Creative", ...ADDRESS].forEach((l, i) => g.fillText(l, 330, 330 + i * 40));
    g.fillStyle = RED;
    g.fillRect(820, 60, 140, 170);
    g.strokeStyle = CREAM;
    g.setLineDash([6, 8]);
    g.lineWidth = 6;
    g.strokeRect(820, 60, 140, 170);
    g.setLineDash([]);
    if (mark) {
      g.globalCompositeOperation = "screen";
      g.globalAlpha = 0.9;
      g.drawImage(mark, 840, 92, 100, 100);
      g.globalAlpha = 1;
      g.globalCompositeOperation = "source-over";
    }
    out.envFront = tex(c);
  }
  await frame();

  // Black envelope with a crimson lining showing at the open flap.
  {
    const { c, g } = sheet(1024, 700, "#0f0c0d", 0.035);
    g.fillStyle = "#8f0c26";
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(512, 380);
    g.lineTo(1024, 0);
    g.closePath();
    g.fill();
    const grd = g.createLinearGradient(0, 0, 0, 380);
    grd.addColorStop(0, "rgba(0,0,0,0.45)");
    grd.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, 1024, 380);
    g.strokeStyle = "rgba(255,255,255,0.1)";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(0, 700);
    g.lineTo(512, 360);
    g.lineTo(1024, 700);
    g.stroke();
    out.envDark = tex(c);
  }
  await frame();

  // Cards.
  {
    const { c, g } = sheet(880, 520, "#0c0a0a", 0.03);
    if (word) g.drawImage(word, 190, 150, 500, (500 * word.height) / word.width);
    g.fillStyle = "rgba(255,255,255,0.45)";
    g.font = mono(16);
    spaced(g, "INQUIRY@ZUHAYRCREATIVE.ORG", 226, 400, 4);
    out.cardDark = tex(c);
  }
  {
    const { c, g } = sheet(880, 520, CREAM);
    if (mark) {
      g.globalCompositeOperation = "multiply";
      g.drawImage(mark, 60, 60, 150, 150);
      g.globalCompositeOperation = "source-over";
    }
    g.fillStyle = INK;
    g.font = mono(20);
    spaced(g, "ZUHAYR CREATIVE", 60, 380, 6);
    g.fillStyle = "rgba(13,11,11,0.55)";
    g.font = mono(15);
    spaced(g, "A DESIGN-LED COLLECTIVE", 60, 420, 4);
    g.fillStyle = RED;
    g.fillRect(0, 508, 880, 12);
    out.cardCream = tex(c);
  }
  await frame();

  // A crimson sheet, a photographic print, the folio's cover.
  {
    const { c, g } = sheet(724, 1024, "#8f0c26", 0.04);
    g.fillStyle = "rgba(255,255,255,0.85)";
    g.font = mono(13);
    spaced(g, "ZC  /  2026", 56, 96, 5);
    out.crimson = tex(c);
  }
  {
    const { c, g } = sheet(800, 1000, "#f6f3ee", 0.02);
    if (photo) g.drawImage(photo, 44, 44, 712, 890);
    g.fillStyle = "rgba(13,11,11,0.6)";
    g.font = mono(13);
    spaced(g, "MODEL STUDY  ·  01", 44, 972, 4);
    out.print = tex(c);
  }
  {
    const { c, g } = sheet(724, 1024, "#0a0808", 0.06);
    g.fillStyle = "rgba(255,255,255,0.1)";
    g.font = mono(15);
    spaced(g, "BRIEFS", 300, 520, 12);
    g.fillStyle = RED;
    g.fillRect(610, 0, 22, 1024);
    out.folio = tex(c);
  }
  // Soft round shadow for the planes.
  {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d")!;
    const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, "rgba(0,0,0,0.75)");
    grd.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, 128, 128);
    out.blob = new THREE.CanvasTexture(c);
  }
  // Soft rectangular shadow for the stationery.
  {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d")!;
    g.filter = "blur(9px)";
    g.fillStyle = "#000";
    g.fillRect(20, 20, 88, 88);
    out.soft = new THREE.CanvasTexture(c);
  }
  return out as Art;
}

/* ── The scatter: [art, width, depth, thickness, x, z, turn°] ───────────── */

type Piece = { art: keyof Art; w: number; d: number; t: number; x: number; z: number; r: number; gloss?: boolean };

const A4: [number, number] = [0.21, 0.297];
const ENV: [number, number] = [0.235, 0.16];
const CARD: [number, number] = [0.09, 0.055];

const PIECES: Piece[] = [
  // Left of the brief.
  { art: "letterCream", w: A4[0], d: A4[1], t: 0.0012, x: -0.47, z: -0.04, r: 14 },
  { art: "crimson", w: A4[0], d: A4[1], t: 0.0012, x: -0.6, z: 0.05, r: -18 },
  { art: "envBack", w: ENV[0], d: ENV[1], t: 0.004, x: -0.36, z: 0.12, r: -9 },
  { art: "print", w: 0.16, d: 0.2, t: 0.0016, x: -0.6, z: -0.17, r: 9, gloss: true },
  { art: "cardDark", w: CARD[0], d: CARD[1], t: 0.0016, x: -0.33, z: -0.12, r: 24, gloss: true },
  { art: "cardCream", w: CARD[0], d: CARD[1], t: 0.0016, x: -0.3, z: -0.085, r: 6 },
  { art: "envDark", w: ENV[0], d: ENV[1], t: 0.004, x: -0.54, z: 0.24, r: 28 },
  // Right of the brief.
  { art: "letterDark", w: A4[0], d: A4[1], t: 0.0012, x: 0.46, z: -0.02, r: -11 },
  { art: "envFront", w: ENV[0], d: ENV[1], t: 0.004, x: 0.59, z: 0.13, r: 16 },
  { art: "letterCream", w: A4[0], d: A4[1], t: 0.0012, x: 0.62, z: -0.14, r: 21 },
  { art: "cardCream", w: CARD[0], d: CARD[1], t: 0.0016, x: 0.34, z: 0.16, r: -31 },
  { art: "cardDark", w: CARD[0], d: CARD[1], t: 0.0016, x: 0.38, z: 0.2, r: -12, gloss: true },
  { art: "envDark", w: ENV[0], d: ENV[1], t: 0.004, x: 0.38, z: -0.2, r: -24 },
  // Tucked under the brief itself, so it reads as lifted off the pile.
  { art: "folio", w: 0.23, d: 0.31, t: 0.014, x: 0.02, z: 0.02, r: -3 },
  { art: "letterCream", w: A4[0], d: A4[1], t: 0.0012, x: -0.14, z: 0.06, r: -7 },
  { art: "letterDark", w: A4[0], d: A4[1], t: 0.0012, x: 0.17, z: -0.05, r: 8 },
];

/* ── What the lacquer and the chrome reflect: a dark studio, three lights ── */

function studio() {
  const room = new THREE.Scene();
  room.background = new THREE.Color("#040203");
  const panel = (color: string, power: number, w: number, h: number, at: [number, number, number]) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }),
    );
    m.position.set(...at);
    m.lookAt(0, 0, 0);
    room.add(m);
  };
  panel("#fff1e0", 9, 3, 1.4, [-2.6, 4, 1.6]); // the key softbox
  panel("#ffffff", 3.5, 7, 0.4, [0, 3.2, -4.5]); // a long strip behind
  panel("#dc143c", 4, 2, 3, [4.6, 1.4, -1.2]); // a crimson wall
  return room;
}

/* ── Paper planes ───────────────────────────────────────────────────────── */

const PLANES = 6;

function planeGeometry() {
  const nose = [0, 0, -0.07];
  const tipL = [-0.046, 0.013, 0.05];
  const tipR = [0.046, 0.013, 0.05];
  const crL = [-0.005, 0.013, 0.05];
  const crR = [0.005, 0.013, 0.05];
  const keel = [0, -0.012, 0.05];
  const tris = [nose, tipL, crL, nose, crR, tipR, nose, crL, keel, nose, keel, crR].flat();
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(tris, 3));
  geo.computeVertexNormals();
  return geo;
}

type Flight = {
  state: "away" | "in" | "landed" | "out";
  t: number;
  dur: number;
  a: THREE.Vector3;
  b: THREE.Vector3;
  c: THREE.Vector3;
  d: THREE.Vector3;
  yaw: number;
  born: number;
};

const bez = (o: THREE.Vector3, f: Flight, t: number) => {
  const u = 1 - t;
  return o
    .set(0, 0, 0)
    .addScaledVector(f.a, u * u * u)
    .addScaledVector(f.b, 3 * u * u * t)
    .addScaledVector(f.c, 3 * u * t * t)
    .addScaledVector(f.d, t * t * t);
};

function Scene({ art, flock, onReady }: { art: Art; flock: number; onReady: () => void }) {
  const { gl, invalidate, size } = useThree();
  const planes = useRef<(THREE.Group | null)[]>([]);
  const blobs = useRef<(THREE.Mesh | null)[]>([]);
  const flights = useRef<Flight[]>(
    Array.from({ length: PLANES }, () => ({
      state: "away" as const,
      t: 0,
      dur: 1,
      a: new THREE.Vector3(),
      b: new THREE.Vector3(),
      c: new THREE.Vector3(),
      d: new THREE.Vector3(),
      yaw: 0,
      born: 0,
    })),
  );
  const pointer = useRef({ x: 0, y: 0, tx: 0, ty: 0, last: 0, desk: new THREE.Vector3(), has: false });
  const geo = useMemo(() => planeGeometry(), []);
  const scratch = useRef({ p: new THREE.Vector3(), ndc: new THREE.Vector2(), ray: new THREE.Raycaster(), m: new THREE.Matrix4(), fit: 0 });
  // The layout was composed for a wide band; narrower canvases draw it smaller.
  const fit = Math.min(1, Math.max(0.5, size.width / size.height / 2.05));

  // First frames: compile, upload, draw the shadows once, then show.
  useEffect(() => {
    invalidate();
    const id = requestAnimationFrame(() => {
      invalidate();
      onReady();
    });
    return () => cancelAnimationFrame(id);
  }, [invalidate, onReady]);

  const launch = (i: number, to: THREE.Vector3, now: number) => {
    const f = flights.current[i];
    const side = Math.random() > 0.5 ? 1 : -1;
    f.a.set(side * (0.9 + Math.random() * 0.3), 0.5 + Math.random() * 0.25, -0.9 - Math.random() * 0.3);
    f.d.set(to.x, 0.02, to.z);
    f.b.set(f.a.x * 0.35, 0.42, f.a.z * 0.2 + 0.25);
    f.c.set(f.d.x - side * 0.22, 0.09, f.d.z + 0.2);
    f.t = 0;
    f.dur = 1.9 + Math.random() * 0.7;
    f.state = "in";
    f.born = now;
    invalidate();
  };
  const leave = (i: number, now: number, delay = 0) => {
    const f = flights.current[i];
    if (f.state !== "landed") return;
    const g = planes.current[i];
    if (!g) return;
    f.a.copy(g.position);
    const dir = Math.random() > 0.5 ? 1 : -1;
    f.d.set(dir * (0.7 + Math.random() * 0.5), 0.7 + Math.random() * 0.3, -1.3);
    f.b.set(f.a.x + Math.sin(f.yaw) * -0.2, 0.06, f.a.z - 0.22);
    f.c.set(f.d.x * 0.6, 0.45, -0.6);
    f.t = -delay;
    f.dur = 1.7;
    f.state = "out";
    f.born = now;
    invalidate();
  };

  // Planes follow the pointer in: each move near the desk sends one to land
  // where the pointer is, and the oldest gives up its place when all are down.
  useEffect(() => {
    const el = gl.domElement;
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const p = pointer.current;
      p.tx = ((e.clientX - r.left) / r.width) * 2 - 1;
      p.ty = -(((e.clientY - r.top) / r.height) * 2 - 1);
      p.has = Math.abs(p.tx) <= 1.05 && Math.abs(p.ty) <= 1.15;
      invalidate();
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [gl, invalidate]);

  // The envelope the brief is mailed in: waits under the sheet, takes it in,
  // is sealed, and is tossed onto the pile on the right.
  const mail = useRef<THREE.Group>(null);
  const mailSeal = useRef<THREE.Mesh>(null);
  const mailShadow = useRef<THREE.Mesh>(null);
  const mailAt = useRef(-1); // when this send began (ms); -1: none yet

  // The send: the envelope goes, and every plane on the desk takes off, one
  // after another.
  useEffect(() => {
    if (!flock) return;
    const now = performance.now();
    mailAt.current = now;
    invalidate();
    flights.current.forEach((f, i) => leave(i, now, 1.0 + i * 0.12));
    // leave() reads refs only; safe to call from the effect.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flock]);

  useFrame((state, dt) => {
    const now = performance.now();
    const p = pointer.current;
    const tmp = scratch.current;
    const camera = state.camera;
    let busy = false;

    // A resize changes the fit, and with it where the shadows fall.
    if (tmp.fit !== fit) {
      tmp.fit = fit;
      state.gl.shadowMap.needsUpdate = true;
    }

    // Camera: a small drift with the pointer.
    p.x += (p.tx - p.x) * Math.min(1, dt * 3);
    p.y += (p.ty - p.y) * Math.min(1, dt * 3);
    if (Math.abs(p.tx - p.x) + Math.abs(p.ty - p.y) > 0.002) busy = true;
    camera.position.set(p.x * 0.035, 1.16 + p.y * 0.012, 0.82);
    camera.lookAt(p.x * 0.01, 0, 0);

    // Where the pointer falls on the desk.
    if (p.has && now - p.last > 1100) {
      tmp.ray.setFromCamera(tmp.ndc.set(p.tx, p.ty), camera);
      const o = tmp.ray.ray.origin;
      const d = tmp.ray.ray.direction;
      if (d.y < -0.01) {
        const k = -o.y / d.y;
        p.desk.set(o.x + d.x * k, 0, o.z + d.z * k);
        const fl = flights.current;
        const i = fl.findIndex((f) => f.state === "away");
        if (i < 0) {
          // All down or flying: send the oldest landed one off; it returns next time.
          const landed = fl.map((f, n) => [f, n] as const).filter(([f]) => f.state === "landed");
          if (landed.length === PLANES) {
            landed.sort((a, b) => a[0].born - b[0].born);
            leave(landed[0][1], now);
          }
        } else {
          tmp.p.set(p.desk.x / fit + (Math.random() - 0.5) * 0.12, 0, p.desk.z / fit + (Math.random() - 0.5) * 0.12);
          tmp.p.x = THREE.MathUtils.clamp(tmp.p.x, -0.66, 0.66);
          tmp.p.z = THREE.MathUtils.clamp(tmp.p.z, -0.3, 0.3);
          launch(i, tmp.p, now);
        }
        p.last = now;
      }
    }

    flights.current.forEach((f, i) => {
      const g = planes.current[i];
      const s = blobs.current[i];
      if (!g || !s) return;
      if (f.state === "away") {
        g.visible = s.visible = false;
        return;
      }
      g.visible = s.visible = true;
      if (f.state === "in" || f.state === "out") {
        busy = true;
        f.t += dt / f.dur;
        const raw = Math.min(1, Math.max(0, f.t));
        const e = f.state === "in" ? 1 - Math.pow(1 - raw, 2.2) : raw * raw;
        bez(g.position, f, e);
        bez(tmp.p, f, Math.min(1, e + 0.02));
        if (tmp.p.distanceToSquared(g.position) > 1e-8) {
          tmp.m.lookAt(tmp.p, g.position, THREE.Object3D.DEFAULT_UP);
          g.quaternion.setFromRotationMatrix(tmp.m);
          g.rotateZ((tmp.p.x - g.position.x) * -18); // bank into the turn
        }
        if (f.state === "in" && raw >= 1) {
          f.state = "landed";
          f.yaw = g.rotation.y;
          g.rotation.set(0.03, Math.atan2(-(f.d.x - f.c.x), -(f.d.z - f.c.z)), 0.16 * (i % 2 ? 1 : -1));
          g.position.y = 0.018;
        }
        if (f.state === "out" && raw >= 1) f.state = "away";
      }
      s.position.set(g.position.x, 0.006, g.position.z);
      const h = Math.max(0, g.position.y);
      (s.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.5 - h * 1.2);
      s.scale.setScalar(1 + h * 4);
    });

    const mg = mail.current;
    const ms = mailSeal.current;
    const mh = mailShadow.current;
    if (mg && ms && mh && mailAt.current >= 0) {
      const t = (now - mailAt.current) / 1000;
      mg.visible = mh.visible = true;
      // Sealed once the sheet is in (it takes ~0.75 s to drop): the wax pops on.
      const k = THREE.MathUtils.clamp((t - 0.82) / 0.28, 0, 1);
      ms.scale.setScalar(k <= 0 ? 0.001 : 1 + Math.sin(k * Math.PI) * 0.35);
      // Then the toss: up, one flat turn, down onto the pile.
      const u = THREE.MathUtils.clamp((t - 1.2) / 1.1, 0, 1);
      const e = u * u * (3 - 2 * u);
      const lift = Math.sin(e * Math.PI) * 0.16;
      mg.position.set(0.5 * e, 0.05 + lift + 0.014 * e, 0.12 - 0.08 * e);
      mg.rotation.set(Math.sin(e * Math.PI) * 0.4, -0.05 + e * (Math.PI * 2 + 0.33), 0);
      mh.position.set(mg.position.x + 0.008, 0.047 + 0.014 * e, mg.position.z + 0.007);
      mh.rotation.z = mg.rotation.y;
      (mh.material as THREE.MeshBasicMaterial).opacity = Math.max(0.12, 0.6 - lift * 3);
      mh.scale.set(0.29 + lift, 0.21 + lift, 1);
      if (u >= 1) {
        mailAt.current = -1;
        state.gl.shadowMap.needsUpdate = true; // it now lies on the pile for good
      } else busy = true;
    }

    if (busy) state.invalidate();
  });

  // Pieces stack in list order, each a hair above the last.
  const pieces = useMemo(() => PIECES.map((p, i) => ({ ...p, y: 0.0006 + i * 0.0021 })), []);

  return (
    <>
      <ambientLight intensity={0.1} />
      <spotLight
        position={[-0.75, 1.7, 0.95]}
        angle={0.66}
        penumbra={1}
        intensity={7.5}
        color="#fff0df"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0003}
        shadow-radius={6}
      />
      <pointLight position={[1.2, 0.45, -0.8]} intensity={0.9} color={RED} />
      <pointLight position={[-1.3, 0.4, -0.7]} intensity={0.4} color={RED} />

      {/* The desk: black lacquer. */}
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[6, 5]} />
        <meshPhysicalMaterial color="#070405" roughness={0.42} clearcoat={1} clearcoatRoughness={0.12} envMapIntensity={0.9} />
      </mesh>

      <group scale={fit}>
        {/* Each piece's soft shadow on whatever lies under it: paper this thin
            casts almost nothing in the shadow map, so it is drawn. */}
        {pieces.map((p, i) => (
          <mesh
            key={`s${i}`}
            position={[p.x + 0.007, p.y - 0.0004, p.z + 0.006]}
            rotation={[-Math.PI / 2, 0, (p.r * Math.PI) / 180]}
            scale={[p.w + 0.05 + p.t * 2, p.d + 0.05 + p.t * 2, 1]}
            renderOrder={i * 2}
          >
            <planeGeometry args={[1, 1]} />
            <meshBasicMaterial map={art.soft} transparent depthWrite={false} opacity={0.62} />
          </mesh>
        ))}
        {pieces.map((p, i) => (
          <mesh key={i} position={[p.x, p.y + p.t / 2, p.z]} rotation-y={(p.r * Math.PI) / 180} castShadow receiveShadow renderOrder={i * 2 + 1}>
            <boxGeometry args={[p.w, p.t, p.d]} />
            <meshStandardMaterial attach="material-0" color="#d9d3c8" roughness={0.9} />
            <meshStandardMaterial attach="material-1" color="#d9d3c8" roughness={0.9} />
            <meshPhysicalMaterial
              attach="material-2"
              map={art[p.art]}
              roughness={p.gloss ? 0.32 : 0.86}
              clearcoat={p.gloss ? 0.6 : 0}
              envMapIntensity={p.gloss ? 0.7 : 0.25}
            />
            <meshStandardMaterial attach="material-3" color="#1a1616" roughness={0.9} />
            <meshStandardMaterial attach="material-4" color="#d9d3c8" roughness={0.9} />
            <meshStandardMaterial attach="material-5" color="#d9d3c8" roughness={0.9} />
          </mesh>
        ))}

        {/* The outgoing envelope (see the send, above). */}
        <mesh ref={mailShadow} rotation-x={-Math.PI / 2} visible={false}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial map={art.soft} transparent depthWrite={false} opacity={0.6} />
        </mesh>
        <group ref={mail} visible={false}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[ENV[0], 0.005, ENV[1]]} />
            <meshStandardMaterial attach="material-0" color="#d9d3c8" roughness={0.9} />
            <meshStandardMaterial attach="material-1" color="#d9d3c8" roughness={0.9} />
            <meshStandardMaterial attach="material-2" map={art.envBack} roughness={0.86} />
            <meshStandardMaterial attach="material-3" color="#d9d3c8" roughness={0.9} />
            <meshStandardMaterial attach="material-4" color="#d9d3c8" roughness={0.9} />
            <meshStandardMaterial attach="material-5" color="#d9d3c8" roughness={0.9} />
          </mesh>
          <mesh ref={mailSeal} position={[0, 0.0055, 0.008]} scale={0.001}>
            <cylinderGeometry args={[0.019, 0.021, 0.006, 40]} />
            <meshPhysicalMaterial color="#a50d2a" roughness={0.28} clearcoat={1} clearcoatRoughness={0.2} envMapIntensity={0.9} />
          </mesh>
        </group>

        {/* The wax seal on the cream envelope's flap. */}
        <mesh position={[-0.357, 0.0125, 0.128]} castShadow>
          <cylinderGeometry args={[0.019, 0.021, 0.006, 40]} />
          <meshPhysicalMaterial color="#a50d2a" roughness={0.28} clearcoat={1} clearcoatRoughness={0.2} envMapIntensity={0.9} />
        </mesh>
        <mesh position={[-0.357, 0.0158, 0.128]}>
          <cylinderGeometry args={[0.012, 0.012, 0.001, 32]} />
          <meshPhysicalMaterial color="#8a0a22" roughness={0.4} clearcoat={0.8} />
        </mesh>

        {/* A chrome pen with a crimson band. */}
        <group position={[0.31, 0.012, 0.03]} rotation-y={0.5}>
          <mesh rotation-z={Math.PI / 2} castShadow>
            <cylinderGeometry args={[0.0055, 0.0055, 0.142, 28]} />
            <meshStandardMaterial color="#f2f2f2" metalness={1} roughness={0.14} envMapIntensity={1.5} />
          </mesh>
          <mesh rotation-z={Math.PI / 2} position={[0.045, 0, 0]}>
            <cylinderGeometry args={[0.0059, 0.0059, 0.012, 28]} />
            <meshStandardMaterial color={RED} metalness={0.4} roughness={0.3} />
          </mesh>
          <mesh rotation-z={-Math.PI / 2} position={[0.079, 0, 0]} castShadow>
            <coneGeometry args={[0.0055, 0.016, 28]} />
            <meshStandardMaterial color="#d8d8d8" metalness={1} roughness={0.2} envMapIntensity={1.5} />
          </mesh>
        </group>

        {Array.from({ length: PLANES }, (_, i) => (
          <group key={i}>
            <group
              ref={(el) => {
                planes.current[i] = el;
              }}
              visible={false}
            >
              <mesh geometry={geo}>
                <meshStandardMaterial color="#ebe6dc" roughness={0.9} side={THREE.DoubleSide} flatShading />
              </mesh>
            </group>
            <mesh
              ref={(el) => {
                blobs.current[i] = el;
              }}
              rotation-x={-Math.PI / 2}
              visible={false}
            >
              <planeGeometry args={[0.13, 0.13]} />
              <meshBasicMaterial map={art.blob} transparent depthWrite={false} opacity={0.4} />
            </mesh>
          </group>
        ))}
      </group>
    </>
  );
}

export default function BriefDesk({ flock = 0 }: { flock?: number }) {
  const [art, setArt] = useState<Art | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let live = true;
    let made: Art | null = null;
    drawArt().then((a) => {
      made = a;
      if (live) setArt(a);
      else Object.values(a).forEach((t) => t.dispose());
    });
    return () => {
      live = false;
      if (made) Object.values(made).forEach((t) => t.dispose());
    };
  }, []);

  const onReady = useMemo(() => () => setReady(true), []);

  return (
    <div className="bdesk" data-ready={ready || undefined} aria-hidden>
      {art ? (
        <Canvas
          frameloop="demand"
          dpr={[1, sceneDprCap()]}
          shadows
          camera={{ position: [0, 1.16, 0.82], fov: 30, near: 0.05, far: 12 }}
          gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
          onCreated={({ gl, scene }) => {
            tuneRendererForProduction(gl);
            gl.toneMapping = THREE.ACESFilmicToneMapping;
            gl.toneMappingExposure = 0.92;
            gl.shadowMap.type = THREE.PCFSoftShadowMap;
            gl.shadowMap.autoUpdate = false; // nothing that casts moves: drawn on demand
            gl.shadowMap.needsUpdate = true;
            // Reflections for the lacquer and the chrome: a small studio room, made once.
            const pmrem = new THREE.PMREMGenerator(gl);
            scene.environment = pmrem.fromScene(studio(), 0.03).texture;
            pmrem.dispose();
          }}
        >
          <Scene art={art} flock={flock} onReady={onReady} />
        </Canvas>
      ) : null}
    </div>
  );
}
