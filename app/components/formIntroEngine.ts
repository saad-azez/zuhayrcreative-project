/**
 * The forming intro (draft, behind ?intro=form): between the welcome loader
 * and the model hero, she builds herself before the picture is there.
 *
 *   1. scatter  a loose cloud of points turns on black as the loader tears away
 *   2. gather   the points fly in and gather into her first frame, in relief
 *               (the Point Studies gather: each point on its own beat, the
 *               picture filling in as a sweep from one side)
 *   3. lock     the relief flattens and every point snaps to a dot grid
 *   4. matrix   the grid glows, then each dot grows to fill its cell: a mosaic
 *               of the real frame
 *   5. resolve  the hero's own glitch (same shader maths, same clock) breaks the
 *               mosaic open until none is left: the live hero is underneath,
 *               already in register. Then the head lift plays.
 *
 * One WebGL2 canvas over the page, its own context, released the moment it
 * ends. It draws the hero's first frame with the hero's own framing (the
 * frame's width is the screen's, zoomed about her face), so the hand-over to
 * the live canvas underneath is cell for cell.
 */

/** The hero's framing (HeroModelDesktop): keep these in step with it. */
const HERO_ZOOM = 1.32;
const FOCUS_Y = 0.62;
const FILL: [number, number, number] = [26 / 255, 4 / 255, 13 / 255];
const FRAME = "/hero/model/lift-start.jpg";
const DEPTH = "/hero/model/form/depth.png";

/** Seconds from the start signal (the loader starting to lift). */
const AT = {
  gather: [0.25, 2.35],
  flatten: [1.85, 2.5],
  lock: [2.05, 2.6],
  dots: [2.15, 2.7],
  pointsOut: [2.5, 2.9],
  glow: [2.3, 3.0],
  square: [2.9, 3.35],
  resolve: [3.35, 4.2],
} as const;
/** v2 ("blocks2"): the boxes come off the loader's bands and build her coarse to
 * fine, then she is held a beat longer before the grid locks. */
const AT2 = {
  gather: [0.25, 2.35],
  flatten: [2.6, 3.1],
  lock: [2.8, 3.3],
  dots: [2.9, 3.4],
  pointsOut: [3.2, 3.6],
  glow: [3.05, 3.7],
  square: [3.6, 4.05],
  resolve: [4.05, 4.9],
} as const;
/** The loader's exit, as IntroSignal plays it: bands, each out to its own side. */
const LOADER_BANDS = 12;
export const FORM_INTRO_LENGTH = AT.resolve[1];

