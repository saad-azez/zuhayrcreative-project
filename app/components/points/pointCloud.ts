import * as THREE from "three";

/**
 * The point cloud behind the "Point Studies" work — a picture rebuilt out of
 * a few hundred thousand points, pushed into relief by a depth map, which
 * turns, scatters and gathers into the next picture, and parts round the
 * cursor.
 *
 * ── How it is built ──
 * Every picture arrives as two small files baked ahead of time by
 * tools/prepare-points.mjs: the picture, and a data picture carrying its
 * depth and its density (where the points go). A worker turns each
 * pair into one position and one colour per point — points land where the
 * picture is bright, so tone is carried by how MANY points there are, not by
 * how bright each is. That is the whole look.
 *
 * ── Where the work happens ──
 * All of it is in the vertex shader. Each point owns its place in every
 * picture (four position attributes, four colours), and the shader blends
 * from one to another, adds the burst between them, the idle drift, the turn
 * and the push from the cursor. Per frame the main thread sets a dozen
 * uniforms and issues ONE draw call; nothing is uploaded after load and no
 * array is walked. Changing picture uploads nothing either — it only moves
 * the two weights.
 *
 * Plain three.js on purpose (no React renderer): one object, one loop, and
 * the caller decides when it lives.
 */

export interface PointGraphic {
  id: string;
  /** Shown on the page beside the cloud. */
  label: string;
  /** The picture: each point's colour. */
  src: string;
  /** The data picture: R = depth, G = density. */
  data: string;
  /** Width over height of both. */
  aspect: number;
  /** How far the depth pushes, in picture heights. */
  relief: number;
  /**
   * How far dark colours are lifted toward full strength (0 = as painted).
   * Photographs want the lift — a dim point on black is lost; a mark whose
   * dark facets ARE the drawing (chrome) wants little.
   */
  lift?: number;
  /**
   * The share of the cloud this picture is built from (0..1, default 1).
   * The cloud is sized for its most detailed picture; the others use their
   * share and the rest of the points sit out, unseen, until they are wanted.
   */
  fill?: number;
  /** Point size against the cloud's own (default 1): finer for more detail. */
  grain?: number;
}

export interface PointCloudOptions {
  graphics: PointGraphic[];
  /** Points in the cloud: what a picture with `fill: 1` is built from. */
  count: number;
  dprCap: number;
  reducedMotion?: boolean;
  /** Hold the first gather this long (ms) — the caller's own entrance. */
  startDelay?: number;
  /** A picture finished loading and can be shown. */
  onReady?: (index: number) => void;
  /** The cloud started gathering into this picture. */
  onChange?: (index: number) => void;
}

export interface PointCloud {
  /** Gather into picture `i`. Ignored until that picture has loaded. */
  go: (i: number) => void;
  next: () => void;
  /** The picture on show (or being gathered into). */
  current: () => number;
  dispose: () => void;
}

/** The most pictures one cloud holds: each needs two vertex attributes. */
const SLOTS = 4;

