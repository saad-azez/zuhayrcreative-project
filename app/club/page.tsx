import type { Metadata } from "next";
import Link from "next/link";
import { pageMetadata } from "../lib/seo";
import ChromaticMetal from "../components/ChromaticMetal";
// import UnicornBackground from "../components/UnicornBackground";
// import ClubSlider from "../components/ClubSlider";

export const metadata: Metadata = pageMetadata({
  path: "/club",
  title: "The Club — Coming soon",
  description: "The Club — an endless strip from Zuhayr Creative's archive. Coming soon.",
  // A placeholder: keep it out of search results until the real page is back.
  robots: { index: false, follow: true },
});

/**
 * The Club — "coming soon" (client, 18 Nov: "change the club page 404 not
 * found to coming soon"). Until then the route called `notFound()` and showed
 * the shared 404 page; now it is a page of its own that answers 200, styled
 * like app/not-found.tsx so the two still read as one family.
 *
 * The slider that was here (ClubSlider) stays in the tree, unmounted. To
 * bring it back, restore the two imports above and return this instead:
 *
 *   <>
 *     <UnicornBackground />
 *     <main className="relative w-full max-w-full overflow-x-hidden">
 *       <ClubSlider />
 *     </main>
 *   </>
 */
export default function ClubPage() {
  return (
    <main id="main"
      className="relative isolate flex min-h-svh w-full flex-col items-center justify-center gap-6 overflow-hidden px-6 text-center"
    >
      {/* The page's ground, as on the legal pages: only its foot fades out (9rem),
          so it blends into the footer with no seam (Zuhayr, 14 Dec: "blend"). */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background: "radial-gradient(125% 125% at 50% 0%, #2a0a12 0%, #0a0a0a 60%)",
          WebkitMaskImage: "linear-gradient(to bottom, #000 calc(100% - 9rem), transparent)",
          maskImage: "linear-gradient(to bottom, #000 calc(100% - 9rem), transparent)",
        }}
      />
      <span className="text-xs uppercase tracking-[0.3em] text-white/50 sm:text-sm">
        The Club
      </span>
      <h1
        className="font-display uppercase leading-[1.05] text-[clamp(3.5rem,14vw,11rem)]"
        style={{ color: "#C4010D" }}
      >
        Coming soon
      </h1>
      {/* Dressed as the site's other buttons are (the idle screen's Resume):
          the shared .liquid-glass skin with its chrome rim, the pixel face,
          the 10px corners and the rolling label (client, 10 Dec). */}
      <Link href="/" className="club-home-btn liquid-glass lg-drop lg-gulp mt-2">
        <ChromaticMetal />
        <span className="club-home-btn__clip">
          <span className="club-home-btn__default">Back to home</span>
          <span className="club-home-btn__hover" aria-hidden>
            Back to home
          </span>
        </span>
      </Link>
      <style>{`
        /* The skin (frost, border, sheen, metal rim) is .liquid-glass's; only
           the type, the size and the brand-red hover are this button's own,
           as they are on .idle-resume-btn. */
        .club-home-btn {
          display: inline-flex;
          align-items: center;
          gap: 0.75rem;
          padding: 0.85rem 2.5rem;
          border-radius: 10px;
          color: #fff;
          font-family: var(--font-departure), ui-monospace, monospace;
          font-size: clamp(0.65rem, 1vw, 0.8rem);
          letter-spacing: 0.3em;
          text-transform: uppercase;
          transition: border-color 0.25s ease, background 0.25s ease, translate 0.25s ease;
        }
        .club-home-btn:hover {
          border-color: rgba(196, 1, 13, 0.6);
          background: rgba(196, 1, 13, 0.12);
          translate: 4px 0;
        }
        .club-home-btn__clip {
          position: relative;
          display: inline-block;
          height: 1.1em;
          overflow: hidden;
          vertical-align: bottom;
        }
        .club-home-btn__default,
        .club-home-btn__hover {
          display: block;
          line-height: 1.1em;
          transition: transform 400ms ease-out;
        }
        .club-home-btn__hover {
          position: absolute;
          inset: 0;
          transform: translateY(100%);
        }
        .club-home-btn:hover .club-home-btn__default { transform: translateY(-100%); }
        .club-home-btn:hover .club-home-btn__hover { transform: translateY(0); }
      `}</style>
    </main>
  );
}
