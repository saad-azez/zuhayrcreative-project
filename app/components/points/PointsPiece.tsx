"use client";

import { useEffect, useRef, useState } from "react";
import { isPhoneDevice, sceneDprCap } from "@/app/lib/device";
import { releaseCanvasContext } from "@/app/lib/webglContexts";
import {
  createPointCloud,
  type PointCloud,
  type PointGraphic,
} from "./pointCloud";
import "@/app/styles/points-piece.css";

/**
 * "Point Studies" — the live work in the Selected Work strip. Opened from its
 * bar, it fills the enlarged view: a cloud of points that gathers into one
 * of our pictures, turns (drag), parts round the cursor, and bursts and
 * gathers again into the next.
 *
 * The pictures are baked by tools/prepare-points.mjs into
 * public/works/points/ — to change the set, edit GRAPHICS there and here.
 * The cloud holds at most four.
 */
/**
 * The cloud is sized for the most detailed picture ("On set"); the other
 * three are built from this share of it — the count they have always had.
 */
const BASE_FILL = 0.46;

export const POINT_GRAPHICS: PointGraphic[] = [
  {
    id: "mark",
    label: "The mark",
    src: "/works/points/mark.webp",
    data: "/works/points/mark-d.png",
    aspect: 768 / 768,
    relief: 0.5,
    lift: 0.12,
    fill: BASE_FILL,
  },
  {
    id: "portrait",
    label: "Portrait",
    src: "/works/points/portrait.webp",
    data: "/works/points/portrait-d.png",
    aspect: 615 / 768,
    relief: 0.4,
    fill: BASE_FILL,
  },
  {
    id: "iris",
    label: "Iris",
    src: "/works/points/iris.webp",
    data: "/works/points/iris-d.png",
    aspect: 768 / 482,
    relief: 0.34,
    fill: BASE_FILL,
  },
  {
    id: "studio",
    label: "On set",
    src: "/works/points/studio.webp",
    data: "/works/points/studio-d.png",
    // The detailed one: baked at 1408 px with a finer depth map, built from
    // the whole cloud, in finer points.
    aspect: 1408 / 786,
    relief: 0.6,
    lift: 0.3,
    fill: 1,
    grain: 0.82,
  },
];

/** A phone's GPU gets a lighter cloud; the picture reads the same. */
const pointCount = () => (isPhoneDevice() ? 320_000 : 700_000);

interface Props {
  /** The enlarged view is closing: fade out ahead of its own exit. */
  leaving?: boolean;
  reducedMotion?: boolean;
  /** ms to wait before the first gather (the view's own entrance). */
  startDelay?: number;
}

export default function PointsPiece({
  leaving = false,
  reducedMotion = false,
  startDelay = 0,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cloudRef = useRef<PointCloud | null>(null);
  const [index, setIndex] = useState(-1);
  const [ready, setReady] = useState<boolean[]>(() =>
    POINT_GRAPHICS.map(() => false),
  );
  const [count, setCount] = useState(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const n = pointCount();
    setCount(n);
    const cloud = createPointCloud(canvas, {
      graphics: POINT_GRAPHICS,
      count: n,
      dprCap: sceneDprCap(),
      reducedMotion,
      startDelay,
      onReady: (i) =>
        setReady((r) => {
          const out = r.slice();
          out[i] = true;
          return out;
        }),
      onChange: setIndex,
    });
    cloudRef.current = cloud;
    return () => {
      cloudRef.current = null;
      cloud.dispose();
      releaseCanvasContext(canvas);
    };
  }, [reducedMotion, startDelay]);

  // Space / arrows turn the page, as a slideshow would.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const cloud = cloudRef.current;
      if (!cloud) return;
      if (e.key === " " || e.key === "ArrowRight") {
        e.preventDefault();
        cloud.next();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        const n = POINT_GRAPHICS.length;
        cloud.go((Math.max(cloud.current(), 0) + n - 1) % n);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const shown = Math.max(index, 0);

  return (
    <div
      className={`ppiece${leaving ? " is-leaving" : ""}`}
      // The enlarged view closes on any click that reaches it; nothing in
      // here is a way out except its ✕ and Escape.
      onClick={(e) => e.stopPropagation()}
    >
      <canvas ref={canvasRef} className="ppiece__gl" />

      <div className="ppiece__meta" aria-hidden>
        <span>
          {count
            ? `${Math.round(
                count * (POINT_GRAPHICS[shown].fill ?? 1),
              ).toLocaleString("en-GB")} points`
            : ""}
        </span>
        <span>
          {String(shown + 1).padStart(2, "0")} /{" "}
          {String(POINT_GRAPHICS.length).padStart(2, "0")}
          <i>{POINT_GRAPHICS[shown].label}</i>
        </span>
        <span className="ppiece__hint">Drag to turn</span>
      </div>

      <div className="ppiece__rail" role="tablist" aria-label="Pictures">
        {POINT_GRAPHICS.map((g, i) => (
          <button
            key={g.id}
            type="button"
            role="tab"
            aria-selected={i === index}
            aria-label={g.label}
            disabled={!ready[i]}
            className={`ppiece__thumb${i === index ? " is-on" : ""}`}
            onClick={() => cloudRef.current?.go(i)}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={g.src} alt="" draggable={false} />
            <span>{String(i + 1).padStart(2, "0")}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
