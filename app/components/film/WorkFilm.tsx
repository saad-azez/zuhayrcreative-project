"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import "@/app/styles/work-film.css";

/**
 * A work shown as a short film (Selected Work, pilot: the Portfolio bar).
 *
 * The enlarged view of a bar holds this instead of a still: three to five
 * shots recorded from the real site, each a muted loop that plays once and
 * cuts to the next, round and round. No device frames and no browser chrome:
 * the work fills the plate. The only furniture is a row of hairline ticks, one
 * per shot, the current one filling as it plays; a tick is also a way to jump.
 *
 * Cuts are cuts. Two <video> elements take turns, the idle one already holding
 * the next shot's first frame, so nothing flashes between them.
 */
export interface FilmShot {
  src: string;
  /** What the shot shows, in a word or two (the tick's label). */
  label: string;
}

/** One steady top-to-bottom scroll of the site at each screen size. */
export interface FilmViews {
  desktop: string;
  tablet: string;
  phone: string;
}
/** How the site is listed in search: its own title and description. */
export interface FilmListing {
  /** Left out when the work has no public address yet. */
  site?: string;
  title: string;
  description: string;
}
type Mode = "film" | keyof FilmViews;
/**
 * The heights each kind of clip was built in. `/works/x/cut-1.mp4` then lives
 * as `/works/x/cut-1-1080.mp4`, `-1440`, `-2160`, and the view plays the
 * smallest one that still fills the plate in the screen's own pixels: sharp on
 * a large 2x display, and a phone never downloads the 4K file.
 */
export interface FilmSizes {
  film: number[];
  desktop: number[];
  tablet: number[];
  phone: number[];
}
const sized = (src: string, heights: number[] | undefined, need: number) => {
  if (!heights?.length) return src;
  const sorted = [...heights].sort((a, b) => a - b);
  const h = sorted.find((x) => x >= need * 0.92) ?? sorted[sorted.length - 1];
  return src.replace(/\.mp4$/, `-${h}.mp4`);
};

// The four tiles under the plate: the film, then the page at each size. The
// glyphs are button marks only; nothing is ever drawn round the site itself.
const MODES: { id: Mode; label: string; icon: React.ReactNode }[] = [
  { id: "film", label: "Film", icon: <path d="M18 14.5v19l15-9.5z" /> },

  {
    id: "desktop",
    label: "Desktop",
    icon: (
      <>
        <rect x="5" y="9" width="38" height="24" rx="1.5" />
        <path d="M24 33v6M16 39h16" />
      </>
    ),
  },
  {
    id: "tablet",
    label: "Tablet",
    icon: (
      <>
        <rect x="12" y="6" width="24" height="36" rx="2.5" />
        <path d="M22.5 38h3" />
      </>
    ),
  },
  {
    id: "phone",
    label: "Phone",
    icon: (
      <>
        <rect x="16" y="6" width="16" height="36" rx="3" />
        <path d="M22.5 9.5h3" />
      </>
    ),
  },
];

interface Props {
  shots: FilmShot[];
  /** With these, the plate gains its tiles: Film, Desktop, Tablet, Phone. */
  views?: FilmViews;
  sizes?: FilmSizes;
  listing?: FilmListing;
  /** Stand the tiles in a column beside the plate (left or right) instead of
   *  in a row under it: the plate takes the height the row gave up, and the
   *  works do not all share one layout. Phones keep the row. */
  rail?: "left" | "right";
  /** Where the work lives: the one way out of the film, to the thing itself. */
  href?: string;
  /** The bar's picture: held, softened, in the plate until the first video
   *  frame is there, so the view never opens on a black box. */
  poster?: string;
  /** The enlarged view is closing: fade out ahead of its own exit. */
  leaving?: boolean;
  reducedMotion?: boolean;
}

