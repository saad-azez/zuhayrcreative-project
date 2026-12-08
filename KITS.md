# KITS — Zuhayr Creative (zuhayrcreative.org)        last run: 27 Nov 2026, "Zuhayr Creative" session (Opus 5.5)
Kit version: 27 Nov 2026 (all six kits); SEO and AEO/GEO kits from ZASHFIRE main 6412ce336, run the same day
Asked by: ZASHFIRE main (Main 13) at Zuhayr's word. The footer-signature rule does not apply (Creative is the maker).
Checked against: the LIVE site (https://www.zuhayrcreative.org, origin/main) plus the repo's source. This file is not
committed yet (the repo belongs to the dev, saad-azez; commits and PRs need Zuhayr's yes).

## What the site is (for picking tags)
Next.js 16 on Vercel. Marketing site with heavy WebGL/3D (`3D`, `motion`), one server action: the contact form
(`server`, mails through Resend). No sign-in, no money, no uploads, no AI calls in the site itself. Tags that apply:
`all`, `static-site`, `server` (contact action only), `motion`, `3D`. Not applicable: `sign-in`, `money`, `uploads`,
`AI`, `documents` (every item carrying only those tags is n/a and not listed one by one).

## Security
| Item | State | Note |
|---|---|---|
| Security headers (SEC-48) | done | Live: HSTS 2 y + preload, CSP (object-src none, frame-ancestors none, form-action self, base-uri self), XFO DENY, nosniff, Referrer-Policy, Permissions-Policy, COOP. CSP still allows 'unsafe-inline' + 'unsafe-eval' in script-src (Next + Unicorn need them today). |
| Output escaping (SEC-17/18) | done | Contact mail: one `escapeHtml` covering & < > " ' on every field (app/contact/actions.ts). |
| Mail header injection | done | `oneLine()` strips CR/LF from anything in the subject. |
| Remote scripts (SEC-20) | done | One: Unicorn Studio SDK from cdn.jsdelivr.net, pinned to v2.2.6 with an `integrity` hash (UnicornScene.tsx, gpuProbe.ts); host is in the CSP. No other remote script, no third-party iframes. |
| Secrets not in the bundle (SEC-2x) | done | Scanned 1.1 MB of live JS chunks for key shapes (re_, sk-, AIza, ghp_, RESEND_API_KEY): none. RESEND key is server-only env. |
| Contact form abuse limit | open (partial) | Honeypot field + an in-memory per-IP limit, which resets per serverless instance (the code itself says "speed bump"). Hard limit needs a Vercel Firewall rate-limit rule on POST /contact: dashboard work for the dev/Zuhayr. |
| Dependencies pinned (SEC-2x) | open | next and react exact; three and 18 others use `^` ranges; no `.npmrc` with `ignore-scripts`, no minimum release age. The dev's call (package.json is his). |
| Dev-only routes on live | done | `/lab/*` 404s live (local only, untracked). `?dry=1` on /contact is in uncommitted work only, never deployed. |
| sign-in / money / uploads / AI sections | n/a | none on this site |

## Connectivity
| Item | State | Note |
|---|---|---|
| CON-01 Never a dead screen (error boundary) | fixed on branch `fix/kits-run` | Added `app/error.tsx` (same look as the 404 page: line, Try again, Back to home; site menu stays) and `app/global-error.tsx` (own html/body, inline styles). Checked on a production build with a page that throws on purpose. Not live until the dev merges. |
| CON-01 WebGL context checks + fallback | done | Context-loss handlers in 8 WebGL components; GPU probe in the document head (lib/gpuProbe.ts) picks a no-WebGL path. |
| CON-xx Image fallbacks | not checked | many images; spot check owed |
| Static-site form offline (CON static) | not checked | brief form keeps fields? check owed when the new contact brief lands |
| `not-found` page | done | app/not-found.tsx; live 404 returns status 404. |

## Legal & Privacy
| Item | State | Note |
|---|---|---|
| Privacy policy per brand (LEG-01) | done (uncommitted) | 8 Dec: `/privacy` written from what the code does (contact form fields, Resend, mailbox at Google, no cookies or analytics) in the Portal's wording; retention stated as "until we delete them: ask, and we'll delete yours", as the Portal does. His read of the wording is still owed. |
| No trackers before consent (LEG-05) | done | Live home: no analytics/tracking scripts, no Set-Cookie. No banner needed. |
| Processor list (LEG-04) | done (uncommitted) | In `/privacy`, "Who helps run this website": Vercel, Resend, Google, Unicorn Studio + jsDelivr. |
| Collect only what's needed | done | The live form asks name, contact, services, goal. |
| One legal name (LEG-18) | done (uncommitted) | 8 Dec: "Zuhayr Media LTD" -> "Zuhayr Media Limited" (the registered and bank name) in `app/lib/company.ts`, `ContactFooter.tsx`, `public/llms.txt`. Still says "based in Hong Kong"; the Portal uses "incorporated in Hong Kong": his call. |
| Payment provider site rules (LEG-31, Airwallex) | part done (uncommitted) | 8 Dec, built: `/terms` and `/privacy` (`app/components/LegalPage.tsx`; wording matched to the client Portal: who we are, Hong Kong governing law), linked from the footer and the sitemap; the business's support line from `app/lib/company.ts` only (footer legal row, terms Contact, structured data); "incorporated in Hong Kong" on the footer's legal line. Checked headless 1512x945 and 390x844: both 200, no console errors, no sideways scroll. Added 8 Dec after Honjin's answers: the governing-law sentence in the Portal's new form ("the laws of the Hong Kong Special Administrative Region (Hong Kong SAR)"). NO pricing or "how we charge" on this site, by Zuhayr's word (8 Dec): the website takes no payments; all of that is on the Portal. Also 8 Dec, from the certificates Zuhayr gave Honjin: company registration number 81677369 and the address as the Business Registration Certificate writes it ("Unit 2904-05, 29/F, Universal Trade Centre, 3 Arbuthnot Road, Central, Hong Kong"; the old "2904-05F" floor was garbled), both in `company.ts` and shown on the legal pages and the footer's legal line. REWRITTEN 8 Dec to the standard Zuhayr approved for the Portal (Honjin lead 40's study and `PAGES-v2.md`): `/terms` is now WEBSITE TERMS OF USE (12 numbered sections; the site sells nothing, so it points to the Portal's Terms of Service and repeats none of it) and `/privacy` a PRIVACY POLICY (16 sections: PDPO Cap. 486 and Personal Information Collection Statement, data user, obligatory vs voluntary, purposes and basis, named recipients, transfers, retention, security, access and correction via the Privacy Officer, PCPD/ICO/EU complaints, direct marketing, children, and a cookies section). Top of each page: "Effective 8 December 2026", no version. Cookies statement checked on the live site (`film-tools/storage-check.mjs`): no cookies, nothing in local or session storage, only assets.unicorn.studio and cdn.jsdelivr.net contacted. No refund page here (the policy lives on the Portal; link later). STILL OPEN: bare `zuhayrcreative.org` does not answer (DNS, the dev's); marketing lines still say "based in Hong Kong". Honjin lead 40 needs the live URLs once merged. |

## Accessibility
| Item | State | Note |
|---|---|---|
| Visible focus (A11Y-07) | done | `:focus-visible` 2 px maroon ring sitewide; `outline: none` only for mouse focus. |
| Skip link (A11Y-09) | fixed on branch `fix/kits-run` | First Tab stop on every page, hidden until focused, jumps to `#main` (id added to every page's `<main>`). Checked headless: Tab shows it top-left, Enter lands on #main. |
| Page language | done | `<html lang="en">`. |
| Reduced motion (A11Y Reduce Motion / Feel) | done | 66 files honour prefers-reduced-motion. |
| Alt text | not verified | a quick scan flagged some `<img>` tags in 8 components but the scan can't read multi-line JSX reliably; a proper check is owed. |
| Contrast, keyboard order, targets | not checked | owed: a full keyboard pass and a contrast pass over the light and dark sections. |

## Feel
| Item | State | Note |
|---|---|---|
| Reduced motion | done | as above |
| 120 fps verified (FEEL) | open | frame-time runs exist for single sections (headless, capped at 60); no 120 Hz run on a real display. |
| Transform/opacity only, pause instead of cap | done (as far as checked) | sections pause off-screen (useSceneLease / useNearViewport). |

## Launch & Ops
| Item | State | Note |
|---|---|---|
| HTTPS + one canonical host | open (partial) | Apex 308s to www (good). But `zuhayrcreative.vercel.app` serves the full site with 200 and `index, follow` (canonical tag points at www, which helps). Fix: redirect the vercel.app host to www in Vercel → Domains. Dashboard work. |
| Domain auto-renew + lock | done | Hostinger; clientTransferProhibited; autoRenewPeriod; expires 2027-11-01. |
| SPF / DKIM / DMARC | open | Google Workspace MX + DKIM present; **no SPF record on the apex** (only on `send.` for Resend); DMARC `p=none`. Fix (DNS at Hostinger, Zuhayr's account): add `v=spf1 include:_spf.google.com ~all` at the apex (merge if anything else sends as @zuhayrcreative.org), then move DMARC to `p=quarantine` with a report address once mail checks clean. |
| Titles, share cards, sitemap, robots, 404 | done | title + description, og:image + twitter large card, sitemap.xml 200, robots.txt 200 (/_next crawlable, /api disallowed), llms.txt, 404 page. |
| Uptime checks / error collection | open | none found (no Sentry / monitor). Owner's call. |
| One deploy path + rollback | done | Vercel from main via the dev's merges; Vercel keeps instant rollbacks. |

## SEO
| Item | State | Note |
|---|---|---|
| SEO-01 sitemap in robots, nothing blocks search | done | robots.txt lists the sitemap; no noindex header/meta on live pages. |
| SEO-02 one canonical per page | open (partial) | Every page has a self canonical; `/contact/` 308s to `/contact`. The `zuhayrcreative.vercel.app` copy is still live (see Launch & Ops). |
| SEO-03 old URLs keep working | not checked | no old sitemap to hand; ask the dev whether any old paths had traffic. |
| SEO-04 sitemap = live canonical URLs, true lastmod | done | Lists /, /about, /contact, /career, /notes. `/club` is left out on purpose: it is a "coming soon" page marked `noindex, follow` (my first note here was wrong). No `<lastmod>`: there's no true per-page date to give, and a faked one is worse than none. |
| SEO-05 robots never blocks rendering | done | /_next crawlable, only /api disallowed. |
| SEO-06 content in the server HTML | done | Main copy, title, description and links are in the HTML curl gets. |
| SEO-07 Search Console + Bing Webmaster | unknown | No verification meta tags; may be DNS-verified. Zuhayr to confirm he holds both properties. |
| SEO-08 own title, description, one h1 | done | All 5 sitemap pages: unique title + description, exactly one h1. |
| SEO-09 headings, link text, alt | not verified | see the Accessibility alt-text note. |
| SEO-11 reachable through links | done | Pages linked from the menu/footer; /club linked from the home page. |
| SEO-12 language | done | `lang="en"`, one language, no hreflang needed. |
| SEO-13 Organization + WebSite JSON-LD | fixed on branch `fix/kits-run` | Present (Organization with legalName Zuhayr Media LTD, parent Zuhayr Holdings, ContactPoint, address; WebSite). **Its `logo` is `/logo-mark.png`, the glass Z Zuhayr calls the wrong old mark**; now `/zc-mark.png` (512 px PNG of the chrome-and-crimson Z, made from `atelier/brand/zc-mark.webp`). `logo-mark.png` itself is left alone (other uses are the dev's). |
| SEO-14 content-type markup | done | Service + OfferCatalog for the five services. |
| SEO-15 Google Business Profile / Bing Places | unknown | Zuhayr's accounts. If one exists, name/address must match the footer and JSON-LD. |
| SEO-16 no spam patterns | done (as far as checked) | Same HTML for bots and people (checked with bot user agents). |
| SEO-17 launch + month-after checks | open | No launch checklist recorded; site is already live. |

## AEO / GEO (AI search)
| Item | State | Note |
|---|---|---|
| AEO-01 a recorded choice per AI crawler | search side done on branch `fix/kits-run`; training side open (owner) | Same rule as every other site (ZUNOKS, Coffee…): robots.txt now names each search/citation crawler and user fetcher as allowed (Googlebot, Bingbot, OAI-SearchBot, ChatGPT-User, Claude-SearchBot, Claude-User, PerplexityBot, Perplexity-User, Applebot), each group keeping the /api/ rule. The training crawlers wait for the owner's choice and fall under `*` (allowed) as before. Was: only `User-agent: *` Allow. Search/citation bots (OAI-SearchBot, Claude-SearchBot, PerplexityBot, Googlebot, Bingbot, Applebot) should stay allowed. The choice is whether TRAINING crawlers may use the site: GPTBot, ClaudeBot, Google-Extended, Applebot-Extended, CCBot. Today they are all allowed by default, by nobody's decision. |
| AEO-02 CDN doesn't block allowed bots | open (smoke test only) | Keeper's ruling (main 4fbaf7aa5): `curl -A` is a smoke test, not the check. Smoke test passes (OAI-SearchBot, GPTBot, ClaudeBot, PerplexityBot UAs get 200, no challenge). The real check is Vercel's own view of verified crawlers (Observability / Firewall bot traffic: each search bot allowed) or crawler hits in the logs verified by IP range. This session has no Vercel access (project is the dev's, no CLI login): **the dev or Zuhayr to read it in the Vercel dashboard** and record the result here. |
| AEO-03 snippet/archive controls only on purpose | done | none set. |
| AEO-04 answer in the server HTML | done | as SEO-06. |
| AEO-05/06/07 answerable, standalone facts, first-hand | not checked | copy review; copy changes wait for Zuhayr's word. |
| AEO-08 true dates | n/a / open | no dated pages except Notes; check Notes when it has entries. |
| AEO-09 who stands behind it | done | About page + legal name (Zuhayr Media LTD) in JSON-LD and llms.txt. |
| AEO-10 stable URLs, linkable sections | done (partial) | Stable page URLs; `#work` anchor exists; other sections not checked. |
| AEO-11 one brand description everywhere | open | Per business (keeper, main 4fbaf7aa5). **Approved location line for Zuhayr Creative** (as on the live site since PR #115, the office address added at Zuhayr's request; confirm it's his approved wording): "Unit 2904-05F, Universal Trade Centre, 3 Arbuthnot Road, Hong Kong Island, Hong Kong SAR" (JSON-LD: same street, locality Hong Kong, region Hong Kong Island, country HK). Meta description, llms.txt and JSON-LD describe the studio much alike but not word for word; off-site profiles (Instagram, LinkedIn, Google Business Profile) not listed yet: needs the profile URLs from Zuhayr. |
| AEO-12 sameAs lists official profiles | open | **No `sameAs`** in the Organization markup. Needs the official profile URLs from Zuhayr (Instagram, LinkedIn…), each linking back. |
| AEO-13 llms.txt optional | done | Exists and is accurate as far as read; not relied on. |
| AEO-14 no manipulation | done (spot check) | no hidden model instructions seen. |
| AEO-15 measure AI visibility | open | No referral tracking or monthly answers log. |

## Fixes
- Done on branch `fix/kits-run` (folder `~/Zuhayr Websites/zc-kits-fixes`, cut from origin/main bcb7e17), not committed:
  error pages, skip link, robots.txt crawler groups, Organization logo. Type-check, lint and a production build pass.
- Still to do in code: `sameAs` once the profile URLs are known; the training-crawler lines once the owner chooses.
- Owner/dashboard (can't be done from code): SPF + DMARC records; vercel.app redirect; Vercel Firewall rule on POST /contact;
  uptime/error monitoring; privacy page content; Search Console + Bing ownership; Google Business Profile; AEO-01 choice.

Adjusted on top: none yet.
