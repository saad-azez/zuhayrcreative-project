"use client";

import { useRef, useEffect, useState } from "react";
import Image from "next/image";
import UnicornScene from "./UnicornScene";
import { UNICORN_SDK_URL } from "@/app/lib/unicorn";
import MetallicPaint from "./MetallicPaint";
import {
  talkAriaLabel,
  talkLabel,
  useHeroVariant,
} from "@/app/lib/useHeroVariant";
import EmailPlane from "./EmailPlane";
import Link from "next/link";
import { COMPANY } from "@/app/lib/company";
import {
  useUnicornCanvasFade,
  useUnicornGuard,
  useUnicornPerf,
} from "@/app/lib/unicornPerf";
import { useSceneLease } from "@/app/animations/hooks/useNearViewport";
import { createPixelWordReveal } from "./pixelWordReveal";

/* No "Email" / "Office" labels: the client had them taken out. The address
   is plainly an address, and the flag says where the office is. */
const CONTACT_ITEMS = [
  {
    value: "inquiry@zuhayrcreative.org",
    href: "mailto:inquiry@zuhayrcreative.org",
  },
  {
    // The office address. It wraps in a fixed measure and is justified
    // (see the <address> below), so no line breaks are written into it.
    // Non-breaking spaces keep "3 Arbuthnot Road" and "Hong Kong" whole, so
    // the lines fall as building / street and district / city.
    value: COMPANY.address.full
      .replace("3 Arbuthnot Road", "3\u00a0Arbuthnot\u00a0Road")
      .replace("Hong Kong", "Hong\u00a0Kong"),
    flag: true,
  },
];

