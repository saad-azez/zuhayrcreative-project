"use client";

import Link from "next/link";

/**
 * Error boundary for every page (Configuration Kits, CON-01: never a dead
 * screen). Without it a render error showed Next's bare "Application error"
 * page. Same look as the 404 page (app/not-found.tsx): a plain line, a way
 * to try again, and a way home.
 */
export default function Error({
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  return (
    <main
      id="main"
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
      <h1 className="font-display uppercase tracking-wide text-[clamp(1.4rem,3.4vw,2.4rem)] text-white">
        Something went wrong
      </h1>
      <p className="max-w-md text-sm leading-relaxed text-white/60 sm:text-base">
        This page didn&apos;t load properly. Try it again, or head back home.
      </p>
      <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => unstable_retry()}
          className="inline-flex items-center gap-2 rounded-full border border-[#C4010D] bg-[#C4010D]/15 px-6 py-3 text-sm uppercase tracking-[0.18em] text-white transition-colors hover:bg-[#C4010D]/30"
        >
          Try again
        </button>
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-6 py-3 text-sm uppercase tracking-[0.18em] text-white transition-colors hover:border-[#C4010D] hover:bg-[#C4010D]/15"
        >
          Back to home
        </Link>
      </div>
    </main>
  );
}