// ── The worker: picture + data picture → positions and colours ──────────
// Inline, so it does not depend on how the bundler treats worker files.
// It samples the picture's points with probability proportional to density, in
// scanline order (stratified, so the spread is even), then scatters the
// order with a fixed stride so a point's index says nothing about its place.
const WORKER_SRC = `
const rng = (a) => () => {
  a |= 0; a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const pixels = async (url) => {
  const blob = await (await fetch(url)).blob();
  const bmp = await createImageBitmap(blob, {
    colorSpaceConversion: "none",
    premultiplyAlpha: "none",
  });
  const c = new OffscreenCanvas(bmp.width, bmp.height);
  const ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(bmp, 0, 0);
  bmp.close();
  return ctx.getImageData(0, 0, c.width, c.height);
};
self.onmessage = async (e) => {
  const { slot, src, data, count, active, aspect, relief, lift, stride } = e.data;
  try {
    const [pic, dat] = await Promise.all([pixels(src), pixels(data)]);
    const w = dat.width, h = dat.height, n = w * h;
    const cdf = new Float64Array(n);
    let sum = 0;
    for (let i = 0; i < n; i++) { sum += dat.data[i * 4 + 1]; cdf[i] = sum; }
    const rand = rng(slot * 7919 + 17);
    const pos = new Float32Array(count * 3);
    const col = new Uint8Array(count * 4);
    let k = 0;
    for (let i = 0; i < active; i++) {
      const u = ((i + rand()) / active) * sum;
      while (k < n - 1 && cdf[k] < u) k++;
      const px = (k % w) + rand(), py = ((k / w) | 0) + rand();
      const depth = (dat.data[k * 4] + rand() - 0.5) / 255;
      const j = (i * stride) % count;
      pos[j * 3] = (px / w - 0.5) * aspect;
      pos[j * 3 + 1] = 0.5 - py / h;
      pos[j * 3 + 2] = (depth - 0.5) * relief;
      // Colour keeps its hue but is lifted toward full strength: density
      // already says "dark here", and a dim point on black is just lost.
      const r = pic.data[k * 4], g = pic.data[k * 4 + 1], b = pic.data[k * 4 + 2];
      const peak = Math.max(r, g, b, 20) / 255;
      const gain = (lift + (1 - lift) * peak) / peak;
      col[j * 4] = Math.min(255, r * gain);
      col[j * 4 + 1] = Math.min(255, g * gain);
      col[j * 4 + 2] = Math.min(255, b * gain);
      col[j * 4 + 3] = 255;
    }
    // The points this picture does not use wait on top of ones it does, with
    // no presence (alpha 0): when a fuller picture calls for them, they come
    // out of this one rather than out of nowhere.
    for (let i = active; i < count; i++) {
      const j = (i * stride) % count;
      const from = (((i - active) % active) * stride) % count;
      pos[j * 3] = pos[from * 3];
      pos[j * 3 + 1] = pos[from * 3 + 1];
      pos[j * 3 + 2] = pos[from * 3 + 2];
      col[j * 4] = col[from * 4];
      col[j * 4 + 1] = col[from * 4 + 1];
      col[j * 4 + 2] = col[from * 4 + 2];
      col[j * 4 + 3] = 0;
    }
    self.postMessage({ slot, pos, col }, [pos.buffer, col.buffer]);
  } catch (err) {
    self.postMessage({ slot, error: String(err) });
  }
};
`;

