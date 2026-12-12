"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";

type Card = { title: string; desc: string; href: string; external?: boolean; tag: string };
type Msg = { role: "u" | "a"; text: string; cards?: Card[] };

const STARTERS = [
  "What kind of products has Prannav built himself?",
  "What kind of roles is he looking for?",
  "How can I contact him?",
];

// Example prompts typed into the empty box, so visitors see the range of what they can ask
const HINTS = [
  "Ask about his Flipkart work",
  "Ask about his impact",
  "Ask about his AI work",
  "Ask about his notice period",
  "Ask why he chose product",
];

function useTypedHint(on: boolean) {
  const [text, setText] = useState("");
  useEffect(() => {
    if (!on || window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setText(HINTS[0]); return; }
    let i = 0, n = 0, del = false, t: ReturnType<typeof setTimeout>;
    const step = () => {
      const full = HINTS[i];
      n += del ? -1 : 1;
      setText(full.slice(0, n));
      if (!del && n === full.length) { del = true; t = setTimeout(step, 1900); return; }
      if (del && n === 0) { del = false; i = (i + 1) % HINTS.length; t = setTimeout(step, 350); return; }
      t = setTimeout(step, del ? 22 : 48);
    };
    t = setTimeout(step, 1200);
    return () => clearTimeout(t);
  }, [on]);
  return text;
}

// Model replies can carry light Markdown (**bold**, "- " lists). Show it as formatting, never as raw symbols.
// Built as React elements, not HTML, so nothing in a reply can inject markup.
function inline(t: string) {
  return t.split(/(\*\*[^*]+\*\*)/g).map((p, i) => (p.startsWith("**") && p.endsWith("**") && p.length > 4 ? <b key={i}>{p.slice(2, -2)}</b> : p.replace(/(^|\s)\*(\S[^*]*?)\*(?=\s|$|[.,;:])/g, "$1$2")));
}
function Rich({ text }: { text: string }) {
  const blocks: ReactNode[] = [];
  let list: string[] = [];
  const flush = () => { if (list.length) { blocks.push(<ul key={blocks.length}>{list.map((x, i) => <li key={i}>{inline(x)}</li>)}</ul>); list = []; } };
  for (const raw of text.split(/\n/)) {
    const line = raw.trim().replace(/^#{1,6}\s+/, "");
    const item = line.match(/^(?:[-*•]|\d+[.)])\s+(.*)$/);
    if (item) { list.push(item[1]); continue; }
    flush();
    if (line) blocks.push(<p key={blocks.length}>{inline(line)}</p>);
  }
  flush();
  return <div className="rt">{blocks}</div>;
}

// Voice input: the browser's own speech-to-text (Chrome, Edge, Safari). Free, no key, no server.
// Where the browser has none (Firefox), the mic button is simply not shown.
type Rec = { lang: string; interimResults: boolean; continuous: boolean; start(): void; stop(): void; abort(): void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null };
type RecCtor = new () => Rec;

function useVoice(onText: (t: string) => void, onDone: () => void) {
  const [Ctor, setCtor] = useState<RecCtor | null>(null);
  const [on, setOn] = useState(false);
  const [err, setErr] = useState("");
  const rec = useRef<Rec | null>(null);
  // Checked after mount, so the server-rendered page and the first browser render match
  useEffect(() => {
    const w = window as Window & { SpeechRecognition?: RecCtor; webkitSpeechRecognition?: RecCtor };
    setCtor(() => w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null);
    return () => rec.current?.abort();
  }, []);
  const stop = () => rec.current?.stop();
  const start = () => {
    if (!Ctor || rec.current) return;
    const r = new Ctor();
    const lang = navigator.language || "en-IN";
    r.lang = lang.toLowerCase().startsWith("en") ? lang : "en-IN";
    r.interimResults = true; r.continuous = false;
    r.onresult = (e) => onText(Array.from(e.results, (x) => x[0]?.transcript ?? "").join("").trim());
    r.onerror = (e) => setErr(
      e.error === "not-allowed" || e.error === "service-not-allowed" ? "Microphone is blocked. Allow it in your browser settings, or type your question" :
      e.error === "no-speech" ? "Didn't catch that. Tap the mic and try again" :
      e.error === "aborted" ? "" : "Voice isn't working right now. Please type your question");
    r.onend = () => { rec.current = null; setOn(false); onDone(); };
    rec.current = r; setErr(""); setOn(true);
    try { r.start(); } catch { rec.current = null; setOn(false); }
  };
  return { ok: !!Ctor, on, err, start, stop };
}