export default function WorkFilm({ shots: allShots, views, sizes, listing, rail, href, poster, leaving = false, reducedMotion = false }: Props) {
  // How tall the plate is drawn here, in the screen's own pixels: measured
  // once, as the view opens (a size is not swapped mid-film on a resize).
  const plate = useRef<HTMLDivElement>(null);
  const [need, setNeed] = useState(0);
  useLayoutEffect(() => {
    const el = plate.current;
    if (el) setNeed(Math.max(1, el.getBoundingClientRect().height * (window.devicePixelRatio || 1)));
  }, []);
  // Nothing loads until the plate has been measured.
  const shots = useMemo(
    () => (need ? allShots.map((s) => ({ ...s, src: sized(s.src, sizes?.film, need) })) : []),
    [allShots, sizes, need],
  );
  const a = useRef<HTMLVideoElement>(null);
  const b = useRef<HTMLVideoElement>(null);
  const view = useRef<HTMLVideoElement>(null);
  const ticks = useRef<HTMLDivElement>(null);
  // A work may have no cut film (a simple scroll-based site: The Pit, Zuhayr,
  // 8 Dec): then the desktop scroll is what plays first, there is no Film
  // tile, and the shot counter and ticks are not drawn.
  const hasFilm = allShots.length > 0;
  // "film" = the cut film (the default); otherwise the page scrolled at a size.
  const [mode, setMode] = useState<Mode>(hasFilm ? "film" : "desktop");
  // Which element is on show, and which shot it holds.
  const front = useRef<0 | 1>(0);
  const [index, setIndex] = useState(0);
  const [onA, setOnA] = useState(true);
  // Whether the video on show has a frame up. Until it does, the poster
  // covers the plate; it fades off as the video arrives.
  const [ready, setReady] = useState(false);

  const play = useCallback(
    (i: number) => {
      const n = shots.length;
      const next = ((i % n) + n) % n;
      const els = [a.current, b.current];
      const showing = els[front.current];
      const idle = els[front.current ? 0 : 1];
      if (!showing || !idle) return;
      const start = () => {
        idle.currentTime = 0;
        const go = () => {
          front.current = front.current ? 0 : 1;
          setOnA(front.current === 0);
          setIndex(next);
          showing.pause();
          // The one now idle takes the shot after, ready on its first frame.
          const after = shots[(next + 1) % n].src;
          if (!showing.src.endsWith(after)) showing.src = after;
          showing.load();
        };
        if (reducedMotion) return go();
        idle.play().then(go, go);
      };
      if (!idle.src.endsWith(shots[next].src)) {
        idle.src = shots[next].src;
        idle.addEventListener("loadeddata", start, { once: true });
        idle.load();
      } else if (idle.readyState >= 2) start();
      else idle.addEventListener("loadeddata", start, { once: true });
    },
    [shots, reducedMotion],
  );

  // First shot, and the one after it waiting behind.
  useEffect(() => {
    const first = a.current;
    const second = b.current;
    if (!first || !second || !shots.length) return;
    first.src = shots[0].src;
    // The shot after waits until the first is playing: loaded together, the
    // two shared the connection and the decoder, and the first frame came
    // later for it (and the opening stuttered on a slower device).
    const queueSecond = () => {
      second.src = shots[1 % shots.length].src;
      second.load();
    };
    first.addEventListener("playing", queueSecond, { once: true });
    if (reducedMotion) first.addEventListener("loadeddata", queueSecond, { once: true });
    else first.play().catch(() => {});
    return () => {
      first.removeEventListener("playing", queueSecond);
      first.removeEventListener("loadeddata", queueSecond);
      for (const v of [first, second]) {
        v.pause();
        v.removeAttribute("src");
        v.load();
      }
    };
  }, [shots, reducedMotion]);

  // The current tick fills with the shot's own time. One style write a frame,
  // and only while a shot is actually playing.
  useEffect(() => {
    if (!hasFilm) return;
    let raf = 0;
    const tick = () => {
      const v = front.current ? b.current : a.current;
      const bar = ticks.current;
      if (v && bar && v.duration) bar.style.setProperty("--wfilm-t", Math.min(1, v.currentTime / v.duration).toFixed(4));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [hasFilm]);

  // A size tile swaps the film for that size's scroll; Film brings it back.
  // The film's two elements are only paused, so it carries on where it was.
  useEffect(() => {
    const v = view.current;
    if (mode === "film") {
      if (v) {
        v.pause();
        v.removeAttribute("src");
        v.load();
      }
      const shot = front.current ? b.current : a.current;
      if (shot && shot.src && !reducedMotion) shot.play().catch(() => {});
      return;
    }
    a.current?.pause();
    b.current?.pause();
    // Not before the plate is measured: the size is picked from it.
    if (!v || !views || !need) return;
    // A narrow page is drawn at 94% of the plate's height.
    v.src = sized(views[mode], sizes?.[mode], mode === "desktop" ? need : need * 0.94);
    v.load();
    if (!reducedMotion) v.play().catch(() => {});
  }, [mode, views, sizes, need, reducedMotion]);

  useEffect(() => {
    if (!leaving) return;
    a.current?.pause();
    b.current?.pause();
    view.current?.pause();
  }, [leaving]);

  // Read at the moment a shot ends, not when this rendered.
  const live = useRef({ index, leaving, mode });
  useEffect(() => {
    live.current = { index, leaving, mode };
  }, [index, leaving, mode]);
  // The video on show has started: drop the poster.
  const shown = useCallback(
    (e: React.SyntheticEvent<HTMLVideoElement>) => {
      const v = e.currentTarget;
      const onShow = live.current.mode === "film" ? (front.current ? b.current : a.current) : view.current;
      if (v !== onShow) return;
      setReady(true);
    },
    [],
  );
  const pick = (m: Mode) => {
    if (m === mode) return;
    // Back to a film that already holds its frame: no poster in between.
    const shot = front.current ? b.current : a.current;
    setReady(m === "film" && !!shot && shot.readyState >= 2);
    setMode(m);
  };
  // The page's water (FluidCursor) is drawn on the video on show: the trail
  // that ran over the Selected Work bars, moved here (client, 10 Dec). The
  // film fills the plate; a size's scroll is its own (narrower) box. Not
  // before the video has a frame, and handed back as the view closes.
  useEffect(() => {
    if (!ready || leaving || reducedMotion) return;
    const el = mode === "film" ? plate.current : view.current;
    if (!el) return;
    window.dispatchEvent(new CustomEvent("app:water-stage", { detail: { el } }));
    return () => {
      window.dispatchEvent(new CustomEvent("app:water-stage", { detail: { el: null } }));
    };
  }, [ready, leaving, reducedMotion, mode]);
  const ended = useCallback(
    (which: 0 | 1) => {
      if (which === front.current && !live.current.leaving && live.current.mode === "film") play(live.current.index + 1);
    },
    [play],
  );

  return (
    <div className={`wfilm${leaving ? " is-leaving" : ""}${views ? " wfilm--bento" : ""}${hasFilm ? "" : " wfilm--nofilm"}${rail ? ` wfilm--rail wfilm--rail-${rail}` : ""}`} data-mode={mode} onClick={(e) => e.stopPropagation()}>
      <div className="wfilm__stage">
        {/* data-fluid-noclick: the page's click splash stays off the video;
            its water is the trail that follows the pointer (client, 10 Dec). */}
        <div className={`wfilm__plate${ready ? " is-ready" : ""}`} ref={plate} data-fluid-noclick>
          {/* No crossOrigin on these, on purpose: a CORS-mode video plays
              through a slower path in Chrome for as long as it is on screen
              (measured: the opening fell from 60 fps to ~45). */}
          {hasFilm && <video ref={a} className={`wfilm__shot${onA ? " is-on" : ""}`} muted playsInline preload="auto" onEnded={() => ended(0)} onPlaying={shown} onLoadedData={reducedMotion ? shown : undefined} aria-hidden />}
          {hasFilm && <video ref={b} className={`wfilm__shot${onA ? "" : " is-on"}`} muted playsInline preload="auto" onEnded={() => ended(1)} onPlaying={shown} onLoadedData={reducedMotion ? shown : undefined} aria-hidden />}
          {views && <video ref={view} className="wfilm__view" muted playsInline loop preload="none" onPlaying={shown} onLoadedData={reducedMotion ? shown : undefined} aria-hidden />}
          {/* The bar's picture, softened, until the video is up (crossOrigin
              matches the bar's own <img>, so this reuses its decoded copy). */}
          {poster && (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="wfilm__poster" src={poster} alt="" crossOrigin="anonymous" decoding="async" aria-hidden />
          )}
        </div>
        {views && (
          <div className="wfilm__row">
            {MODES.filter((m) => hasFilm || m.id !== "film").map((m) => (
              <button key={m.id} type="button" className="wfilm__pick" aria-pressed={mode === m.id} onClick={() => pick(m.id)}>
                <svg viewBox="0 0 48 48" aria-hidden>
                  {m.icon}
                </svg>
                <span>{m.label}</span>
              </button>
            ))}
            {listing && (
              <div className="wfilm__listing">
                <span className="wfilm__listing-label">Search listing</span>
                <div>
                  {listing.site && <span className="wfilm__listing-site">{listing.site}</span>}
                  <strong>{listing.title}</strong>
                  <p>{listing.description}</p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
      {href && (
        <a className="wfilm__visit" href={href} target="_blank" rel="noopener">
          Visit the site <span aria-hidden>↗</span>
        </a>
      )}
      {hasFilm && (
      <div className="wfilm__foot">
        <span className="wfilm__count">
          {String(index + 1).padStart(2, "0")}
          <i>{allShots[index]?.label}</i>
        </span>
        <div className="wfilm__ticks" ref={ticks} role="tablist" aria-label="Shots">
          {allShots.map((s, i) => (
            <button
              key={s.src}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={`Shot ${i + 1}: ${s.label}`}
              className={`wfilm__tick${i === index ? " is-on" : i < index ? " is-done" : ""}`}
              onClick={() => i !== index && play(i)}
            />
          ))}
        </div>
      </div>
      )}
    </div>
  );
}