const VERT = /* glsl */ `
attribute vec3 p0;
attribute vec3 p1;
attribute vec3 p2;
attribute vec3 p3;
attribute vec4 c0; // rgb + presence: 0 where this picture leaves the point out
attribute vec4 c1;
attribute vec4 c2;
attribute vec4 c3;
attribute vec4 aSeed;

uniform vec4 uFrom;   // one-hot: the picture being left (all zero = the scatter)
uniform vec4 uTo;     // one-hot: the picture being gathered into
uniform vec4 uFit;    // each picture's size on this canvas
uniform vec4 uGrain;  // each picture's point size against the cloud's
uniform float uT;     // 0..1 across a change of picture
uniform float uTime;
uniform float uBurst;
uniform float uDrift;
uniform float uSize;  // point diameter in device px at the picture plane
uniform float uDist;  // camera distance, to keep that size under perspective
uniform vec3 uCursor; // xy in the cloud's own space, z = strength
uniform float uCursorR;

varying vec3 vColor;
varying float vAlpha;

const vec3 CREAM = vec3(0.96, 0.92, 0.85);

void main() {
  // A direction on the sphere, this point's own.
  float az = aSeed.x * 6.2831853;
  float cz = aSeed.y * 2.0 - 1.0;
  float sr = sqrt(max(0.0, 1.0 - cz * cz));
  vec3 dir = vec3(sr * cos(az), sr * sin(az), cz);
  vec3 scatter = dir * (0.7 + 1.5 * aSeed.z);

  float wa = uFrom.x + uFrom.y + uFrom.z + uFrom.w;
  float wb = uTo.x + uTo.y + uTo.z + uTo.w;
  vec3 A = (p0 * uFrom.x + p1 * uFrom.y + p2 * uFrom.z + p3 * uFrom.w) * dot(uFrom, uFit)
         + scatter * (1.0 - wa);
  vec3 B = (p0 * uTo.x + p1 * uTo.y + p2 * uTo.z + p3 * uTo.w) * dot(uTo, uFit)
         + scatter * (1.0 - wb);
  vec4 qA = c0 * uFrom.x + c1 * uFrom.y + c2 * uFrom.z + c3 * uFrom.w
          + vec4(CREAM * 0.55, 1.0) * (1.0 - wa);
  vec4 qB = c0 * uTo.x + c1 * uTo.y + c2 * uTo.z + c3 * uTo.w
          + vec4(CREAM * 0.55, 1.0) * (1.0 - wb);
  vec3 cA = qA.rgb;
  vec3 cB = qB.rgb;

  // Every point leaves on its own beat, and the new picture fills in as a
  // sweep from one side — so it GATHERS rather than cross-fades.
  float delay = 0.42 * aSeed.w + 0.28 * clamp(B.x * 0.45 + 0.5, 0.0, 1.0);
  float t = clamp(uT * 1.7 - delay, 0.0, 1.0);
  float e = t * t * t * (t * (6.0 * t - 15.0) + 10.0);
  float bell = sin(3.14159265 * t);

  vec3 pos = mix(A, B, e);
  // The burst: out along the point's own direction, with a turn about the
  // view axis while it is in the air.
  pos += dir * (0.25 + 0.85 * aSeed.z) * bell * uBurst;
  float ang = bell * (aSeed.x - 0.5) * 2.6 * uBurst;
  float ca = cos(ang), sa = sin(ang);
  pos.xy = mat2(ca, -sa, sa, ca) * pos.xy;

  // Rest: every point breathes a hair, so a still picture is never frozen.
  pos += 0.0035 * vec3(
    sin(uTime * 1.3 + aSeed.x * 43.0),
    cos(uTime * 1.1 + aSeed.y * 37.0),
    sin(uTime * 0.9 + aSeed.z * 51.0));

  // Drift: a few points at a time let go, trail off on the air and fade.
  float alpha = 1.0;
  float sheds = step(aSeed.w, uDrift);
  float ph = fract(uTime * 0.085 * (0.6 + aSeed.z) + aSeed.x);
  float d = max(0.0, ph * 2.0 - 1.0);
  float dd = d * d;
  pos += sheds * (vec3(1.05, 0.2, -0.3) * dd
       + 0.1 * d * vec3(sin(uTime * 0.6 + aSeed.y * 30.0), cos(uTime * 0.5 + aSeed.x * 30.0), 0.0));
  alpha *= mix(1.0, (1.0 - d) * smoothstep(0.0, 0.04, ph), sheds);

  // The cursor: the cloud swells toward the viewer under it and loosens —
  // each point by its own amount, so it reads as grain lifting off a
  // surface. Never a hole: the picture has to stay readable under the hand.
  vec2 away = pos.xy - uCursor.xy;
  float f = uCursor.z * exp(-dot(away, away) / (uCursorR * uCursorR));
  pos.xy += normalize(away + 1e-5) * f * 0.022 * (0.4 + aSeed.z);
  pos.z += f * 0.16 * (0.15 + aSeed.y * aSeed.y);
  pos += dir * f * 0.035 * aSeed.w;

  // Presence: a point the picture leaves out fades away as it lands, and one
  // a fuller picture calls up fades in as it leaves.
  float presence = mix(qA.a, qB.a, e);
  alpha *= presence;

  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mv;
  float grain = mix(dot(uFrom, uGrain) + (1.0 - wa), dot(uTo, uGrain) + (1.0 - wb), e);
  gl_PointSize = max(1.0, uSize * grain * (0.75 + 0.5 * aSeed.y) * (1.0 + 0.6 * f) * uDist / -mv.z);
  // Sitting out: off the canvas altogether, so it is not even rasterised.
  if (presence < 0.004) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);

  vColor = mix(mix(cA, cB, e), CREAM, bell * 0.3);
  vAlpha = alpha * (0.9 - 0.25 * bell);
}
`;

