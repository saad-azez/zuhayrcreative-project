"use client";

import { useRef, useState } from "react";
import { sendInquiry } from "../contact/actions";
import "@/app/styles/brief-drawer.css";

/**
 * The contact form as a brief (26 Nov, second draft).
 *
 * A short brief instead of a blank message box: four quick picks and one
 * sheet for the visitor's details. It reads as a dossier in the site's own
 * language: one smoked-glass sheet with chrome hairlines, slim index tabs
 * along its top (the filing idea, kept quiet), options as ruled rows, crimson
 * only as the accent. On send the sheet clears, a paper plane (the footer's,
 * carried on) glides off, and the brief comes back as a receipt.
 *
 * It still sends through the existing server action (../contact/actions.ts):
 * the picks are written into `message`, so the inbox mail reads as a brief.
 */

type Choice = { id: string; label: string };
type PickStep = {
  key: "need" | "goal";
  tab: string;
  question: string;
  hint: string;
  multi: boolean;
  choices: Choice[];
};

const PICKS: PickStep[] = [
  {
    key: "need",
    tab: "Need",
    question: "What do you need help with?",
    hint: "Select all that apply.",
    multi: true,
    choices: [
      { id: "brand", label: "Brand Design" },
      { id: "experience", label: "Experience Design" },
      { id: "communication", label: "Communication Design" },
      { id: "content", label: "Content Production" },
      { id: "ai", label: "AI Integration" },
      { id: "unsure", label: "Not sure yet" },
    ],
  },
  {
    key: "goal",
    tab: "Goal",
    question: "What's your main goal?",
    hint: "Select all that apply.",
    multi: true,
    choices: [
      { id: "grow", label: "Get more customers or sales" },
      { id: "look", label: "Make my business look the part" },
      { id: "launch", label: "Launch a new business or product" },
      { id: "other", label: "Something else" },
    ],
  },
];

const TABS = [...PICKS.map((p) => p.tab), "You"];
const LAST = PICKS.length; // index of the details card

type Answers = Record<PickStep["key"], string[]>;
const EMPTY: Answers = { need: [], goal: [] };