const WORKER_SRC = `
const rng = (a) => () => {
  a |= 0; a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const pixels = async (url, w, h) => {
  const blob = await (await fetch(url)).blob();
  const bmp = await createImageBitmap(blob, { resizeWidth: w, resizeHeight: h, resizeQuality: "high" });
  const c = new OffscreenCanvas(w, h);
  const ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(bmp, 0, 0);
  bmp.close();
  return ctx.getImageData(0, 0, w, h).data;
};
self.onmessage = async (e) => {
  const { frame, depth, count, w, h, lift, tiles } = e.data;
  try {
    if (tiles) {
      // v2: boxes are not scattered samples but a tiling of the screen at three
      // sizes (4, 2 and 1 grid cells), biggest first, each at its own place.
      const dw = 480, dh = 268;
      const dep = await pixels(depth, dw, dh);
      const ca = tiles.w / tiles.h, levels = [4, 2, 1];
      let total = 0;
      const mg = (n) => Math.ceil(n * 0.14);
      for (const c of levels) { const nx = Math.ceil(tiles.w / (tiles.cell * c)), ny = Math.ceil(tiles.h / (tiles.cell * c)); total += (nx + 2 * mg(nx)) * (ny + 2 * mg(ny)); }
      const pos = new Float32Array(total * 3), col = new Uint8Array(total * 4), seed = new Uint8Array(total * 4);
      const rand = rng(911);
      let j = 0;
      levels.forEach((c, li) => {
        const sz = tiles.cell * c, nx = Math.ceil(tiles.w / sz), ny = Math.ceil(tiles.h / sz);
        for (let y = -mg(ny); y < ny + mg(ny); y++) for (let x = -mg(nx); x < nx + mg(nx); x++) {
          const sx = (x + 0.5) * sz / tiles.w, sy = (y + 0.5) * sz / tiles.h;
          const u = (sx - 0.5) / tiles.zoom + 0.5;
          const v = ((sy - 0.5) * tiles.aspect / ca - tiles.focusY + 0.5) / tiles.zoom + tiles.focusY;
          const inside = u >= 0 && u <= 1 && v >= 0 && v <= 1;
          const du = Math.min(dw - 1, Math.max(0, Math.floor(u * dw))), dv = Math.min(dh - 1, Math.max(0, Math.floor((1 - v) * dh)));
          pos[j * 3] = u; pos[j * 3 + 1] = v; pos[j * 3 + 2] = inside ? dep[(dv * dw + du) * 4] / 255 : 0.3;
          col[j * 4] = 160; col[j * 4 + 1] = 20; col[j * 4 + 2] = 50; col[j * 4 + 3] = 255;
          seed[j * 4] = rand() * 256; seed[j * 4 + 1] = rand() * 256; seed[j * 4 + 2] = li === 0 ? 0 : li === 1 ? 128 : 255; seed[j * 4 + 3] = rand() * 256;
          j++;
        }
      });
      self.postMessage({ pos, col, seed, count: total }, [pos.buffer, col.buffer, seed.buffer]);
      return;
    }
    const [pic, dep] = await Promise.all([pixels(frame, w, h), pixels(depth, w, h)]);
    const n = w * h;
    // Where the points go: more where the picture is lit, more again on her
    // (near), so she is drawn finer than the haze behind her.
    const cdf = new Float64Array(n);
    let sum = 0;
    for (let i = 0; i < n; i++) {
      const r = pic[i * 4] / 255, g = pic[i * 4 + 1] / 255, b = pic[i * 4 + 2] / 255;
      const lum = 0.6 * r + 0.3 * g + 0.1 * b;
      const near = dep[i * 4] / 255;
      sum += (Math.pow(lum, 0.75) + 0.03) * (0.55 + 1.9 * near * near);
      cdf[i] = sum;
    }
    const rand = rng(4177);
    const pos = new Float32Array(count * 3);
    const col = new Uint8Array(count * 4);
    const seed = new Uint8Array(count * 4);
    const stride = 7919;
    let k = 0;
    for (let i = 0; i < count; i++) {
      const u = ((i + rand()) / count) * sum;
      while (k < n - 1 && cdf[k] < u) k++;
      const px = (k % w) + rand(), py = ((k / w) | 0) + rand();
      const j = (i * stride) % count;
      pos[j * 3] = px / w;
      pos[j * 3 + 1] = 1 - py / h;
      pos[j * 3 + 2] = (dep[k * 4] + rand() - 0.5) / 255;
      // Keep the hue, lift the strength: a dim point on black is just lost.
      const r = pic[k * 4], g = pic[k * 4 + 1], b = pic[k * 4 + 2];
      const peak = Math.max(r, g, b, 18) / 255;
      const gain = (lift + (1 - lift) * peak) / peak;
      col[j * 4] = Math.min(255, r * gain);
      col[j * 4 + 1] = Math.min(255, g * gain);
      col[j * 4 + 2] = Math.min(255, b * gain);
      col[j * 4 + 3] = 255;
      seed[j * 4] = rand() * 256; seed[j * 4 + 1] = rand() * 256; seed[j * 4 + 2] = rand() * 256; seed[j * 4 + 3] = rand() * 256;
    }
    self.postMessage({ pos, col, seed, count }, [pos.buffer, col.buffer, seed.buffer]);
  } catch (err) {
    self.postMessage({ error: String(err) });
  }
};
`;

const COMMON = `
uniform vec2 uRes;
uniform float uAspect, uZoom, uCell;
const float FOCUS_Y = ${FOCUS_Y.toFixed(3)};
`;

