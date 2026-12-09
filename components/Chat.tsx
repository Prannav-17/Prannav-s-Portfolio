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
    setHow(false); setQ(""); setMsgs((m) => [...m, { role: "u", text: t }]); setBusy(true);
    try {
      const r = await fetch("/api/ask", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ q: t, project }) });
      const j = await r.json();
      setMsgs((m) => [...m, { role: "a", text: j.answer, cards: j.cards }]);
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
      <form className="inrow" onSubmit={(e) => { e.preventDefault(); ask(q); }}>
        <input value={q} onChange={(e) => setQ(e.target.value)} maxLength={300} aria-label="Ask a question about Prannav"
          onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
          placeholder={compact ? placeholder ?? "Ask anything about Prannav" : focus ? "Ask anything about Prannav" : hint} />
        <button className={`send${busy ? " go" : ""}`} disabled={busy || !q.trim()} aria-label="Send"><span>→</span></button>
      </form>
      {msgs.length === 0 && !how && (
        <div className="chips">
          {!compact && <span className="chips-k">Popular</span>}
          {starters.map((s) => <button key={s} className="chip" onClick={() => ask(s)}>{s}<span className="chip-go" aria-hidden="true">↗</span></button>)}
        </div>
      )}
      {!compact && <div className="note">AI assistant · Answers come only from this site · Questions are logged anonymously</div>}
    </div>
  );
}