// The one contact field takes a WhatsApp number or an email address.
const EMAIL_RE = /^[^\s@<>()",;]+@[^\s@<>()",;]+\.[^\s@<>()",;]+$/;
const PHONE_RE = /^\+?[\d\s().-]{7,24}$/;
const reachKind = (v: string) => (EMAIL_RE.test(v.trim()) ? "email" : PHONE_RE.test(v.trim()) ? "phone" : null);

type Phase = "brief" | "sending" | "flying" | "sent";

const labelsFor = (step: PickStep, ids: string[]) =>
  step.choices.filter((c) => ids.includes(c.id)).map((c) => c.label);

export default function BriefDrawer({ onSent }: { onSent?: () => void }) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Answers>(EMPTY);
  const [details, setDetails] = useState({ name: "", reach: "" });
  const [phase, setPhase] = useState<Phase>("brief");
  const [error, setError] = useState("");
  const formRef = useRef<HTMLFormElement>(null);

  const pick = (s: PickStep, id: string) => {
    setAnswers((prev) => {
      const had = prev[s.key].includes(id);
      if (!s.multi) return { ...prev, [s.key]: [id] };
      // "Not sure yet" stands alone; picking anything else clears it.
      if (id === "unsure") return { ...prev, [s.key]: had ? [] : ["unsure"] };
      const rest = prev[s.key].filter((x) => x !== "unsure");
      return { ...prev, [s.key]: had ? rest.filter((x) => x !== id) : [...rest, id] };
    });
    // A single pick moves straight on, a beat later so the choice registers.
    if (!s.multi) window.setTimeout(() => setStep((n) => Math.min(LAST, n + 1)), 320);
  };

  const ready = (i: number) =>
    i < LAST ? answers[PICKS[i].key].length > 0 : !!details.name.trim() && !!reachKind(details.reach);

  const tabAnswer = (i: number) => {
    if (i === LAST) return details.name.trim() || "";
    const l = labelsFor(PICKS[i], answers[PICKS[i].key]);
    return l.length > 1 ? `${l[0]} +${l.length - 1}` : l[0] ?? "";
  };

  const message = () => {
    const lines = PICKS.map((s) => {
      const l = labelsFor(s, answers[s.key]);
      return `${s.tab}: ${l.length ? l.join(", ") : "—"}`;
    });
    return lines.join("\n");
  };

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (phase !== "brief") return;
    // Say what is missing instead of a dead button.
    if (!details.name.trim()) return setError("Please add your name.");
    if (!reachKind(details.reach)) return setError("Please add a WhatsApp number or an email we can reach you on.");
    setPhase("sending");
    setError("");
    const fd = new FormData(e.currentTarget);
    fd.set("name", details.name.trim());
    fd.set(reachKind(details.reach) === "email" ? "email" : "phone", details.reach.trim());
    fd.set("message", message());
    try {
      // Development only: /contact?dry=1 plays the send without mailing
      // anything, so the fold-and-fly can be reviewed with no mail key set.
      const dry =
        process.env.NODE_ENV !== "production" &&
        new URLSearchParams(window.location.search).has("dry");
      const result = dry ? ({ ok: true } as const) : await sendInquiry(fd);
      if (!result.ok) {
        setPhase("brief");
        setError(result.error);
        return;
      }
      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      onSent?.();
      setPhase(still ? "sent" : "flying");
      if (!still) window.setTimeout(() => setPhase("sent"), 2500);
    } catch {
      setPhase("brief");
      setError("We couldn't send your brief right now. Please try again in a moment.");
    }
  };

  const restart = () => {
    setAnswers(EMPTY);
    setDetails({ name: "", reach: "" });
    setStep(0);
    setError("");
    setPhase("brief");
  };

  const pad = (n: number) => String(n).padStart(2, "0");
  // The sheet keeps its last page while it is being mailed.
  const live = phase !== "sent";

  return (
    <form
      ref={formRef}
      onSubmit={submit}
      className="bd"
      data-phase={phase}
      aria-label="Project brief"
      noValidate
    >
      {/* Honeypot: hidden from people and screen readers; bots that fill it
          are dropped server-side. */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="bd__trap" />

      {/* Index tabs: the sheets of the brief, filed along the top edge. */}
      <div className="bd__tabs" role="tablist" aria-label="Brief sections">
        {TABS.map((tab, i) => {
          const answered = tabAnswer(i);
          return (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={live && i === step}
              className="bd__tab"
              data-on={(live && i === step) || undefined}
              data-done={answered ? "" : undefined}
              disabled={phase !== "brief"}
              onClick={() => setStep(i)}
            >
              <span className="bd__tab-no">{pad(i + 1)}</span>
              <span className="bd__tab-name">{tab}</span>
            </button>
          );
        })}
      </div>

      <div className="bd__sheet">
        <span className="bd__corner bd__corner--tl" aria-hidden />
        <span className="bd__corner bd__corner--tr" aria-hidden />
        <span className="bd__corner bd__corner--bl" aria-hidden />
        <span className="bd__corner bd__corner--br" aria-hidden />
        <span className="bd__emboss" aria-hidden>
          <i />
          <i />
          <i />
        </span>

        {live && step < LAST ? (
          <fieldset key={step} className="bd__step">
            <legend className="bd__q">
              <span className="bd__count">
                {pad(step + 1)} / {pad(TABS.length)}
              </span>
              {PICKS[step].question}
            </legend>
            <p className="bd__hint">{PICKS[step].hint}</p>
            <div className="bd__rows">
              {PICKS[step].choices.map((c, k) => {
                const on = answers[PICKS[step].key].includes(c.id);
                return (
                  <label key={c.id} className="bd__row" data-on={on || undefined}>
                    <input
                      type={PICKS[step].multi ? "checkbox" : "radio"}
                      name={`pick-${PICKS[step].key}`}
                      checked={on}
                      onChange={() => pick(PICKS[step], c.id)}
                    />
                    <span className="bd__row-no">{String.fromCharCode(65 + k)}</span>
                    <span className="bd__row-label">{c.label}</span>
                    <span className="bd__mark" aria-hidden />
                  </label>
                );
              })}
            </div>
            <div className="bd__nav">
              {step > 0 ? (
                <button type="button" className="bd__link" onClick={() => setStep(step - 1)}>
                  <span aria-hidden>←</span> Back
                </button>
              ) : (
                <span />
              )}
              <button
                type="button"
                className="bd__link bd__link--go"
                disabled={!ready(step)}
                onClick={() => setStep(step + 1)}
              >
                Continue <span aria-hidden>→</span>
              </button>
            </div>
          </fieldset>
        ) : null}

        {live && step === LAST ? (
          <fieldset key="you" className="bd__step">
            <legend className="bd__q">
              <span className="bd__count">
                {pad(LAST + 1)} / {pad(TABS.length)}
              </span>
              Where can we reach you?
            </legend>
            <p className="bd__hint">That&apos;s everything. We&apos;ll get back to you personally.</p>
            <div className="bd__inputs">
              <label className="bd__field bd__field--wide">
                <span>Name</span>
                <input
                  name="name"
                  autoComplete="name"
                  required
                  value={details.name}
                  onChange={(e) => setDetails({ ...details, name: e.target.value })}
                  placeholder="Your name"
                />
              </label>
              <label className="bd__field bd__field--wide">
                <span>WhatsApp number or email</span>
                <input
                  name="reach"
                  autoComplete="tel"
                  inputMode="email"
                  required
                  value={details.reach}
                  onChange={(e) => setDetails({ ...details, reach: e.target.value })}
                  placeholder="+852 0000 0000"
                />
              </label>
            </div>
            {error ? (
              <p className="bd__error" role="alert">
                {error}
              </p>
            ) : null}
            <div className="bd__nav bd__nav--send">
              <button type="button" className="bd__link" onClick={() => setStep(LAST - 1)}>
                <span aria-hidden>←</span> Back
              </button>
              <button type="submit" className="bd__send" disabled={phase === "sending"}>
                {phase === "sending" ? "Sending…" : "Send brief"}
                <PlaneArt />
              </button>
            </div>
          </fieldset>
        ) : null}

        {phase === "sent" ? (
          <div className="bd__step bd__thanks" role="status" aria-live="polite">
            <p className="bd__count">Brief received</p>
            <h2 className="bd__q">Thanks, {details.name.trim().split(/\s+/)[0]}.</h2>
            <p className="bd__hint">
              We&apos;ll get back to you personally {reachKind(details.reach) === "email" ? "by email" : "on WhatsApp"} about
              your project.
            </p>
            <dl className="bd__receipt">
              {PICKS.map((s) => (
                <div key={s.key}>
                  <dt>{s.tab}</dt>
                  <dd>{labelsFor(s, answers[s.key]).join(", ") || "—"}</dd>
                </div>
              ))}
            </dl>
            <button type="button" className="bd__link" onClick={restart}>
              Start another brief
            </button>
          </div>
        ) : null}

        <div className="bd__foot" aria-hidden>
          <span>Zuhayr Creative</span>
          <span>Hong Kong</span>
        </div>
      </div>
    </form>
  );
}

/* The footer's paper plane, drawn still: white paper, four shaded folds. */
function PlaneArt() {
  return (
    <svg viewBox="0 0 120 64" className="bd__plane">
      <defs>
        <linearGradient id="bd-wing" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#dcdcdc" />
        </linearGradient>
        <linearGradient id="bd-under" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#bdbdbd" />
          <stop offset="1" stopColor="#8a8a8a" />
        </linearGradient>
      </defs>
      <path d="M2 30 118 4 50 40Z" fill="url(#bd-wing)" />
      <path d="M50 40 118 4 66 60Z" fill="#e9e9e9" />
      <path d="M50 40 66 60 57 43Z" fill="url(#bd-under)" />
      <path d="M2 30 50 40 38 45Z" fill="#cfcfcf" />
    </svg>
  );
}