const FRAG = /* glsl */ `
precision mediump float;
varying vec3 vColor;
varying float vAlpha;
void main() {
  float r = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.3, r) * vAlpha;
  if (a < 0.01) discard;
  gl_FragColor = vec4(vColor * a, a);
}
`;

const FOV = 28;
const DIST = 4;
/** One change of picture, in seconds. */
const TRAVEL = 2.6;
/** How long a picture is held before the cloud moves on by itself. */
const HOLD = 6.5;

export function createPointCloud(
  canvas: HTMLCanvasElement,
  opts: PointCloudOptions,
): PointCloud {
  const graphics = opts.graphics.slice(0, SLOTS);
  const count = opts.count;
  const reduced = !!opts.reducedMotion;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: false,
    powerPreference: "high-performance",
  });
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 20);
  camera.position.z = DIST;

  // ── Geometry ──
  // Every slot starts out sharing ONE empty buffer, so the first draw
  // uploads almost nothing; each picture's own buffers are swapped in as
  // the worker delivers them, one picture per frame.
  const geometry = new THREE.BufferGeometry();
  const blankPos = new THREE.BufferAttribute(new Float32Array(count * 3), 3);
  const blankCol = new THREE.BufferAttribute(new Uint8Array(count * 4), 4, true);
  for (let s = 0; s < SLOTS; s++) {
    geometry.setAttribute(`p${s}`, blankPos);
    geometry.setAttribute(`c${s}`, blankCol);
  }
  const seed = new Float32Array(count * 4);
  for (let i = 0; i < seed.length; i++) seed[i] = Math.random();
  geometry.setAttribute("aSeed", new THREE.BufferAttribute(seed, 4));
  // three wants a `position` to count vertices and build bounds from; the
  // shader ignores it. The bounds are set by hand so nothing is culled.
  geometry.setAttribute("position", blankPos);
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 10);

  const uniforms = {
    uFrom: { value: new THREE.Vector4(0, 0, 0, 0) },
    uTo: { value: new THREE.Vector4(0, 0, 0, 0) },
    uFit: { value: new THREE.Vector4(1, 1, 1, 1) },
    uGrain: {
      value: new THREE.Vector4(
        ...[0, 1, 2, 3].map((i) => graphics[i]?.grain ?? 1),
      ),
    },
    uT: { value: 0 },
    uTime: { value: 0 },
    uBurst: { value: reduced ? 0 : 1 },
    uDrift: { value: reduced ? 0 : 0.14 },
    uSize: { value: 2 },
    uDist: { value: DIST },
    uCursor: { value: new THREE.Vector3(0, 0, 0) },
    uCursorR: { value: 0.17 },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: VERT,
    fragmentShader: FRAG,
    transparent: true,
    premultipliedAlpha: true,
    depthTest: false,
    depthWrite: false,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  scene.add(points);

  // ── Loading ──
  const ready = new Array<boolean>(graphics.length).fill(false);
  const arrived: { slot: number; pos: Float32Array; col: Uint8Array }[] = [];
  let worker: Worker | null = null;
  let workerUrl = "";
  try {
    workerUrl = URL.createObjectURL(
      new Blob([WORKER_SRC], { type: "text/javascript" }),
    );
    worker = new Worker(workerUrl);
    worker.onmessage = (e) => {
      if (e.data.error) {
        console.warn("[points] picture failed to load:", e.data.error);
        return;
      }
      arrived.push(e.data);
    };
    // A stride that shares no factor with the count visits every index once.
    let stride = Math.floor(count * 0.6180339887) | 1;
    const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
    while (gcd(stride, count) !== 1) stride += 2;
    graphics.forEach((g, slot) => {
      worker!.postMessage({
        slot,
        src: new URL(g.src, location.href).href,
        data: new URL(g.data, location.href).href,
        count,
        active: Math.max(1, Math.min(count, Math.round(count * (g.fill ?? 1)))),
        aspect: g.aspect,
        relief: g.relief,
        lift: g.lift ?? 0.42,
        stride,
      });
    });
  } catch (err) {
    console.warn("[points] no worker:", err);
  }

  // ── State ──
  let shown = -1; // the picture gathered, or being gathered into
  let travelling = false;
  let travelStart = 0;
  let queued = -1;
  let heldSince = 0;
  let disposed = false;
  const startAt = performance.now() + (opts.startDelay ?? 0);

  const oneHot = (v: THREE.Vector4, i: number) =>
    v.set(i === 0 ? 1 : 0, i === 1 ? 1 : 0, i === 2 ? 1 : 0, i === 3 ? 1 : 0);

  const go = (i: number) => {
    if (i < 0 || i >= graphics.length || !ready[i] || i === shown) return;
    if (travelling) {
      queued = i;
      return;
    }
    oneHot(uniforms.uTo.value, i);
    uniforms.uT.value = 0;
    travelling = true;
    travelStart = performance.now();
    shown = i;
    opts.onChange?.(i);
  };
  const next = () => {
    for (let k = 1; k <= graphics.length; k++) {
      const i = (Math.max(shown, 0) + k) % graphics.length;
      if (ready[i]) return go(i);
    }
  };

  // ── Size ──
  let width = 0;
  let height = 0;
  const resize = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h || (w === width && h === height)) return;
    width = w;
    height = h;
    const dpr = Math.min(window.devicePixelRatio || 1, opts.dprCap);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    // The picture plane, in world units, and the room each picture is given
    // in it: most of the height, most of the width, whichever binds first.
    const frameH = 2 * DIST * Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const frameW = frameH * camera.aspect;
    const fit = uniforms.uFit.value;
    graphics.forEach((g, i) => {
      fit.setComponent(i, Math.min(frameH * 0.66, (frameW * 0.84) / g.aspect));
    });
    // Point size follows the canvas, so the picture holds its grain at any
    // size: fine, about 1.3 css px on a laptop, a touch more on a big screen.
    const px = Math.max(1.15, Math.min(w, h) / 720) * dpr;
    uniforms.uSize.value = px;
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  // ── Pointer: drag turns, the cursor parts ──
  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  let yaw = 0; // the viewer's own turn, on top of the idle sway
  let pitch = 0;
  let vYaw = 0;
  let vPitch = 0;
  let touchedAt = -1e9;
  let inside = false;
  const ndc = new THREE.Vector2(0, 0);
  const raycaster = new THREE.Raycaster();
  const plane = new THREE.Plane();
  const normal = new THREE.Vector3();
  const hit = new THREE.Vector3();
  const cursorTarget = new THREE.Vector3();

  const setNdc = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(
      ((e.clientX - r.left) / r.width) * 2 - 1,
      -(((e.clientY - r.top) / r.height) * 2 - 1),
    );
  };
  const onDown = (e: PointerEvent) => {
    dragging = true;
    inside = true;
    lastX = e.clientX;
    lastY = e.clientY;
    setNdc(e);
    canvas.setPointerCapture?.(e.pointerId);
  };
  const onMove = (e: PointerEvent) => {
    inside = true;
    setNdc(e);
    if (!dragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    vYaw = (dx / Math.max(1, width)) * 3.2;
    vPitch = (dy / Math.max(1, height)) * 2.2;
    yaw += vYaw;
    pitch += vPitch;
    touchedAt = performance.now();
  };
  const onUp = (e: PointerEvent) => {
    dragging = false;
    touchedAt = performance.now();
    if (e.pointerType !== "mouse") inside = false;
  };
  const onLeave = () => {
    if (!dragging) inside = false;
  };
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onUp);
  canvas.addEventListener("pointerleave", onLeave);

  // ── The loop ──
  let raf = 0;
  let last = performance.now();
  let clock = 0;
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    clock += dt;
    resize();

    // One picture's buffers per frame, never all four at once.
    const a = arrived.shift();
    if (a) {
      geometry.setAttribute(`p${a.slot}`, new THREE.BufferAttribute(a.pos, 3));
      geometry.setAttribute(
        `c${a.slot}`,
        new THREE.BufferAttribute(a.col, 4, true),
      );
      ready[a.slot] = true;
      opts.onReady?.(a.slot);
    }
    // The first gather, out of the scatter, once the caller is ready for it.
    if (shown < 0 && ready[0] && now >= startAt) go(0);

    // Change of picture.
    if (travelling) {
      const t = (now - travelStart) / 1000 / (reduced ? 0.9 : TRAVEL);
      uniforms.uT.value = Math.min(1, t);
      if (t >= 1) {
        travelling = false;
        uniforms.uFrom.value.copy(uniforms.uTo.value);
        uniforms.uT.value = 0;
        heldSince = now;
        if (queued >= 0) {
          const q = queued;
          queued = -1;
          go(q);
        }
      }
    } else if (
      shown >= 0 &&
      !dragging &&
      !reduced &&
      now - heldSince > HOLD * 1000 &&
      now - touchedAt > 2500
    ) {
      next();
    }

    // The turn: a slow sway by itself; the viewer's drag rides on top with a
    // little momentum, and eases home once they have let go for a while.
    if (!dragging) {
      yaw += vYaw;
      pitch += vPitch;
      vYaw *= 0.92;
      vPitch *= 0.92;
      if (now - touchedAt > 2200) {
        const k = 1 - Math.exp(-dt * 1.6);
        yaw -= yaw * k;
        pitch -= pitch * k;
      }
    }
    yaw = THREE.MathUtils.clamp(yaw, -1.25, 1.25);
    pitch = THREE.MathUtils.clamp(pitch, -0.7, 0.7);
    const sway = reduced ? 0 : 1;
    points.rotation.y = yaw + sway * Math.sin(clock * 0.23) * 0.34;
    points.rotation.x = pitch + sway * Math.sin(clock * 0.17 + 1.0) * 0.07;
    points.updateMatrixWorld();

    // The cursor, carried into the cloud's own (turned) space: where its ray
    // crosses the picture plane.
    const cur = uniforms.uCursor.value;
    if (inside) {
      raycaster.setFromCamera(ndc, camera);
      normal.set(0, 0, 1).applyQuaternion(points.quaternion);
      plane.setFromNormalAndCoplanarPoint(normal, points.position);
      if (raycaster.ray.intersectPlane(plane, hit)) {
        points.worldToLocal(hit);
        cursorTarget.copy(hit);
      }
    }
    const follow = 1 - Math.exp(-dt * 14);
    cur.x += (cursorTarget.x - cur.x) * follow;
    cur.y += (cursorTarget.y - cur.y) * follow;
    cur.z += ((inside ? 1 : 0) - cur.z) * (1 - Math.exp(-dt * 5));

    uniforms.uTime.value = clock;
    renderer.render(scene, camera);
  };
  const onVisibility = () => {
    cancelAnimationFrame(raf);
    if (!document.hidden && !disposed) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  };
  document.addEventListener("visibilitychange", onVisibility);
  raf = requestAnimationFrame(frame);

  return {
    go,
    next,
    current: () => shown,
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", onVisibility);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("pointerleave", onLeave);
      ro.disconnect();
      worker?.terminate();
      if (workerUrl) URL.revokeObjectURL(workerUrl);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    },
  };
}
