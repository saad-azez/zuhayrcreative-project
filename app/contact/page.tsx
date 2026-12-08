"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import UnicornBackground from "../components/UnicornBackground";
import BriefDrawer from "../components/BriefDrawer";

// The desk is WebGL: client only, and its code stays out of the first load.
const BriefDesk = dynamic(() => import("../components/BriefDesk"), { ssr: false });

export default function ContactPage() {
  // Counts sends: each one makes every paper plane on the desk take off.
  const [flock, setFlock] = useState(0);

  // No water ripple from the cursor over the desk, nor over the black it
  // hands to the footer: the desk has its own pointer effect (the planes).
  // Published as the body class FluidCursor already reads (as the hero does),
  // re-checked on scroll so it stays right when the page moves under a still
  // cursor; one layout read a frame at most.
  const stageRef = useRef<HTMLElement>(null);
  useEffect(() => {
    let x = -1;
    let y = -1;
    let raf = 0;
    const check = () => {
      raf = 0;
      const stage = stageRef.current;
      if (!stage) return;
      const top = stage.getBoundingClientRect().top;
      const foot = document.getElementById("end")?.getBoundingClientRect();
      const bottom = foot ? foot.top + foot.height * 0.36 : stage.getBoundingClientRect().bottom;
      document.body.classList.toggle("fluid-quiet", x >= 0 && y >= top && y <= bottom);
    };
    const queue = () => {
      if (!raf) raf = requestAnimationFrame(check);
    };
    const move = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
      // Straight away, before the ripple's own listener sees this move.
      cancelAnimationFrame(raf);
      check();
    };
    window.addEventListener("pointermove", move, { capture: true, passive: true });
    window.addEventListener("pointerdown", move, { capture: true, passive: true });
    window.addEventListener("scroll", queue, { passive: true });
    return () => {
      window.removeEventListener("pointermove", move, { capture: true });
      window.removeEventListener("pointerdown", move, { capture: true });
      window.removeEventListener("scroll", queue);
      cancelAnimationFrame(raf);
      document.body.classList.remove("fluid-quiet");
    };
  }, []);

  return (
    <>
      <UnicornBackground />

      <main id="main" className="relative w-full max-w-full min-h-screen overflow-x-hidden">
        {/* The title, across the top; edge padding matches the hero. */}
        <section className="w-full px-[clamp(1.25rem,5vw,8rem)] pt-32 sm:pt-36 lg:pt-40">
          <p className="text-xs sm:text-sm font-medium tracking-[0.3em] uppercase text-title-red mb-6">
            Get in Touch
          </p>
          <div className="grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-8 lg:gap-20 items-end">
            <h1 className="font-display uppercase font-bold text-[clamp(2.4rem,6.2vw,5.5rem)] leading-[1.18] tracking-[-0.02em] text-foreground">
              Let&apos;s build something{" "}
              <span className="text-title-red">remarkable</span>.
            </h1>
            <p className="text-base sm:text-lg text-foreground-muted leading-relaxed max-w-xl lg:pb-3">
              Every project starts with a conversation. Fill in the brief on
              the desk below and we&apos;ll get back within 24 hours.
            </p>
          </div>
        </section>

        {/* The desk (3D) with the brief lifted off it. */}
        <section ref={stageRef} className="bstage">
          <BriefDesk flock={flock} />
          <BriefDrawer onSent={() => setFlock((n) => n + 1)} />
        </section>
      </main>
    </>
  );
}
