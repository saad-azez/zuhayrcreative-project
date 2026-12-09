import { Fragment, type ReactNode } from "react";
import Link from "next/link";
import { COMPANY } from "../lib/company";

/**
 * A page of legal text (Terms of Use, Privacy Policy): for reading, in the
 * same quiet dress as app/about (the gradient, the red display title,
 * hairline rules), with no scene.
 *
 * The form follows the client portal's approved pages (8 Dec 2026): numbered
 * sections, numbered clauses typed at the start of the paragraph, defined
 * terms, and only the effective date at the top (no version number). No foot
 * of its own: the site's footer follows and carries the legal row. Company
 * facts come from app/lib/company.ts, so the registered name, number, office
 * and support line cannot drift between pages.
 */
export interface LegalSection {
  /** Typed with its number, e.g. "1. Who we are". */
  title: string;
  /** Paragraphs before any list. A clause number is typed text at the start. */
  paras?: string[];
  items?: string[];
  /** Paragraphs after the list. */
  after?: string[];
}

const link = "underline decoration-white/30 underline-offset-4 hover:text-white";

/** The company, as the registered documents give it. */
export const LEGAL = {
  who: `${COMPANY.legalName}, a company incorporated in ${COMPANY.incorporatedIn} with limited liability${
    COMPANY.registrationNumber ? `, company registration number ${COMPANY.registrationNumber}` : ""
  }, whose registered office is at ${COMPANY.address.full}`,
  site: "www.zuhayrcreative.org",
};

/** Words in double square brackets become links, so the text stays text. */
const TOKENS: Record<string, ReactNode> = {
  support: (
    <a href={`mailto:${COMPANY.supportEmail}`} className={link}>
      {COMPANY.supportEmail}
    </a>
  ),
  // Every support line, labelled by country, in company.ts's order.
  phone: (
    <>
      {COMPANY.phones.map((p, i) => (
        <span key={p.code}>
          {i > 0 ? ", " : ""}
          {p.country}{" "}
          <a href={p.href} className={link}>
            {p.display}
          </a>
        </span>
      ))}
    </>
  ),
  privacy: (
    <Link href="/privacy" className={link}>
      Privacy Policy
    </Link>
  ),
  terms: (
    <Link href="/terms" className={link}>
      Terms of Use
    </Link>
  ),
};
function rich(text: string): ReactNode {
  return text.split(/\[\[(\w+)\]\]/).map((part, i) => (i % 2 ? <Fragment key={i}>{TOKENS[part] ?? part}</Fragment> : part));
}
const slug = (title: string) => title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export default function LegalPage({
  title,
  effective,
  intro,
  sections,
}: {
  title: string;
  effective: string;
  intro: string;
  sections: LegalSection[];
}) {
  return (
    // data-no-glitch: legal text is simply there. The site's pixelated
    // "glitch appear" (GlitchReveal) is for the showpiece pages; on a policy
    // it reads as a gimmick (Zuhayr, 8 Dec).
    <main
      id="main"
      data-no-glitch
      className="relative isolate w-full overflow-x-hidden px-6 pb-40 pt-28 text-white md:px-12 md:pt-32"
    >
      {/* The page's ground, as app/about's, untouched under every line of
          text. Only the empty strip below the last clause (inside the bottom
          padding, pb-40 = 10rem) fades out, so the seam with the footer is
          blended without changing the ground the text sits on (Zuhayr, 8 Dec:
          blend the seam, don't change the background itself). */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background: "radial-gradient(125% 125% at 50% 0%, #2a0a12 0%, #0a0a0a 60%)",
          WebkitMaskImage: "linear-gradient(to bottom, #000 calc(100% - 9rem), transparent)",
          maskImage: "linear-gradient(to bottom, #000 calc(100% - 9rem), transparent)",
        }}
      />
      <div className="mx-auto max-w-3xl">
        <header>
          <span className="text-xs uppercase tracking-[0.3em] text-white/50 sm:text-sm">Legal</span>
          <h1
            className="mt-3 font-display uppercase leading-[1.05] text-[clamp(2.5rem,8vw,5.5rem)]"
            style={{ color: "#C4010D" }}
          >
            {title}
          </h1>
          <p className="mt-4 text-sm uppercase tracking-[0.18em] text-white/50">{effective}</p>
          <p className="mt-6 leading-relaxed text-white/85">{rich(intro)}</p>
        </header>

        {sections.map((s) => (
          <section key={s.title} aria-labelledby={slug(s.title)} className="mt-12 border-t border-white/15 pt-6">
            <h2 id={slug(s.title)} className="text-lg font-semibold uppercase tracking-[0.12em]">
              {s.title}
            </h2>
            <div className="mt-3 space-y-3 leading-relaxed text-white/70">
              {s.paras?.map((p) => <p key={p}>{rich(p)}</p>)}
              {s.items && (
                <ul className="list-disc space-y-2 pl-5 marker:text-white/30">
                  {s.items.map((it) => (
                    <li key={it}>{rich(it)}</li>
                  ))}
                </ul>
              )}
              {s.after?.map((p) => <p key={p}>{rich(p)}</p>)}
            </div>
          </section>
        ))}

      </div>
    </main>
  );
}