// Speech-to-text has no way to learn names, so common mishearings are corrected before they reach the box
const HEARD: [RegExp, string][] = [
  [/\b(?:pr[ae]n{1,2}a{1,2}[vwb]|pr[ae]n{1,2}o[vwb]|pran (?:nav|of|ov|av)|prana v|prannab|pranaw|pranoy)(?=\b|')/gi, "Prannav"],
  [/\bflip ?c?k?art\b|\bflip cart\b/gi, "Flipkart"], [/\bzoom ?info\b/gi, "ZoomInfo"], [/\bfresh ?works\b/gi, "Freshworks"],
  [/\blets? match\b/gi, "Let's Match"], [/\blum[ei]n\b|\bloomin\b/gi, "Lumen"], [/\bhe ?lix\b|\bhee ?lix\b/gi, "Helix"],
  [/\b(?:rev[eo]ra|rivera|ravora)\b/gi, "Revora"], [/\bpeople ?o\.? ?s\b/gi, "PeopleOS"], [/\bi ?i ?m (?:kozhikode|calicut|k)\b/gi, "IIM Kozhikode"],
  [/\btrust shield\b/gi, "Trust Shield"], [/\bwayfarer\b|\bway ?plorer\b/gi, "Wayplorer"],
];
const fixHeard = (t: string) => HEARD.reduce((x, [re, to]) => x.replace(re, to), t);

// Read aloud: the browser's built-in voices. Markdown, the email and the phone number are rewritten so they sound natural,
// and long answers are spoken a sentence at a time (Chrome cuts off a single long utterance).
const spoken = (t: string) => t
  .replace(/\*\*/g, "").replace(/^\s*(?:[-*•]|\d+[.)])\s+/gm, "").replace(/\n+/g, ". ")
  .replace(/prannavb27@iimklive\.com/g, "prannav b 27 at i i m k live dot com").replace(/99400\s?33571/g, "9 9 4 0 0, 3 3 5 7 1")
  .replace(/~\s?(\d)/g, "about $1").replace(/(\d) ?Mn\b/g, "$1 million").replace(/(\d) ?Cr\b/g, "$1 crore").replace(/\bINR\b/g, "rupees")
  .replace(/→/g, " to ").replace(/&/g, " and ").replace(/\.\s*\./g, ".");
function useSpeech() {
  const [ok, setOk] = useState(false);
  const [now, setNow] = useState<number | null>(null);
  const voice = useRef<SpeechSynthesisVoice | null>(null);
  useEffect(() => {
    const ss = window.speechSynthesis; if (!ss) return;
    setOk(true);
    // Prefer an Indian English voice, then any natural-sounding English one
    const pick = () => {
      const v = ss.getVoices().filter((x) => /^en/i.test(x.lang));
      voice.current = v.find((x) => /en[-_]IN/i.test(x.lang)) ?? v.find((x) => /natural|google|premium|enhanced/i.test(x.name)) ?? v.find((x) => /en[-_](GB|US)/i.test(x.lang)) ?? v[0] ?? null;
    };
    pick(); ss.addEventListener?.("voiceschanged", pick);
    const end = () => ss.cancel();
    window.addEventListener("pagehide", end);
    return () => { ss.removeEventListener?.("voiceschanged", pick); window.removeEventListener("pagehide", end); ss.cancel(); };
  }, []);
  const stop = () => { window.speechSynthesis?.cancel(); setNow(null); };
  const say = (id: number, text: string) => {
    const ss = window.speechSynthesis; if (!ss) return;
    ss.cancel();
    const parts = spoken(text).match(/[^.!?]+[.!?]*/g)?.map((x) => x.trim()).filter(Boolean) ?? [];
    if (!parts.length) return;
    setNow(id);
    parts.forEach((p, i) => {
      const u = new SpeechSynthesisUtterance(p);
      if (voice.current) { u.voice = voice.current; u.lang = voice.current.lang; } else u.lang = "en-IN";
      u.rate = 1.02;
      if (i === parts.length - 1) { u.onend = () => setNow((n) => (n === id ? null : n)); u.onerror = u.onend; }
      ss.speak(u);
    });
  };
  // iPhones only allow speech that starts from a tap: a silent word during the mic tap unlocks reading the answer later
  const unlock = () => { const ss = window.speechSynthesis; if (ss && !ss.speaking) { const u = new SpeechSynthesisUtterance(" "); u.volume = 0; ss.speak(u); } };
  return { ok, now, say, stop, unlock };
}

const SpeakerIcon = ({ on }: { on: boolean }) => (
  <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {on ? <rect x="6" y="6" width="12" height="12" rx="2" /> : <><path d="M11 5 6 9H3v6h3l5 4z" /><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" /></>}
  </svg>
);

const MicIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
  </svg>
);

export default function Chat({ project, compact = false, placeholder, starters: custom, about }: { project?: string; compact?: boolean; placeholder?: string; starters?: string[]; about?: ReactNode }) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const [focus, setFocus] = useState(false);
  const [how, setHow] = useState(false);
  // The typed hint only runs while the chat is on screen, so it costs nothing once you scroll past
  const [onScreen, setOnScreen] = useState(true);
  useEffect(() => {
    const el = root.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const input = useRef<HTMLInputElement>(null);
  const speech = useSpeech();
  // A question asked by voice gets its answer read aloud; a typed one waits for the Listen button
  const spokenQ = useRef(false);
  const voice = useVoice((t) => { spokenQ.current = true; setQ(fixHeard(t).slice(0, 300)); }, () => input.current?.focus());
  const hint = useTypedHint(!compact && !focus && !q && onScreen);
  // A new answer opens at its first line, not its last, so long answers read top-down (matters most on phones)
  useEffect(() => {
    const b = box.current; if (!b) return;
    const last = b.querySelector<HTMLElement>(".msg:last-of-type");
    if (!busy && last?.classList.contains("a")) {
      // Keep the question that prompted the answer in view above it
      const prev = last.previousElementSibling as HTMLElement | null;
      const anchor = prev?.classList.contains("u") && last.offsetTop - prev.offsetTop < b.clientHeight * 0.4 ? prev : last;
      b.scrollTop = anchor.offsetTop - 8;
      const top = last.getBoundingClientRect().top;
      if (top < 72 || top > window.innerHeight - 140) {
        const lenis = (window as Window & { __lenis?: { scrollTo: (y: number, o?: object) => void } }).__lenis;
        if (lenis) lenis.scrollTo(window.scrollY + top - 96, { duration: 0.6 });
        else window.scrollBy({ top: top - 96, behavior: "smooth" });
      }
    } else b.scrollTop = b.scrollHeight;
  }, [msgs, busy]);

  async function ask(text: string) {
    const t = text.trim(); if (!t || busy) return;
    voice.stop(); speech.stop();
    const readAloud = spokenQ.current && speech.ok; spokenQ.current = false;
    setHow(false); setQ(""); setMsgs((m) => [...m, { role: "u", text: t }]); setBusy(true);
    try {
      const r = await fetch("/api/ask", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ q: t, project }) });
      const j = await r.json();
      setMsgs((m) => [...m, { role: "a", text: j.answer, cards: j.cards }]);
      if (readAloud) speech.say(msgs.length + 1, j.answer); // the answer lands after this question's own message
    } catch {
      setMsgs((m) => [...m, { role: "a", text: "Something went wrong. You can reach Prannav at prannavb27@iimklive.com or 99400 33571." }]);
    } finally { setBusy(false); }
  }

  const starters = custom ?? STARTERS;
  return (
    <div ref={root} className={`chat${compact ? " compact" : " main"}`} id={compact ? undefined : "chat"}>
      {!compact && (
        <div className="chat-hd">
          <span className="chat-av"><img src="/prannav-sm.webp" alt="" width={64} height={64} /></span>
          <div className="chat-id"><b>Prannav&apos;s assistant</b><small><span className="pulse" />Online<span className="chat-src">· answers from his CV and projects</span></small></div>
          {about && (
            <button type="button" className={`chat-how${how ? " on" : ""}`} onClick={() => setHow((v) => !v)} aria-expanded={how} aria-controls="chat-case">
              {how ? <>Back<span className="wide">&nbsp;to chat</span> <span aria-hidden="true">✕</span></> : <><span className="chat-how-i" aria-hidden="true">i</span>How it works</>}
            </button>
          )}
        </div>
      )}
      {how && about && (
        <div className="msgs chat-case" id="chat-case" data-lenis-prevent>{about}</div>
      )}
      {!how && msgs.length > 0 && (
        <div className="msgs" ref={box} aria-live="polite" data-lenis-prevent>
          {msgs.map((m, i) => (
            <div key={i} className={`msg ${m.role}`}>
              {m.role === "a" ? <Rich text={m.text} /> : m.text}
              {m.role === "a" && speech.ok && (
                <button type="button" className={`listen${speech.now === i ? " on" : ""}`} onClick={() => (speech.now === i ? speech.stop() : speech.say(i, m.text))}
                  aria-label={speech.now === i ? "Stop reading" : "Read answer aloud"} aria-pressed={speech.now === i}>
                  <SpeakerIcon on={speech.now === i} />{speech.now === i ? "Stop" : "Listen"}
                </button>
              )}
              {m.cards && m.cards.length > 0 && (
                <div className="cards">
                  {m.cards.map((c) => (
                    <a key={c.href} className="mini" href={c.href} target="_blank" rel="noreferrer">
                      <span className={`tag ${c.tag === "Live app" ? "live" : ""}`}>{c.tag}</span>
                      <b>{c.title} ↗</b><span>{c.desc}</span>
                    </a>
                  ))}
                </div>
              )}
            </div>
          ))}
          {busy && <div className="msg a"><span className="dots"><span /><span /><span /></span></div>}
        </div>
      )}
      <form className={`inrow${voice.ok ? " voice" : ""}${q.trim() ? " typed" : ""}`} onSubmit={(e) => { e.preventDefault(); ask(q); }}>
        <input ref={input} value={q} onChange={(e) => { spokenQ.current = false; setQ(e.target.value); }} maxLength={300} aria-label="Ask a question about Prannav"
          onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
          placeholder={voice.on ? "Listening… ask your question" : compact ? placeholder ?? "Ask anything about Prannav" : focus ? "Ask anything about Prannav" : hint} />
        {voice.ok && (
          <button type="button" className={`mic${voice.on ? " on" : ""}`} disabled={busy} onClick={() => { if (voice.on) voice.stop(); else { speech.stop(); speech.unlock(); voice.start(); } }}
            aria-label={voice.on ? "Stop listening" : "Speak your question"} aria-pressed={voice.on} title={voice.on ? "Stop listening" : "Speak your question"}>
            <MicIcon />
          </button>
        )}
        <button className={`send${busy ? " go" : ""}`} disabled={busy || !q.trim()} aria-label="Send"><span>→</span></button>
      </form>
      {voice.err && <div className="mic-err" role="status">{voice.err}</div>}
      {msgs.length === 0 && !how && (
        <div className="chips">
          {!compact && <span className="chips-k">Popular</span>}
          {starters.map((s) => <button key={s} className="chip" onClick={() => ask(s)}>{s}<span className="chip-go" aria-hidden="true">↗</span></button>)}
        </div>
      )}
      {!compact && <div className="note">AI assistant · Answers come only from this site · Questions are logged anonymously{voice.ok && " · Voice uses your browser's speech-to-text"}</div>}
    </div>
  );
}
