"use client";

/**
 * The hero's "Talk to us" link, made easier to notice in the site's own pixel
 * language (Zuhayr, 14 Dec 2026), on desktops and phones alike:
 *
 *   - a halo behind the label in the hero's dither (its hash, its Bayer 4x4
 *     and its crimson tones from HeroModelDesktop's FRAG), breathing, stepped
 *     at the hero's 12 a second and broken into its medium blocks, never a
 *     smooth oval (the site has no pills);
 *   - splashes: here and there one of the hero's blocks lights up round it;
 *   - drops: solid crimson paint spatter of many sizes, a layer of its own,
 *     landing apart from the halo;
 *   - on hover (a tap on a phone) the label grows to 1.45x in pixels from its
 *     right edge, eased every frame, and stays readable.
 *
 * Cost: two small canvases. The halo draws 12 times a second and only while
 * the link is on screen and the tab is visible; the label canvas draws only
 * while the grow moves. ?cta=off leaves it all out; reduced motion leaves it
 * out too.
 */

import { useEffect, useRef, useState } from "react";

const VERT = `attribute vec2 p; varying vec2 v; void main(){ v = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;

// The hero's helpers, to the letter (HeroModelDesktop.tsx FRAG).
const COMMON = `
precision highp float;
varying vec2 v;
float h1(vec2 q){ q = fract(q * vec2(.1031, .1030)); q += dot(q, q.yx + 33.33); return fract((q.x + q.y) * q.x); }
float bayer2(vec2 a){ a = floor(a); return fract(dot(a, vec2(.5, a.y * .75))); }
float bayer4(vec2 a){ return bayer2(.5 * a) * .25 + bayer2(a); }
uniform vec2 res;   // viewport, CSS px
uniform vec4 box;   // canvas: left, top, width, height in viewport CSS px
uniform vec4 lab;   // label: centre x, y, half width, half height (canvas CSS px, y down)
uniform float T, step, time;
// This fragment in viewport px, origin bottom-left, as the hero's px = v * res.
vec2 screenPx(){ return vec2(box.x + v.x * box.z, res.y - (box.y + (1. - v.y) * box.w)); }
`;

// The label, grown in pixels (only drawn while the grow is above 1).
const FRAG_LABEL = COMMON + `
uniform sampler2D tex;
uniform float grow;
void main(){
  vec2 px = screenPx();
  vec2 q = vec2(px.x - box.x, (res.y - px.y) - box.y);
  // Anchored at the label's right edge and foot, so it never runs into the arrow.
  vec2 anchor = lab.xy + lab.zw;
  float c = 1.25 * grow;                                     // pixel size, CSS px
  vec2 qq = (floor((q - anchor) / c) + .5) * c + anchor;
  vec2 src = anchor + (qq - anchor) / grow;
  float on = texture2D(tex, src / box.zw).a > .38 ? 1. : 0.;
  // Its underline, grown with it (the page's own line is hidden meanwhile).
  float ly = anchor.y + 4. * grow;
  if (q.y >= ly && q.y < ly + max(1., floor(grow)) && q.x <= anchor.x && q.x >= anchor.x - lab.z * 2. * grow) on = 1.;
  gl_FragColor = vec4(vec3(on), on);
}`;

// The halo, its splashes and the drops.
const FRAG_HALO = COMMON + `
void main(){
  vec2 px = screenPx();
  float cell = T * .12;
  vec2 dc = floor(px / cell);
  // The field, measured at the cell's centre so it steps in whole cells.
  vec2 cpx = (dc + .5) * cell;
  vec2 q = vec2(cpx.x - box.x, (res.y - cpx.y) - box.y);
  vec2 e = (q - lab.xy) / (lab.zw + vec2(lab.w * 2.6, lab.w * 2.2));
  float g = clamp(1. - length(e), 0., 1.);
  // Ragged, never a smooth oval: broken into the hero's medium blocks, each a
  // little stronger or weaker, re-cut twice a second.
  vec2 mb = floor(cpx / (T * .5));
  g *= .55 + .9 * h1(mb + floor(step / 6.) * vec2(3., 11.));
  float breathe = .62 + .38 * sin(time * 1.5708);
  float l = g * breathe * 1.1 + (h1(dc + step * vec2(7., 5.)) - .5) * .14 * g;
  // Splashes: here and there one of the hero's blocks lights up in dither
  // round the halo, re-cut about every two-thirds of a second.
  vec2 sb = floor(cpx / T);
  vec2 sq = (sb + .5) * T;
  vec2 se = (vec2(sq.x - box.x, (res.y - sq.y) - box.y) - lab.xy) / (lab.zw + vec2(lab.w * 7., lab.w * 4.));
  float reach = clamp(1. - length(se), 0., 1.);
  float sk = floor(step / 8.);
  if (h1(sb * vec2(1.3, .7) + sk * vec2(5., 9.)) < .32 * reach)
    l = max(l, (.45 + .4 * h1(sb + sk + 2.2)) * (.55 + .45 * breathe));
  // Drops, a layer of their own: solid paint spatter of many sizes cut to the
  // same pixel cells, landing apart from the halo (in a ring round it), more
  // of them near the label, re-thrown every two seconds. Two layers: drops up
  // to the hero's half block, and fine flecks.
  float dk = floor(step / 24.);
  float spat = 0., spatTone = 0.;
  for (int layer = 0; layer < 2; layer++) {
    float G = layer == 0 ? T * .9 : T * .32;
    vec2 gc = floor(cpx / G);
    for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) {
      vec2 gg = gc + vec2(float(i), float(j));
      vec2 seed = gg * vec2(1.7, .9) + dk * vec2(5.3, 2.9) + float(layer) * 13.1;
      vec2 cen = (gg + vec2(h1(seed), h1(seed + 4.4))) * G;
      vec2 cq = vec2(cen.x - box.x, (res.y - cen.y) - box.y);
      float near = clamp(1. - length((cq - lab.xy) / (lab.zw + vec2(lab.w * 7.5, lab.w * 4.5))), 0., 1.);
      if (length((cq - lab.xy) / (lab.zw + vec2(lab.w * 2.6, lab.w * 2.2))) < 1.15) continue;
      if (h1(seed + 9.7) > (layer == 0 ? .5 : .65) * near) continue;
      float rad = layer == 0 ? mix(cell * .7, T * .5, pow(h1(seed + 2.1), 2.)) : mix(cell * .5, cell * 1.3, h1(seed + 2.1));
      if (length(cpx - cen) < rad) { spat = 1.; spatTone = h1(seed + 6.6); }
    }
  }
  if (spat > 0.) {
    gl_FragColor = vec4(mix(vec3(.62, .06, .18), vec3(.8, .16, .3), spatTone), 1.);
    return;
  }
  float lv = clamp(floor(l * 3.4 + bayer4(dc)) / 3., 0., 1.);
  if (lv <= 0.) { gl_FragColor = vec4(0.); return; }
  // Three lit tones, none dark; never the hero's pale pink, which would
  // swallow the white label.
  vec3 col = lv < .5 ? vec3(.5, .05, .15) : lv < .9 ? vec3(.68, .07, .2) : vec3(.86, .24, .37);
  float alpha = .6 + .3 * lv;
  gl_FragColor = vec4(col * alpha, alpha);
}`;

function shaderProgram(gl: WebGLRenderingContext, frag: string) {
  const mk = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || "shader");
    return s;
  };
  const p = gl.createProgram()!;
  gl.attachShader(p, mk(gl.VERTEX_SHADER, VERT));
  gl.attachShader(p, mk(gl.FRAGMENT_SHADER, frag));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || "link");
  return p;
}

/** On unless the address says ?cta=off or the reader asks for reduced motion. */
export function useCtaFx(): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("cta") === "off") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read once after hydration
    setOn(true);
  }, []);
  return on;
}

/**
 * Mount inside the CTA link, as its first child. The label's box is the
 * element marked `data-cta-label` in the same link, its underline
 * `data-cta-line`.
 */
export default function HeroCtaFx({ label }: { label: string }) {
  return (
    <>
      <FxCanvas mode="halo" label={label} />
      <FxCanvas mode="label" label={label} />
    </>
  );
}

function FxCanvas({ mode, label }: { mode: "label" | "halo"; label: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const link = canvas?.parentElement;
    const labelEl = link?.querySelector<HTMLElement>("[data-cta-label]");
    if (!canvas || !link || !labelEl) return;
    const gl = canvas.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: false });
    if (!gl) return;
    let prog: WebGLProgram;
    try {
      prog = shaderProgram(gl, mode === "label" ? FRAG_LABEL : FRAG_HALO);
    } catch (e) {
      console.warn("[cta fx]", e);
      return;
    }
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const U = (n: string) => gl.getUniformLocation(prog, n);
    const u = { res: U("res"), box: U("box"), T: U("T"), step: U("step"), time: U("time"), grow: U("grow"), lab: U("lab"), tex: U("tex") };

    // The canvas's box: the label plus room for the grow (label) or for the
    // halo, splashes and drops to spread (halo), in px from the link's box.
    let padX = 0, padY = 0, lw = 0, lh = 0;
    const tex = mode === "label" ? gl.createTexture() : null;
    const layout = () => {
      const T = Math.max(28, window.innerWidth * 0.04);
      const lr = labelEl.getBoundingClientRect(), kr = link.getBoundingClientRect();
      padX = mode === "label" ? Math.round(lr.width * 0.6) : Math.round(lr.height * 8);
      padY = mode === "label" ? Math.round(T * 0.6) : Math.round(lr.height * 4.5);
      lw = lr.width; lh = lr.height;
      const w = Math.ceil(lw + padX * 2), h = Math.ceil(lh + padY * 2);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.style.left = `${lr.left - kr.left - padX}px`; canvas.style.top = `${lr.top - kr.top - padY}px`;
      canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      if (tex) {
        // The label as the page draws it: its font, tracking and baseline.
        const src = labelEl.querySelector<HTMLElement>("span") ?? labelEl;
        const cs = getComputedStyle(src);
        const c2 = document.createElement("canvas");
        c2.width = canvas.width; c2.height = canvas.height;
        const x = c2.getContext("2d")!;
        x.scale(dpr, dpr);
        x.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        x.fillStyle = "#fff";
        x.textBaseline = "alphabetic";
        const m = x.measureText("H");
        const base = padY + (lh - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2 + m.fontBoundingBoxAscent;
        const ls = parseFloat(cs.letterSpacing) || 0;
        let cx = padX;
        for (const ch of label.toUpperCase()) { x.fillText(ch, cx, base); cx += x.measureText(ch).width + ls; }
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c2);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      }
    };

    // The canvas's place on screen, measured only after a scroll or resize
    // (measuring every draw forced the page's layout each frame).
    let rect: DOMRect | null = null;
    const where = () => (rect ??= canvas.getBoundingClientRect());
    const onScroll = () => { rect = null; };
    window.addEventListener("scroll", onScroll, { passive: true, capture: true });
    const t0 = performance.now();
    const draw = (grow = 1) => {
      const r = where();
      const now = (performance.now() - t0) / 1000;
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(u.res, window.innerWidth, window.innerHeight);
      gl.uniform4f(u.box, r.left, r.top, r.width, r.height);
      gl.uniform1f(u.T, Math.max(28, window.innerWidth * 0.04));
      gl.uniform1f(u.step, Math.floor(now * 12)); // the hero's 12 a second
      gl.uniform1f(u.time, now);
      gl.uniform1f(u.grow, grow);
      gl.uniform4f(u.lab, padX + lw / 2, padY + lh / 2, lw / 2, lh / 2);
      if (tex) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(u.tex, 0); }
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };

    let visible = true, raf = 0, dead = false;
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
    io.observe(link);

    layout();
    const onResize = () => { layout(); rect = null; };
    window.addEventListener("resize", onResize);

    const cleanups: (() => void)[] = [];
    if (mode === "label") {
      // The grow: up to 1.45x, eased every frame, held while hovered (or
      // pressed), eased back down after. The page's own label and underline
      // hide only while this canvas carries them. Draws only while it moves.
      const lineEl = link.querySelector<HTMLElement>("[data-cta-line]");
      // The canvas stays shown and is cleared at rest: switching a WebGL
      // canvas in and out cost a long frame on every hover.
      canvas.style.opacity = "1";
      const carry = (on: boolean) => {
        if (!on) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
        labelEl.style.visibility = on ? "hidden" : "";
        if (lineEl) lineEl.style.visibility = on ? "hidden" : "";
      };
      const BIG = 1.45;
      let g = 1, moving = false, from = 1, to = 1, start = 0, dur = 1;
      const ease = (x: number) => 1 - Math.pow(1 - x, 3);
      const aim = (target: number) => {
        from = g; to = target; start = performance.now();
        dur = ((target > g ? 300 : 220) * Math.abs(target - g)) / (BIG - 1);
      };
      const tick = () => {
        if (dead) return;
        const k = dur > 0 ? Math.min(1, (performance.now() - start) / dur) : 1;
        g = from + (to - from) * ease(k);
        if (k >= 1 && to === 1) { g = 1; carry(false); moving = false; return; }
        draw(g);
        if (k < 1) raf = requestAnimationFrame(tick);
        else moving = false; // held: the last frame stays on the canvas
      };
      const go = () => { if (!moving) { moving = true; cancelAnimationFrame(raf); tick(); } };
      const onEnter = () => { carry(true); aim(BIG); go(); };
      const onLeave = () => { aim(1); go(); };
      link.addEventListener("pointerenter", onEnter);
      link.addEventListener("pointerleave", onLeave);
      cleanups.push(() => {
        link.removeEventListener("pointerenter", onEnter);
        link.removeEventListener("pointerleave", onLeave);
        carry(false);
      });
    } else {
      // The halo: drawn at the hero's 12 a second, only on screen and in a
      // visible tab.
      canvas.style.opacity = "1";
      let lastStep = -1;
      const loop = () => {
        if (dead) return;
        const stp = Math.floor(((performance.now() - t0) / 1000) * 12);
        if (visible && document.visibilityState === "visible" && stp !== lastStep) { lastStep = stp; draw(); }
        raf = requestAnimationFrame(loop);
      };
      loop();
    }

    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onScroll, { capture: true });
      cleanups.forEach((c) => c());
      // Free what this run made, but keep the context: React (dev) mounts
      // twice on the same canvas, and a lost context would come back dead.
      if (tex) gl.deleteTexture(tex);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
    };
  }, [mode, label]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className="pointer-events-none absolute"
      style={{ opacity: 0, transition: "none" }}
    />
  );
}