export default function ContactFooter() {
  const containerRef = useRef<HTMLDivElement>(null);
  // The display wordmark follows the hero's variant: LET'S-TALK on the site
  // as it is, TALK TO US under the two variants being tried (lib/
  // useHeroVariant.ts). Each is its own outlined artwork, the same letters
  // at the same size (public/talk-to-us.svg has how).
  const variant = useHeroVariant();
  const talk = talkLabel(variant);
  const talkArt = variant === "scene" ? "/lets-talk.svg" : "/talk-to-us.svg";
  const [inView, setInView] = useState(false);

  /* ── The tagline resolves out of blocks, a word at a time ──
     The work strip's captions pixelate on hover and the gallery's headline
     pixelates on arrival; this is the same effect with the WORD as its unit,
     so the sentence reads left to right as it sharpens.

     Scroll is the trigger and nothing more: it plays once, on `inView` — the
     footer's own arrival flag, the same one the block's fade-up uses — and
     then runs on its own clock. Tying it to scroll position instead would
     have it run backwards on a nudge upward and sit half-resolved wherever
     the reader stopped, which is the one thing a reveal must not do. */
  const taglineRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    const el = taglineRef.current;
    if (!el) return;
    const reveal = createPixelWordReveal(el);

    // WHEN IT PLAYS. Watched on its OWN box, not the footer's. The footer is
    // taller than a screen and its arrival flag turns over the moment its top
    // edge appears, which is while this line is still well below the fold —
    // the reveal would have played out to nobody. 0.6 means most of the line
    // is on screen before the first word starts to resolve.
    const play = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) reveal.play();
      },
      { threshold: 0.6 },
    );

    // WHEN IT MAY PLAY AGAIN. Not on every entry: scrolling up a little and
    // back down is a twitch, not a return, and re-running the words on it
    // would make the line flicker every time the reader moved. So it is armed
    // again only once the reader is a WHOLE SCREEN clear of it — one section
    // above the footer — which is the same rule the gallery headline's sweep
    // uses for the same reason. The margin does that: it extends the box a
    // full viewport BELOW the fold, so this stops intersecting only when the
    // line is more than one screen away, and coming back down plays it fresh.
    const rearm = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) reveal.reset();
      },
      { rootMargin: "0px 0px 100% 0px" },
    );

    play.observe(el);
    rearm.observe(el);
    return () => {
      play.disconnect();
      rearm.disconnect();
      reveal.dispose();
    };
  }, []);

  // Shared Unicorn policy: device-tiered dpi/scale/fps, paused while the
  // footer is scrolled offscreen, and context-loss self-healing (the browser
  // evicting a WebGL context is what used to leave this scene permanently
  // black until a refresh).
  const sceneWrapRef = useRef<HTMLDivElement>(null);
  const perf = useUnicornPerf();
  const { sceneKey, paused } = useUnicornGuard(sceneWrapRef, true, "contact-footer");
  // The guard keeps a scene running within a 25% margin of the viewport, so
  // it is warm on the way back — and at the foot of the page that margin is
  // exactly where this footer sits, fully hidden behind the end-credits dome
  // yet still drawing every frame. Once it has loaded (the guard's margin
  // also protects the SDK's lazy init, which must not start paused), it
  // stops whenever none of it is on screen. A paused scene keeps its frame
  // and resumes in the frame it reappears.
  const [sceneLoaded, setSceneLoaded] = useState(false);
  const [sceneOnScreen, setSceneOnScreen] = useState(true);
  useEffect(() => {
    const el = sceneWrapRef.current;
    if (!el) return;
    // At the very foot of the page this footer's bottom edge sits on the top
    // of the viewport — touching it, or a fraction of a pixel over it after
    // scroll rounding — which counts as intersecting. So the root is inset
    // a pixel top and bottom: the footer's edges show nothing there anyway
    // (solid black at its foot, the transparent mask at its head).
    const io = new IntersectionObserver(
      ([e]) => setSceneOnScreen(e.isIntersecting),
      { rootMargin: "-1px 0px -1px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  // Hold the canvas transparent until the scene has something to draw, so the
  // maroon base below shows through the load instead of a black rectangle.
  // This footer was the one scene in the app missing the fade — it is why the
  // background here sat black and then "arrived" a beat later.
  useUnicornCanvasFade(sceneWrapRef);
  // Mounted on approach, like FooterScene below — see the note there — and
  // on a phone released again when far (useSceneLease — memory).
  const near = useSceneLease(sceneWrapRef, { label: "Footer" });
  // The "Let's Talk" metallic paint is a WebGL2 context of its own; it was
  // built at page load with nothing gating it. Now on approach, like the
  // scene behind it.
  const ctaRef = useRef<HTMLSpanElement>(null);
  const ctaNear = useSceneLease(ctaRef, { label: "Footer" });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const fadeUp = (delay: number): React.CSSProperties => ({
    opacity: inView ? 1 : 0,
    transform: inView ? "translateY(0)" : "translateY(24px)",
    transition: `opacity 0.8s cubic-bezier(0.16, 1, 0.3, 1) ${delay}ms, transform 0.8s cubic-bezier(0.16, 1, 0.3, 1) ${delay}ms`,
  });

  return (
    // min-h, not a fixed h: the content is ~1002px tall, so on any viewport
    // shorter than that a fixed 100svh box plus overflow-hidden simply cut the
    // bottom off — at 1440x900 the copyright line sat 102px BELOW the visible
    // area, and at 1280x800 202px below. The box now grows to fit whatever the
    // content needs and only ever clips horizontally (the CTA breaks out to
    // full viewport width). The scene layers are inset-0, so they still cover.
    <footer id="end" ref={containerRef} className="footer-lvh relative w-full min-h-[100svh] flex overflow-hidden">
      {/* Footer's own Unicorn Studio scene, faded IN from the top. The top
          ~30% is masked transparent, so there the page-wide UnicornBackground
          shows through and cross-fades into the footer's distinct scene — the
          two backgrounds mix at the seam instead of meeting abruptly, while the
          footer still keeps its own look lower down. */}
      <div
        ref={sceneWrapRef}
        data-unicorn-scene="contact-footer"
        // Opaque below the mask's 30% ramp: the page background is paused
        // while this (and the credits below) hide it (backgroundCover.ts).
        // Keep in step with the mask.
        data-bg-cover="0.3"
        aria-hidden
        className="absolute inset-0 z-0 pointer-events-none"
        style={{
          // Brand-maroon base painted BEHIND the WebGL canvas. If the scene is
          // slow, fails to load, or the browser evicts its context, this shows
          // instead of a black void — the footer stays on-brand red. The scene
          // paints over it once it's up. Masked with the wrapper, so it still
          // cross-fades to the page background at the top seam.
          background:
            "radial-gradient(125% 120% at 50% 38%, #4d101f 0%, #2c0a13 52%, #16070c 100%)",
          // Solid to the foot: masked out there, the page's maroon showed
          // through between the footer and the black end credits below.
          WebkitMaskImage:
            "linear-gradient(to bottom, transparent 0%, #000 30%, #000 100%)",
          maskImage:
            "linear-gradient(to bottom, transparent 0%, #000 30%, #000 100%)",
        }}
      >
        {near && (
          <UnicornScene
            key={sceneKey}
            projectId="koIJ3lJZK1zDcpHfWek7"
            width="100%"
            height="100%"
            scale={perf.scale}
            dpi={perf.dpi}
            fps={perf.fps}
            paused={paused || (sceneLoaded && !sceneOnScreen)}
            onLoad={() => setSceneLoaded(true)}
            lazyLoad
            warmAhead
            sdkUrl={UNICORN_SDK_URL}
          />
        )}
      </div>

      {/* The black hand-off, back (client, 25 Sep): the footer's scene
          fades gradually into solid black at its foot, and the end credits
          below stand on that same black, so the page's maroon never shows
          at the seam. Eased over the last third — a straight ramp read as
          a band. */}
      <div
        aria-hidden
        className="absolute inset-0 z-0 pointer-events-none"
        style={{
          background:
            "linear-gradient(to bottom, rgba(0,0,0,0) 64%, rgba(0,0,0,0.18) 74%, rgba(0,0,0,0.5) 84%, rgba(0,0,0,0.84) 93%, #000 100%)",
        }}
      />

      {/* Content panel — transparent at the top (lets the cross-fade show),
          darkening toward the bottom for text contrast over the scene. */}
      {/* min-h-[100svh] keeps `justify-between` spreading the blocks across a
          full screen when the content is short, while letting the panel grow
          past it rather than clip when it isn't. `overflow-hidden` is gone from
          here — with a growing box there is nothing to clip vertically, and it
          was the second layer doing the cutting. */}
      <div
        className="flex flex-col justify-between items-center w-full min-h-[100svh] relative z-10"
        style={{
          // The legibility wash behind the text: nothing at the top (the
          // cross-fade shows), a dark middle, and nothing again at the foot —
          // the footer used to end on a hard dark edge against the page
          // background where the end-credits dome now begins.
          background:
            "linear-gradient(to bottom, rgba(10,10,10,0) 0%, rgba(10,10,10,0.35) 40%, rgba(10,10,10,0.5) 72%, rgba(10,10,10,0) 100%)",
        }}
      >

        <div className="mx-auto px-4 sm:px-6 md:px-12 py-6 sm:py-8 w-full flex-1 flex flex-col justify-between">
          {/* Tagline */}
          {/* pt clears the fixed top-left navbar toggle. The tagline is centred
              with a max-w-4xl cap, so below ~1090px viewport its left edge
              reaches back into the toggle's corner and the first word
              disappears behind it (the previous tagline lost its opening
              `"Z` the same way). Past xl the text is inset far enough to clear
              it on its own, so the padding drops away. */}
          {/* relative z-10: the paper planes orbit out of the contact row below
              and reach up past this tagline. This block comes FIRST in the DOM,
              so without a stacking position of its own the flock would paint
              over the words. Raised, the planes pass behind it — which is the
              agreed behaviour: they may cross other copy, but never in front
              of it, and never the email label or address at all. */}
          <div
            style={fadeUp(0)}
            className="relative z-10 flex flex-col items-center pt-12 xl:pt-0 pb-4 sm:pb-6"
          >
            <div className="w-12 h-px bg-title-red/40 mb-6" />
            {/* Not a pull-quote any more — it addresses the reader directly,
                so the quotation marks are gone and the size steps down a notch
                from base/lg/xl. */}
            {/* data-no-glitch: this line has its own word-by-word reveal
                above. The site-wide GlitchReveal picked it up as well, so
                it resolved once, then glitched in a second time on scroll. */}
            <p
              ref={taglineRef}
              data-no-glitch
              className="text-foreground text-sm sm:text-base md:text-lg max-w-4xl leading-relaxed tracking-wide text-center font-light italic"
            >
              Crafting digital experiences through design and technology. We
              would love to hear from you, reach out and chat with us if you
              want to collaborate!
            </p>
            <div className="w-12 h-px bg-title-red/40 mt-6" />
          </div>

          {/* Contact Items Row. The padding above and below is the paper
              plane's air: it glides round the whole address (EmailPlane),
              and the room over and under the text is where its circuit's
              top and bottom passes are. Centred, so the address sits level
              with the office beside it now that neither has a label. On a
              phone the two stack, centred like the tagline above: side by
              side, the flag sat 12px off the address's end, right where the
              plane rounds it. */}
          <div
            style={{
              borderTop: "0.5px solid rgba(220, 20, 60, 0.15)",
              borderBottom: "0.5px solid rgba(220, 20, 60, 0.15)",
            }}
            // Row-reverse from lg up: the client (19 Sep) wants the sides
            // swapped on desktop — the email and its plane on the left, the
            // Hong Kong address and flag on the right. Phones keep the stack.
            className="flex flex-col items-center gap-12 pt-16 pb-12 lg:flex-row-reverse lg:justify-between lg:gap-12"
          >
            {CONTACT_ITEMS.map((item, idx) => {
              const isOffice = !!item.flag;
              return (
                <div
                  key={idx}
                  style={fadeUp(50 + idx * 80)}
                  // Phones: the flag sits over the address, both centred
                  // under the email like the rest of the footer (tablets too: side
                  // by side, the address ran into the email at 800px). From lg
                  // the flag goes back beside it, on the left of the row.
                  className={isOffice ? "flex flex-col items-center gap-3 lg:flex-row lg:gap-4" : "flex flex-col"}
                >
                  {isOffice && (
                    <span className="inline-flex items-center" aria-hidden>
                      {/* Animated Hong Kong flag (gif) — rendered with a plain
                          <img> so Next's image optimizer doesn't freeze it. */}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/Hong-Kong_120-animated-flag-gifs.gif"
                        alt="Hong Kong"
                        // Lazy so the server-rendered tag is neither
                        // preloaded nor fetched at page load: this is 200KB
                        // of footer, and on a slow phone it was sharing the
                        // pipe with the app's own code.
                        loading="lazy"
                        className="h-10 w-auto drop-shadow-[0_3px_6px_rgba(0,0,0,0.45)]"
                      />
                    </span>
                  )}
                  <div className="relative flex flex-col">
                    {/* The paper plane glides round the address; `relative`
                        is what its layer positions against. */}
                    {item.href ? <EmailPlane /> : null}
                    {item.href ? (
                      <a
                        href={item.href}
                        className="group/email relative inline-flex w-fit items-center gap-1.5 text-sm sm:text-base font-normal text-foreground transition-colors duration-300 hover:text-title-red break-all sm:break-normal"
                      >
                        <span className="relative">
                          {item.value}
                          {/* Resting hairline so the address reads as
                              interactive at a glance, with a brand-red rule
                              that wipes across it left→right on hover. */}
                          <span
                            aria-hidden
                            className="pointer-events-none absolute -bottom-0.5 left-0 h-px w-full bg-white/20"
                          />
                          <span
                            aria-hidden
                            className="pointer-events-none absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-title-red transition-transform duration-500 ease-out group-hover/email:scale-x-100"
                          />
                        </span>
                        {/* Arrow slides in on hover — the same idiom as the
                            "A concern of Zuhayr Holdings →" link below. */}
                        <span
                          aria-hidden
                          className="inline-block -translate-x-1 opacity-0 transition-all duration-300 ease-out group-hover/email:translate-x-0 group-hover/email:opacity-100"
                        >
                          &rarr;
                        </span>
                      </a>
                    ) : (
                      <address
                        // Justified in a fixed measure: both edges straight,
                        // and the last line centred on a phone (matching the
                        // centred footer) or flush left on desktop, where
                        // the address opens the row. The measure (39ch) fits
                        // the longest line, so justifying adds only small gaps.
                        className="not-italic w-full max-w-[39ch] text-justify [text-align-last:center] lg:[text-align-last:left] [hyphens:none] text-[0.8125rem] max-[359px]:text-[0.7rem] sm:text-base font-normal leading-relaxed text-foreground-muted"
                      >
                        {item.value}
                      </address>
                    )}
                  </div>
                  {/* The support lines, under the email: one per line, the
                      country before the number (Zuhayr, 8 Dec 2026). Outside
                      the plane's box, so its circuit round the email stays
                      as it was: they start below the plane's lowest pass
                      (globals.css .email-plane: 54px under the text, 46px
                      on a phone). Numbers come from lib/company.ts only. */}
                  {item.href ? (
                    <ul className="mt-14 flex flex-col gap-2 text-[0.8125rem] sm:text-sm text-foreground">
                      {COMPANY.phones.map((p) => (
                        <li key={p.code} className="flex items-baseline gap-3">
                          <span className="w-[4.5rem] text-xs tracking-[0.18em] uppercase text-foreground-muted">
                            {p.country}
                          </span>
                          <a
                            href={p.href}
                            className="tabular-nums transition-colors duration-300 hover:text-title-red"
                          >
                            {p.display}
                          </a>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              );
            })}
          </div>

          {/* LET'S-TALK CTA — breakout to full viewport width. Carries the
              "accepting new projects" motion at display scale: a pulsing
              brand-red status dot, and a brand-red gradient that wipes across
              the word left→right on hover. */}
          {/* data-no-glitch: the wordmark is a canvas built on approach, so
              when GlitchReveal scans the page this block holds only text
              (the sr-only label and the hover badge) and it was glitched in
              on top of its own fade, showing the wordmark twice. */}
          <div
            data-no-glitch
            style={fadeUp(200)}
            // The hover badge is in the flow under the wordmark (below), so
            // this block is exactly as tall as both and nothing under it can
            // be overlapped. It used to hang absolutely under the wordmark
            // with a guessed pb-10 of room, which on phones left the pill
            // ~12px off the "A trading name of…" line (client, 10 Dec).
            className="relative left-1/2 right-1/2 -translate-x-1/2 w-screen pt-2 sm:pt-4 flex justify-center"
          >
            <a
              href="/contact"
              aria-label={talkAriaLabel(variant)}
              data-corner-dock-avoid
              className="group relative inline-flex flex-col items-center justify-center transition-transform duration-500 hover:scale-[1.01]"
            >
              {/* Display word rendered with the liquid-metal shader in
                  silver-chrome (client note: the earlier red tint read as fire
                  rather than metal — neutral light/dark with a faint cool-steel
                  tint restores the liquid-metal look). The container keeps the
                  SVG's 10:3 aspect so the wordmark isn't distorted. A hidden
                  text layer keeps it accessible. */}
              {/* Sized against viewport WIDTH only, deliberately.
                  A `78vh` term was added here to keep the footer inside one
                  screen, but it bound on every desktop and on landscape
                  tablets — the two cases where this is the display element —
                  cutting the wordmark to 23vh tall (702px wide at 1440×900,
                  down from 1200px). It also did not achieve what it was for:
                  measured on short viewports (1366×768, 1280×800, 1180×820)
                  the footer content overflows one screen either way, so the
                  cap was paying real display scale for nothing. Vertical fit,
                  if it needs solving, belongs in this column's own spacing. */}
              <span ref={ctaRef} className="relative block min-h-0 w-[min(94vw,1200px)] aspect-[10/3] overflow-hidden">
                <span className="sr-only">{talk}</span>
                {ctaNear && (
                <MetallicPaint
                  imageSrc={talkArt}
                  seed={42}
                  scale={4}
                  patternSharpness={1}
                  noiseScale={0.5}
                  speed={0.3}
                  liquid={0.75}
                  mouseAnimation={false}
                  brightness={2}
                  contrast={0.5}
                  refraction={0.01}
                  blur={0.015}
                  chromaticSpread={2}
                  fresnel={1}
                  angle={0}
                  waveAmplitude={1}
                  distortion={1}
                  contour={0.2}
                  lightColor="#ffffff"
                  darkColor="#000000"
                  tintColor="#dfe6ee"
                />
                )}
              </span>

              {/* "Accepting new projects" badge — revealed on hover of the CTA,
                  bouncing in on a liquid-glass pill with a pinging outer ring +
                  pulsing brand-red dot. In the flow, not absolute: its room
                  is always kept, so showing it moves nothing and covers
                  nothing, at every width. */}
              <span className="pointer-events-none relative z-20 mt-3 sm:mt-4">
                <span
                  aria-hidden
                  className="liquid-glass lg-drop-hover inline-flex items-center gap-2 whitespace-nowrap rounded-lg px-3.5 py-2 text-[0.8rem] font-medium normal-case tracking-normal text-white opacity-0 transition-opacity duration-300 ease-out group-hover:opacity-100"
                >
                  <span className="relative flex h-2.5 w-2.5 shrink-0">
                    <span className="absolute inline-flex h-full w-full rounded-full bg-[#ff2a45] opacity-90 animate-ping" />
                    <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#ff2a45] shadow-[0_0_10px_2px_rgba(255,42,69,0.9)] animate-pulse" />
                  </span>
                  {/* An element, not a bare text node, so the bud's content
                      blur-in (which addresses the badge's children) takes it. */}
                  <span>Accepting new projects</span>
                </span>
              </span>
            </a>
          </div>

          {/* Bottom Bar — logo on top, text stacked below, divider, copyright */}
          <div
            style={fadeUp(300)}
            className="flex flex-col items-center justify-center gap-3 sm:gap-4 pt-6 sm:pt-8 text-center"
          >
            {/* Outer group: hovering logo OR text scales the logo AND colours
                the text link — both activate together as one unit. */}
            <div className={`group flex flex-col items-center gap-0.5 sm:gap-1${COMPANY.showParent ? " cursor-pointer" : ""}`}>
              {/* Logo — nudged down and sits close to the text below it.
                  Shown only while the site names its parent (COMPANY.showParent). */}
              {COMPANY.showParent && (
              <span className="footer-logo mt-3 sm:mt-4 transition-transform duration-300 ease-out group-hover:scale-110">
                <span className="footer-logo__inner">
                  <Image
                    src="/zuhayr-holdings-white.png"
                    alt="Zuhayr Holdings"
                    width={176}
                    height={176}
                    className="footer-logo__img"
                  />
                </span>
              </span>
              )}

              {/* Concern + trading text — stacked centered under logo */}
              <div className="flex flex-col items-center gap-2 leading-tight">
                {COMPANY.showParent && (
                <a
                  href={COMPANY.parent.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm sm:text-base text-foreground-muted group-hover:text-title-red transition-colors"
                >
                  A concern of Zuhayr Holdings
                  {/* Nudges on its own, all the time, as the hero's Let's
                      Talk arrow does — not only on hover. */}
                  <span
                    aria-hidden
                    className="inline-block motion-safe:animate-[heroArrowNudge_0.8s_ease-in-out_infinite]"
                  >
                    &rarr;
                  </span>
                </a>
                )}
                <span className="text-xs sm:text-sm text-foreground-subtle">
                  {/* The company number is back beside the entity for the
                      payment provider's review (Zuhayr, 14 Dec 2026; it was
                      taken out on 8 Dec). Also in /terms 1.1. */}
                  A trading name of {COMPANY.legalName}, incorporated in {COMPANY.incorporatedIn} · Company no.{" "}
                  {COMPANY.registrationNumber}.
                </span>
              </div>
            </div>

            {/* Divider */}
            <div className="w-full h-px bg-title-red/15 my-1 sm:my-2" />

            {/* Copyright */}
            {/* Tracking is tightened on phones. At 0.18em the line measures
                ~356px against the 358px the 390px viewport leaves after the
                page padding, so it wrapped "reserved." onto a second line —
                two lines of legal text stacked under the credits, at the very
                bottom edge of the screen. The wide tracking is the look, so it
                comes back at sm and up where there is room for it. */}
            {/* The legal links (a payment provider reads the site for them:
                Configuration Kits LEG-31). Same quiet dress as the copyright
                under them. The support lines sit under the email above. */}
            {/* Where payment happens, beside the Portal's terms and refund links
                (Zuhayr, 14 Dec 2026, for the payment provider's review). */}
            <p className="text-xs sm:text-sm text-foreground-subtle text-center">
              Engagements are invoiced and settled through our private client portal.
            </p>
            <nav
              aria-label="Legal"
              className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-xs sm:text-sm text-foreground-subtle tracking-[0.08em] sm:tracking-[0.18em] uppercase"
            >
              <Link href="/privacy" className="hover:text-title-red transition-colors">
                Privacy
              </Link>
              <Link href="/terms" className="hover:text-title-red transition-colors">
                Terms
              </Link>
              {/* The client Portal's own pages: engagements are bought and paid
                  for there, never on this site (Zuhayr, 14 Dec 2026). */}
              {COMPANY.portalLegal.map((l) => (
                <a key={l.href} href={l.href} target="_blank" rel="noopener" className="hover:text-title-red transition-colors">
                  {l.label}
                </a>
              ))}
            </nav>
            <span className="text-xs sm:text-sm text-foreground-subtle tracking-[0.08em] sm:tracking-[0.18em] uppercase">
              &copy; Zuhayr Creative. All rights reserved.
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}

/* ── 3D Map Pin SVG ───────────────────────────────────────────────── */
function MapPin3D() {
  const uid = "mp";
  return (
    <svg viewBox="0 0 48 60" xmlns="http://www.w3.org/2000/svg">
      <defs>
        {/* Body shading — bright top-left → deep maroon bottom-right */}
        <linearGradient
          id={`${uid}-body`}
          x1="0.2"
          y1="0.05"
          x2="0.85"
          y2="0.95"
        >
          <stop offset="0" stopColor="#ff5a7a" />
          <stop offset="0.45" stopColor="#dc143c" />
          <stop offset="1" stopColor="#3a0010" />
        </linearGradient>
        {/* Specular highlight on the upper-left curve */}
        <radialGradient
          id={`${uid}-hl`}
          cx="0.35"
          cy="0.22"
          r="0.32"
        >
          <stop offset="0" stopColor="rgba(255,255,255,0.85)" />
          <stop offset="1" stopColor="rgba(255,255,255,0)" />
        </radialGradient>
        {/* Rim shadow — darkens the silhouette edges */}
        <radialGradient
          id={`${uid}-rim`}
          cx="0.5"
          cy="0.45"
          r="0.55"
        >
          <stop offset="0.55" stopColor="rgba(0,0,0,0)" />
          <stop offset="1" stopColor="rgba(0,0,0,0.55)" />
        </radialGradient>
        {/* Inner socket gradient */}
        <radialGradient
          id={`${uid}-socket`}
          cx="0.5"
          cy="0.42"
          r="0.55"
        >
          <stop offset="0" stopColor="#1a0008" />
          <stop offset="0.6" stopColor="#36000f" />
          <stop offset="1" stopColor="#6a001b" />
        </radialGradient>
        {/* Bead inside socket */}
        <radialGradient
          id={`${uid}-bead`}
          cx="0.4"
          cy="0.35"
          r="0.6"
        >
          <stop offset="0" stopColor="#ffd1d8" />
          <stop offset="0.5" stopColor="#ff5a7a" />
          <stop offset="1" stopColor="#8a0020" />
        </radialGradient>
      </defs>

      {/* Pin body */}
      <path
        d="M24 2 C13 2 5 9.5 5 19.5 C5 31 17.5 47 24 58 C30.5 47 43 31 43 19.5 C43 9.5 35 2 24 2 Z"
        fill={`url(#${uid}-body)`}
      />
      {/* Rim shadow overlaid on body */}
      <path
        d="M24 2 C13 2 5 9.5 5 19.5 C5 31 17.5 47 24 58 C30.5 47 43 31 43 19.5 C43 9.5 35 2 24 2 Z"
        fill={`url(#${uid}-rim)`}
      />
      {/* Highlight gloss on upper-left */}
      <path
        d="M24 2 C13 2 5 9.5 5 19.5 C5 25 8 31 12 36 C9 28 10 18 16 11 C19.5 6.5 23.5 4.5 28 4 C26.7 2.8 25.4 2 24 2 Z"
        fill={`url(#${uid}-hl)`}
        opacity="0.7"
      />
      {/* Inner socket — gives depth to the hole */}
      <ellipse
        cx="24"
        cy="20"
        rx="9"
        ry="9.5"
        fill={`url(#${uid}-socket)`}
      />
      {/* Bead inside socket */}
      <circle cx="24" cy="19.5" r="6" fill={`url(#${uid}-bead)`} />
      {/* Tiny sparkle highlight on bead */}
      <ellipse
        cx="21.5"
        cy="17"
        rx="2.2"
        ry="1.3"
        fill="rgba(255,255,255,0.85)"
      />
    </svg>
  );
}

