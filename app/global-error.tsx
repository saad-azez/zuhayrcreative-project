"use client";

/**
 * Last-resort error page, for an error in the root layout itself
 * (Configuration Kits, CON-01). It replaces the whole document, so it carries
 * its own <html>, <body> and inline styles: the site's stylesheet and fonts
 * may be what failed. Same look as the 404 page, in plain CSS.
 */
export default function GlobalError({
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  const button: React.CSSProperties = {
    padding: "0.8rem 1.5rem",
    borderRadius: 999,
    border: "1px solid #C4010D",
    background: "rgba(196,1,13,0.15)",
    color: "#fff",
    font: "inherit",
    fontSize: "0.8rem",
    letterSpacing: "0.18em",
    textTransform: "uppercase",
    cursor: "pointer",
    textDecoration: "none",
  };
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100svh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: "1.5rem",
          padding: "0 1.5rem",
          textAlign: "center",
          color: "#fff",
          background: "radial-gradient(125% 125% at 50% 0%, #2a0a12 0%, #0a0a0a 60%)",
          fontFamily: 'ui-monospace, "SFMono-Regular", Menlo, monospace',
        }}
      >
        <title>Something went wrong | Zuhayr Creative</title>
        <h1 style={{ margin: 0, fontSize: "clamp(1.4rem,3.4vw,2.4rem)", letterSpacing: "0.04em", textTransform: "uppercase", fontWeight: 400 }}>
          Something went wrong
        </h1>
        <p style={{ margin: 0, maxWidth: "28rem", lineHeight: 1.6, color: "rgba(255,255,255,0.6)" }}>
          This page didn&apos;t load properly. Try it again, or head back home.
        </p>
        <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", justifyContent: "center" }}>
          <button type="button" style={button} onClick={() => unstable_retry()}>
            Try again
          </button>
          {/* A plain link on purpose: the app's router may be what broke. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/" style={{ ...button, border: "1px solid rgba(255,255,255,0.15)", background: "rgba(255,255,255,0.05)" }}>
            Back to home
          </a>
        </div>
      </body>
    </html>
  );
}
