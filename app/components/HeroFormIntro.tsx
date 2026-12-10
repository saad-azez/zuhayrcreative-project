"use client";

import { useEffect } from "react";
import { useRevealGate } from "../lib/revealGates";
import { hasGPU } from "../lib/gpu";
import { createFormIntro } from "./formIntroEngine";

type FormFlag = { playing: boolean };
type Win = Window & { __heroFormed?: boolean; __formIntro?: FormFlag; __appRevealed?: boolean; __appUncovered?: boolean };

/**
 * Between the welcome loader and the model hero, she builds herself from
 * blocks and resolves into the live hero, on desktops and phones alike (the
 * phone hero frames her the same way: the frame's width, zoomed about her
 * face). See formIntroEngine.ts for the sequence itself.
 *
 * The loader waits for it (a reveal gate), it starts as the loader begins to
 * lift (`app:reveal`), and it is the one that says `app:uncovered`, so the
 * head lift and the headline play only once she is there.
 */
export default function HeroFormIntro() {
  const settleGate = useRevealGate("hero-form");

  useEffect(() => {
    const win = window as Win;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Phones play it too, with fewer blocks and the site's phone resolution cap.
    const small = window.matchMedia("(max-width: 767px)").matches;
    // Only when the visit opens on the hero or the services: a deep link to
    // another section of the home page (/#work, /#end, … from the Careers
    // page, say) gets the normal transition alone (client, 10 Dec). Read here,
    // after the navigation has committed, so the hash is the new page's.
    const hash = window.location.hash;
    const onHeroOrServices = hash === "" || hash === "#" || hash === "#services";
    if (reduced || !hasGPU() || !onHeroOrServices) {
      settleGate();
      return;
    }
    const flag: FormFlag = { playing: true };
    win.__formIntro = flag;
    let over = false;
    const uncover = () => {
      if (over) return;
      over = true;
      flag.playing = false;
      settleGate();
      // Only if the loader is already gone: otherwise it says so itself.
      if (win.__appRevealed && !document.querySelector(".intro-signal")) {
        win.__appUncovered = true;
        window.dispatchEvent(new Event("app:uncovered"));
      }
    };
    // The blocks build is the one on the site. Drafts: ?intro=form (fine points,
    // like sand) and ?intro=blocks2 (boxes that carry her picture, off the loader's bands).
    const asked = new URLSearchParams(window.location.search).get("intro");
    const variant = asked === "blocks2" ? "blocks2" : asked === "form" ? "sand" : "blocks";
    const intro = createFormIntro(document.body, {
      variant,
      count: variant === "sand" ? (small ? 200_000 : 520_000) : small ? 30_000 : 60_000,
      dprCap: small ? 1.5 : 2,
      onReady: settleGate,
      // She looks up the moment she is built, not after the last block has gone.
      onFormed: () => {
        win.__heroFormed = true;
        window.dispatchEvent(new Event("hero:formed"));
      },
      onDone: uncover,
      onFail: uncover,
    });
    const onReveal = () => intro.start();
    if (win.__appRevealed) onReveal();
    else window.addEventListener("app:reveal", onReveal, { once: true });
    return () => {
      window.removeEventListener("app:reveal", onReveal);
      intro.dispose();
      if (win.__formIntro === flag) flag.playing = false;
    };
  }, [settleGate]);

  return null;
}
