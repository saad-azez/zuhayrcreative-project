/**
 * Where the Selected Work videos are served from.
 *
 * The films, the page scrolls and the bar loops come to ~1.65 GB (every work at
 * 1080p / 1440p / 2160p, so they are sharp on every display), and one file is
 * over GitHub's 100 MB limit, so they do not live in the repo. They sit on a
 * storage host, and this is its address, e.g. "https://media.example.com"
 * (no trailing slash), under which the files keep their paths: /works/<work>/...
 *
 * Set NEXT_PUBLIC_WORKS_MEDIA_URL in the hosting environment. Until it is set,
 * a production build shows the works as stills (the poster, the name and its
 * line) and plays no video, so nothing on the live site points at a missing
 * file. In development the files are served from public/works as before.
 * Posters are small and stay in public/works in the repo either way.
 */
const BASE = (process.env.NEXT_PUBLIC_WORKS_MEDIA_URL ?? "").replace(/\/+$/, "");

export const WORKS_MEDIA_READY = BASE !== "" || process.env.NODE_ENV !== "production";

/** A /works/... video path, on the media host when one is set. */
export const worksMedia = (path: string) => BASE + path;