const POINT_VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;   // u (right), v (up), depth (1 = near)
layout(location=1) in vec4 aCol;
layout(location=2) in vec4 aSeed;
${COMMON}
uniform float uGather, uLock, uRelief, uYaw, uPitch, uPush, uTime, uSize, uFade, uBlk, uV2, uSec, uBands, uSeam;
out vec3 vColor; out float vAlpha; flat out float vTile; out vec2 vUV; out vec2 vExt; out float vLand; out float vSeam;
const float D = 4.0;
const vec3 CREAM = vec3(0.96, 0.92, 0.85);
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
void main() {
  float ca = uRes.x / uRes.y;
  // The point's place on the hero's frame, as the hero itself lays it out.
  vec2 s = vec2((aPos.x - 0.5) * uZoom + 0.5, ((aPos.y - FOCUS_Y) * uZoom + FOCUS_Y - 0.5) * ca / uAspect + 0.5);
  vec3 B = vec3((s.x * 2.0 - 1.0) * ca, s.y * 2.0 - 1.0, (aPos.z - 0.45) * uRelief);
  // She turns about her own face, and settles square to the screen.
  vec3 pivot = vec3(0.0, (FOCUS_Y - 0.5) * ca / uAspect * 2.0, 0.0);
  vec3 q = B - pivot; q.xz = rot(uYaw) * q.xz; q.yz = rot(uPitch) * q.yz; B = pivot + q * uPush;

  // Fine variant: this point's own direction on a sphere, the whole cloud turning slowly.
  float az = aSeed.x * 6.2831853; float cz = aSeed.y * 2.0 - 1.0; float sr = sqrt(max(0.0, 1.0 - cz * cz));
  vec3 dir = vec3(sr * cos(az), cz, sr * sin(az));
  vec3 A = dir * (0.9 + 2.3 * aSeed.z) * vec3(ca * 0.8, 1.0, 1.0);
  A.xz = rot(uTime * 0.16 + aSeed.w * 0.4) * A.xz;
  A += pivot * 0.5;
  // Blocks variant: a box waits along its own row, off to one side and out of
  // plane, the way the hero's glitch tears a row sideways.
  float side = aSeed.x < 0.5 ? -1.0 : 1.0;
  vec3 Ab = B + vec3(side * ca * (0.5 + 2.2 * aSeed.z), (aSeed.y - 0.5) * 0.5 * step(0.75, aSeed.w), (aSeed.w - 0.5) * 3.2);
  A = mix(A, Ab, uBlk);

  // Each point leaves on its own beat; the picture fills in as a sweep from one side.
  float delay = 0.40 * aSeed.w + 0.30 * clamp(s.x, 0.0, 1.0);
  float t = clamp(uGather * 1.7 - delay, 0.0, 1.0);
  // Boxes move in jumps, not glides.
  float tq = mix(t, min(1.0, floor(t * 7.0 + aSeed.y) / 7.0), uBlk * step(t, 0.999));
  float e = tq * tq * tq * (tq * (6.0 * tq - 15.0) + 10.0);
  float bell = sin(3.14159265 * tq);
  // v2: a box is a piece of her picture. It comes off the trailing (red) edge
  // of the loader band that covered it, is carried a way with that band, then
  // jumps back to its place: the big boxes first, the smaller ones after.
  float show = 1.0, cells = 1.0;
  if (uV2 > 0.5) {
    float lvl = floor(aSeed.z * 2.0 + 0.5);
    cells = lvl < 0.5 ? 4.0 : (lvl < 1.5 ? 2.0 : 1.0);
    float bi = clamp(floor((1.0 - s.y) * uBands), 0.0, uBands - 1.0);
    float bdir = mod(bi, 2.0) > 0.5 ? 1.0 : -1.0;
    float bStart = 0.12 + mod(bi * 7.0, uBands) * 0.022;
    float fx = clamp(bdir > 0.0 ? s.x : 1.0 - s.x, 0.0, 1.0);
    float tDetach = bStart + 0.62 * pow(fx / 1.05, 1.0 / 3.0);
    t = clamp((uSec - (tDetach + lvl * 0.25 + 0.15 * aSeed.w)) / 0.7, 0.0, 1.0);
    tq = t >= 0.999 ? 1.0 : min(1.0, floor(t * 6.0 + aSeed.y) / 6.0);
    e = tq * tq * tq * (tq * (6.0 * tq - 15.0) + 10.0);
    bell = sin(3.14159265 * tq);
    A = B + vec3(bdir * ca * (0.3 + 0.9 * aSeed.x), 0.0, (aSeed.w - 0.3) * 1.8);
    show = step(tDetach, uSec);
  }
  vec3 pos = mix(A, B, e);
  float loose = 1.0 - uBlk;
  pos += dir * (0.2 + 0.7 * aSeed.z) * bell * 0.8 * loose;
  pos.xy = pivot.xy + rot(bell * (aSeed.x - 0.5) * 2.4 * loose) * (pos.xy - pivot.xy);
  // Rest: every point breathes a hair, so the gathered picture is never frozen.
  pos += 0.004 * (1.0 - uLock) * loose * vec3(sin(uTime * 1.3 + aSeed.x * 43.0), cos(uTime * 1.1 + aSeed.y * 37.0), sin(uTime * 0.9 + aSeed.z * 51.0));

  float w = D - pos.z;
  vec2 ndc = vec2(pos.x / ca, pos.y) * D / w;
  vec2 px = (ndc * 0.5 + 0.5) * uRes;
  // Boxes sit on a pixel grid of their own from the start.
  float g = uSize;
  px = mix(px, (floor(px / g) + 0.5) * g, uBlk * (1.0 - uV2));
  // Lock: onto the centre of its cell of the grid, each point on its own beat.
  vec2 cellC = (floor(px / uCell) + 0.5) * uCell;
  float lk = smoothstep(0.0, 1.0, clamp(uLock * 1.6 - 0.6 * aSeed.y, 0.0, 1.0)) * e;
  px = mix(px, cellC, lk * (1.0 - uV2));       // v2's boxes are already on their grid
  gl_Position = vec4(px / uRes * 2.0 - 1.0, 0.0, 1.0);
  float far = step(w, 0.2);                       // behind the eye: off the canvas
  gl_Position.xy += far * 4.0;
  float size = uSize * (0.7 + 0.6 * aSeed.y) * D / clamp(w, 2.2, 8.0);
  size *= 1.0 + 0.35 * (1.0 - e) * aSeed.z;       // loose points are a hair larger
  // Boxes come in four sizes: mostly one grid square, a few several across.
  float cls = 1.0 + step(0.45, aSeed.z) + step(0.75, aSeed.z) + 3.0 * step(0.93, aSeed.z);
  float sizeB = uSize * cls * D / clamp(w, 3.0, 8.0);
  gl_PointSize = max(1.0, mix(mix(size, uCell * 0.5, lk), mix(sizeB, uCell, lk), uBlk));
  vec3 dust = mix(vec3(0.62, 0.10, 0.20), CREAM * 0.85, step(0.82, aSeed.w));
  vec3 dustB = mix(vec3(0.42, 0.05, 0.13), vec3(0.78, 0.12, 0.26), aSeed.y);
  vColor = mix(mix(mix(dust, dustB, uBlk), aCol.rgb * mix(1.25, 1.1, uBlk), smoothstep(0.0, 0.7, e)), CREAM, bell * 0.35 * loose);
  vAlpha = uFade * (0.42 + 0.58 * smoothstep(0.0, 0.25, t)) * (1.0 - 0.15 * bell * loose);
  vTile = step(0.74, fract(aSeed.x * 7.31 + aSeed.w)); vSeam = 0.0;
  vUV = aPos.xy; vExt = uCell * cells / (uRes.x * uZoom) * vec2(1.0, uAspect); vLand = smoothstep(0.55, 1.0, e);
  if (uV2 > 0.5) {
    gl_PointSize = uCell * cells * D / clamp(w, 3.0, 8.0) + 0.75;
    vAlpha = uFade * show;
    vSeam = uSeam / gl_PointSize;
  }
}`;

const POINT_FS = `#version 300 es
precision highp float;
uniform float uBlk, uUnit, uV2;
uniform sampler2D uTex;
uniform vec3 uFill;
in vec3 vColor; in float vAlpha; flat in float vTile; in vec2 vUV; in vec2 vExt; in float vLand; in float vSeam; out vec4 o;
float bayer2(vec2 a){ a = floor(a); return fract(dot(a, vec2(.5, a.y * .75))); }
float bayer4(vec2 a){ return bayer2(.5 * a) * .25 + bayer2(a); }
void main() {
  if (uV2 > 0.5) {
    if (vAlpha < 0.01) discard;
    if (max(abs(gl_PointCoord.x - 0.5), abs(gl_PointCoord.y - 0.5)) > 0.5 - vSeam) discard;
    // Its piece of the picture, in 4 x 4 pixels of its own: so a big box is
    // coarse and a small one is fine, and she sharpens as the small ones land.
    vec2 pc = vec2(gl_PointCoord.x - 0.5, 0.5 - gl_PointCoord.y);
    vec2 uv = vUV + (floor(pc * 4.0) + 0.5) / 4.0 * vExt;
    vec3 c = (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) ? uFill : texture(uTex, vec2(uv.x, 1.0 - uv.y)).rgb;
    // In the air it is crushed to the hero's four dithered crimson tones; landed, it is the picture.
    float q = clamp(floor(pow(dot(c, vec3(.3, .59, .11)), 0.7) * 3.6 + bayer4(gl_FragCoord.xy / uUnit)) / 3., 0., 1.);
    vec3 dth = mix(mix(vec3(.07, .01, .04), vec3(.68, .07, .2), clamp(q * 1.6, 0., 1.)), vec3(.98, .76, .82), clamp(q * 1.6 - .6, 0., 1.));
    o = vec4(mix(dth, c, vLand) * vAlpha, vAlpha);
    return;
  }
  if (uBlk > 0.5) {
    // A flat box; about a quarter of them are dither tiles, as in the hero's glitch.
    float th = bayer4(gl_FragCoord.xy / uUnit);
    vec3 c = mix(vColor, vColor * (th < 0.5 ? 1.35 : 0.3), vTile);
    float a = vAlpha * 0.94;
    o = vec4(c * a, a);
    return;
  }
  float r = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.28, r) * vAlpha;
  if (a < 0.01) discard;
  o = vec4(vColor * a, a);
}`;

const SCREEN_VS = `#version 300 es
void main() { vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;

const SCREEN_FS = `#version 300 es
precision highp float;
${COMMON}
uniform sampler2D uTex;
uniform vec3 uFill;
uniform float uDots, uGlow, uSquare, uResolve, uTime, uBlk, uStep, uNow;
uniform vec2 uHeroRes;
out vec4 o;
float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
// The hero's own hash, to the letter.
float hh(vec2 q){ q = fract(q * vec2(.1031, .1030)); q += dot(q, q.yx + 33.33); return fract((q.x + q.y) * q.x); }
float bayer2(vec2 a){ a = floor(a); return fract(dot(a, vec2(.5, a.y * .75))); }
float bayer4(vec2 a){ return bayer2(.5 * a) * .25 + bayer2(a); }
vec3 frame(vec2 s){
  float ca = uRes.x / uRes.y;
  vec2 uv = vec2(s.x, (s.y - 0.5) * uAspect / ca + 0.5);
  uv = (uv - vec2(0.5, FOCUS_Y)) / uZoom + vec2(0.5, FOCUS_Y);
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return uFill;
  return texture(uTex, vec2(uv.x, 1.0 - uv.y)).rgb;
}
void main() {
  vec2 px = gl_FragCoord.xy;
  vec2 cell = floor(px / uCell);
  vec2 centre = (cell + 0.5) * uCell;
  vec3 c = frame(centre / uRes);
  float peak = max(max(c.r, c.g), max(c.b, 0.07));
  vec3 lifted = c * (0.34 + 0.66 * peak) / peak;
  float lum = dot(lifted, vec3(0.6, 0.3, 0.1));
  float appear = smoothstep(0.0, 0.22, uDots * 1.3 - 0.3 * h1(cell + 3.1));

  // Fine variant: a round dot, sized by how lit its cell is, grown to fill the cell.
  float d = length(px - centre) / uCell;
  float r = mix(0.16 + 0.34 * sqrt(lum), 0.78, uSquare);
  float mask = smoothstep(r, r - 0.14, d);
  float halo = exp(-d * d * 7.0) * uGlow * 0.55;
  vec3 dotc = lifted * (1.0 + 1.5 * uGlow) + vec3(0.9, 0.5, 0.6) * halo;
  // Blocks variant: a square pixel with a seam round it, in four dithered
  // crimson tones (the hero's own dither), the seam closing as it fills.
  vec2 q = abs(px - centre) / uCell;
  float rb = mix(0.40, 0.51, uSquare);
  float maskB = step(max(q.x, q.y), rb);
  float tone = clamp(floor(pow(dot(c, vec3(0.6, 0.3, 0.1)), 0.6) * 3.9 + bayer4(cell)) / 3.0, 0.0, 1.0);
  vec3 ramp = mix(mix(vec3(0.10, 0.012, 0.035), vec3(0.46, 0.05, 0.13), smoothstep(0.0, 0.34, tone)),
                  mix(vec3(0.80, 0.16, 0.28), vec3(1.0, 0.80, 0.80), smoothstep(0.67, 1.0, tone)), smoothstep(0.34, 0.67, tone));
  vec3 dotB = ramp * (1.0 + 0.6 * uGlow);
  mask = mix(mask, maskB, uBlk); halo *= 1.0 - uBlk;
  dotc = mix(dotc, dotB, uBlk);

  vec3 rgb = mix(dotc, c, uSquare) * mask * appear + lifted * halo * (1.0 - mask) * (1.0 - uSquare) * appear;

  // Letting go: no wipe of its own. The mosaic is broken open by the hero's OWN
  // glitch: the same slices, blocks, smears and dither tiles, on the same
  // 12-a-second clock and the same hash, as the live canvas underneath is
  // showing at this instant (HeroModelDesktop's shader, kept in step with it).
  // G = 1 is exactly the hero's breaks at full strength; past that the same
  // grid keeps giving way until nothing of the mosaic is left.
  vec2 v = gl_FragCoord.xy / uRes; vec2 hp = v * uHeroRes;
  float T = max(28., uHeroRes.x * .04); float st = uStep;
  float G = pow(uResolve, 2.6) * 22.0;
  float cb = floor(hp.y / (uHeroRes.y / 14.));
  bool tear = hh(vec2(cb, st * 1.7)) < .2 * G;
  vec2 tb = floor(hp / (T * 2.)), tm = floor(hp / T), ts = floor(hp / (T * .5));
  bool big = hh(tb + st * vec2(3., 11.)) < .06 * G;
  bool med = hh(tm + st * vec2(13., 7.)) < .07 * G;
  bool sml = hh(ts + st * vec2(5., 17.)) < .03 * G;
  bool streak = hh(vec2(floor(hp.y / (T * .25)), st * 1.3)) < .05 * G;
  bool pix = hh(floor(hp / (T * 3.)) + st * vec2(7., 5.) + .37) < .1 * G;
  bool swept = abs(v.y - fract(-uNow * .23)) < .04;
  float gone = (uResolve > 0.001 && (tear || big || med || sml || streak || pix || swept)) ? 1.0 : 0.0;
  float a = 1.0 - gone;
  o = vec4(rgb * a, a);
}`;

export interface FormIntro {
  /** The loader has started to lift: play. */
  start: () => void;
  dispose: () => void;
}

export interface FormIntroOptions {
  /** "sand": fine points. "blocks": larger square boxes, like the hero's glitch. */
  variant: "sand" | "blocks" | "blocks2";
  count: number;
  dprCap: number;
  /** Points are built and the first frame is drawn: the loader may lift. */
  onReady: () => void;
  /** The blocks have finished building her (the grid starts resolving into the
   * live hero): her head lift starts here, at once, as it did right after the
   * curtain before the intro existed (Zuhayr, 10 Dec 2026). */
  onFormed?: () => void;
  /** The last cell has let go: the live hero is uncovered. */
  onDone: () => void;
  /** Could not run: carry on without it. */
  onFail: () => void;
}

export function createFormIntro(host: HTMLElement, opts: FormIntroOptions): FormIntro {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.dataset.formIntro = "";
  // Sized by .form-intro-canvas (globals.css): top-anchored and as tall as
  // the hero's stage (.model-stage), not inset: 0. In iPhone Safari a fixed
  // element's bottom: 0 is the top of the see-through toolbar, so the blocks
  // stopped there and the page showed through the strip below them.
  canvas.className = "form-intro-canvas";
  Object.assign(canvas.style, { zIndex: "9998", pointerEvents: "none" });
  host.appendChild(canvas);

  let dead = false, raf = 0, startAt = -1, ready = false, finished = false;
  let worker: Worker | null = null;
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: "high-performance" });
  const fail = () => { if (dead || finished) return; finished = true; cleanup(); opts.onFail(); };
  const cleanup = () => {
    dead = true;
    cancelAnimationFrame(raf);
    removeEventListener("resize", size);
    worker?.terminate();
    canvas.remove();
    try { gl?.getExtension("WEBGL_lose_context")?.loseContext(); } catch { /* already gone */ }
  };
  let w = 0, h = 0;
  // The canvas's own box, not the window's: on iPhone Safari innerHeight is
  // only the part above the toolbar, while the canvas (like the hero stage)
  // runs to the bottom of the glass.
  const boxW = () => canvas.clientWidth || window.innerWidth;
  const boxH = () => canvas.clientHeight || window.innerHeight;
  const size = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, opts.dprCap);
    w = Math.round(boxW() * dpr); h = Math.round(boxH() * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  };
  if (!gl) { queueMicrotask(fail); return { start() {}, dispose: cleanup }; }

  const compile = (type: number, src: string) => {
    const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || "shader");
    return s;
  };
  const link = (vs: string, fs: string) => {
    const p = gl.createProgram()!; gl.attachShader(p, compile(gl.VERTEX_SHADER, vs)); gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || "link");
    return p;
  };
  let pointProg: WebGLProgram, screenProg: WebGLProgram;
  try { pointProg = link(POINT_VS, POINT_FS); screenProg = link(SCREEN_VS, SCREEN_FS); } catch (e) { console.warn("[form-intro]", e); queueMicrotask(fail); return { start() {}, dispose: cleanup }; }
  const uni = (p: WebGLProgram, names: string[]) => Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(p, n)])) as Record<string, WebGLUniformLocation | null>;
  const PU = uni(pointProg, ["uRes", "uAspect", "uZoom", "uCell", "uGather", "uLock", "uRelief", "uYaw", "uPitch", "uPush", "uTime", "uSize", "uFade", "uBlk", "uUnit", "uV2", "uSec", "uBands", "uTex", "uFill", "uSeam"]);
  const SU = uni(screenProg, ["uRes", "uAspect", "uZoom", "uCell", "uTex", "uFill", "uDots", "uGlow", "uSquare", "uResolve", "uTime", "uBlk", "uStep", "uNow", "uHeroRes"]);

  const vao = gl.createVertexArray();
  const emptyVao = gl.createVertexArray();
  const tex = gl.createTexture();
  let aspect = 3840 / 2146, haveTex = false, havePoints = false, pointCount = 0;
  const v2 = opts.variant === "blocks2";
  const TL = v2 ? AT2 : AT;
  size();
  const zoomAsked = parseFloat(new URLSearchParams(location.search).get("zoom") || "");
  // On a portrait phone the hero scales its framing up until the frame covers
  // the screen top to bottom, about the same point on her face
  // (HeroModelPhone): the same maths here, so she forms exactly where the
  // hero then shows her. A landscape window keeps the desktop framing.
  const portraitFit = () => {
    // The stage's height, as HeroModelPhone frames against it, so she forms
    // exactly where the hero then shows her.
    const vw = boxW(), vh = boxH();
    if (vw >= vh) return 1;
    const h0 = vw / (5504 / 3072), o = 1 - FOCUS_Y, yf = vh / 2 + (o - 0.5) * h0;
    const cover = Math.max(yf / (o * h0), (vh - yf) / ((1 - o) * h0));
    return Math.max(1, (cover * 1.02) / HERO_ZOOM);
  };
  const zoom = zoomAsked > 0 ? zoomAsked : HERO_ZOOM * portraitFit();

  // The frame, for the dot matrix (half size is plenty: it is only ever read a cell at a time).
  fetch(FRAME).then((r) => r.blob()).then((b) => createImageBitmap(b, { resizeWidth: 1920, resizeQuality: "high" })).then((bmp) => {
    if (dead) return bmp.close();
    aspect = bmp.width / bmp.height;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bmp);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    bmp.close(); haveTex = true; maybeReady();
  }).catch(fail);

  // The points, off the main thread.
  try {
    worker = new Worker(URL.createObjectURL(new Blob([WORKER_SRC], { type: "text/javascript" })));
    worker.onmessage = (e: MessageEvent<{ pos?: Float32Array; col?: Uint8Array; seed?: Uint8Array; count?: number; error?: string }>) => {
      if (dead) return;
      const { pos, col, seed, error } = e.data;
      pointCount = e.data.count ?? opts.count;
      if (error || !pos || !col || !seed) { console.warn("[form-intro]", error); return fail(); }
      gl.bindVertexArray(vao);
      const put = (loc: number, data: ArrayBufferView, n: number, type: number, norm: boolean) => {
        const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
        gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, type, norm, 0, 0);
      };
      put(0, pos, 3, gl.FLOAT, false); put(1, col, 4, gl.UNSIGNED_BYTE, true); put(2, seed, 4, gl.UNSIGNED_BYTE, true);
      gl.bindVertexArray(null);
      worker?.terminate(); worker = null; havePoints = true; maybeReady();
    };
    worker.onerror = fail;
    worker.postMessage({ frame: new URL(FRAME, location.href).href, depth: new URL(DEPTH, location.href).href, count: opts.count, w: 960, h: 536, lift: opts.variant === "blocks" ? 0.1 : 0.34,
      tiles: v2 ? { w, h, cell: Math.max(4, Math.round(14 * (w / Math.max(1, boxW())))), zoom, aspect, focusY: FOCUS_Y } : null,
    });
  } catch { queueMicrotask(fail); }

  const maybeReady = () => {
    if (ready || !haveTex || !havePoints || dead) return;
    ready = true;
    draw(performance.now());      // compiles and uploads behind the loader, not on the first visible frame
    opts.onReady();
    raf = requestAnimationFrame(tick);
  };

  const span = (t: number, [a, b]: readonly [number, number]) => Math.min(1, Math.max(0, (t - a) / (b - a)));
  const ease = (x: number) => x * x * (3 - 2 * x);
  const t00 = performance.now();
  const draw = (now: number) => {
    size();
    const held = window.__formIntroAt;
    const t = held != null ? held : startAt < 0 ? 0 : (now - startAt) / 1000;
    const time = (now - t00) / 1000;
    const dpr = w / Math.max(1, boxW());
    const blk = opts.variant === "sand" ? 0 : 1;
    const cell = Math.max(4, Math.round((blk ? 14 : 7) * dpr));
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    // The backing and the dot matrix.
    const glowT = span(t, TL.glow);
    gl.useProgram(screenProg);
    gl.bindVertexArray(emptyVao);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(SU.uTex, 0);
    gl.uniform2f(SU.uRes, w, h); gl.uniform1f(SU.uAspect, aspect); gl.uniform1f(SU.uZoom, zoom); gl.uniform1f(SU.uCell, cell);
    gl.uniform3f(SU.uFill, FILL[0], FILL[1], FILL[2]);
    gl.uniform1f(SU.uDots, span(t, TL.dots)); gl.uniform1f(SU.uGlow, Math.sin(Math.PI * glowT) ** 1.5);
    gl.uniform1f(SU.uSquare, ease(span(t, TL.square))); gl.uniform1f(SU.uResolve, span(t, TL.resolve)); gl.uniform1f(SU.uTime, time); gl.uniform1f(SU.uBlk, blk);
    // The hero's clock and canvas size, read the way the hero reads them.
    const hero = document.querySelector<HTMLCanvasElement>("[data-hero-model] canvas");
    gl.uniform1f(SU.uStep, Math.floor((now / 1000) * 12)); gl.uniform1f(SU.uNow, now / 1000);
    gl.uniform2f(SU.uHeroRes, hero?.width || w * 0.75, hero?.height || h * 0.75);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // The points.
    const fade = 1 - ease(span(t, TL.pointsOut));
    if (fade > 0.003) {
      const flat = ease(span(t, TL.flatten));
      gl.useProgram(pointProg);
      gl.bindVertexArray(vao);
      gl.uniform2f(PU.uRes, w, h); gl.uniform1f(PU.uAspect, aspect); gl.uniform1f(PU.uZoom, zoom); gl.uniform1f(PU.uCell, cell);
      gl.uniform1f(PU.uGather, span(t, TL.gather)); gl.uniform1f(PU.uLock, span(t, TL.lock));
      gl.uniform1f(PU.uRelief, (v2 ? 0.85 : 0.62) * (1 - flat)); gl.uniform1f(PU.uSeam, v2 ? 1.1 * dpr * (1 - flat) : 0); gl.uniform1f(PU.uYaw, (0.46 - 0.08 * Math.min(t, 2)) * (1 - flat));
      gl.uniform1f(PU.uPitch, -0.1 * (1 - flat)); gl.uniform1f(PU.uPush, 1 + 0.07 * (1 - ease(span(t, [0.25, 2.5]))));
      gl.uniform1f(PU.uTime, time); gl.uniform1f(PU.uV2, v2 ? 1 : 0); gl.uniform1f(PU.uSec, t); gl.uniform1f(PU.uBands, LOADER_BANDS);
      gl.uniform1i(PU.uTex, 0); gl.uniform3f(PU.uFill, FILL[0], FILL[1], FILL[2]); gl.uniform1f(PU.uSize, blk ? Math.round(10 * dpr) : 2.1 * dpr); gl.uniform1f(PU.uBlk, blk); gl.uniform1f(PU.uUnit, 2 * dpr); gl.uniform1f(PU.uFade, fade);
      gl.drawArrays(gl.POINTS, 0, pointCount);
    }
    gl.bindVertexArray(null);
    return t;
  };
  let formed = false;
  const tick = (now: number) => {
    if (dead) return;
    const t = draw(now);
    if (!formed && t >= TL.resolve[0]) { formed = true; opts.onFormed?.(); }
    if (t >= TL.resolve[1] && window.__formIntroAt == null) { finished = true; cleanup(); opts.onDone(); return; }
    raf = requestAnimationFrame(tick);
  };
  size();
  addEventListener("resize", size);
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); fail(); });

  return {
    start() { if (startAt < 0 && !dead) startAt = performance.now(); },
    dispose() { if (!dead) cleanup(); },
  };
}

/** Test hook (headless checks): freeze the sequence at `t` seconds. */
declare global { interface Window { __formIntroAt?: number } }
