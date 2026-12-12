// Full click-through test on desktop and mobile. Usage: BASE_URL=http://localhost:3000 node tests/full.mjs
// Clicks every nav link, chat chip, chat card, work card and button, scrolls every page, and checks layout.
import { chromium, devices } from "playwright";
const BASE = process.env.BASE_URL || "http://localhost:3000";
let passN = 0; const fails = [];

const browser = await chromium.launch();
const profiles = {
  desktop: { viewport: { width: 1280, height: 900 } },
  mobile: { ...devices["iPhone 13"], defaultBrowserType: undefined },
  "reduced-motion": { viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" },
};

for (const [name, opts] of Object.entries(profiles)) {
  console.log(`\n=== ${name} ===`);
  const ctx = await browser.newContext(opts);
  const errors = [];
  ctx.on("page", (p) => {
    p.on("pageerror", (e) => errors.push(`${p.url()} ${e.message}`));
    p.on("console", (m) => { if (m.type() === "error" && !/favicon|Failed to load resource.*(mp4|video)/i.test(m.text())) errors.push(`${p.url()} ${m.text()}`); });
  });
  const page = await ctx.newPage();
  const mobile = name === "mobile", reduced = name === "reduced-motion";
  const tap = (loc) => (mobile ? loc.tap() : loc.click());
  const step = async (n, fn) => {
    try { await fn(); passN++; console.log("  ✓", n); }
    catch (e) { fails.push(`[${name}] ${n}: ${e.message.split("\n")[0]}`); console.log("  ✗", n, "-", e.message.split("\n")[0]); }
  };
  const status = async (u) => (await ctx.request.get(new URL(u, BASE).href)).status();
  const noOverflow = async (p, label) => {
    const [sw, iw] = await p.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
    if (sw > iw + 1) throw new Error(`${label}: page is ${sw}px wide in a ${iw}px window (sideways scroll)`);
  };
  const scrollAll = async (p) => {
    const h = await p.evaluate(() => document.body.scrollHeight);
    for (let y = 0; y <= h; y += 400) { await p.mouse.wheel(0, 400).catch(() => p.evaluate((d) => scrollBy(0, d), 400)); await p.waitForTimeout(60); }
    await p.waitForTimeout(400);
  };
  const home = async () => { await page.goto(BASE, { waitUntil: "networkidle" }); };

  // ---- Home: load, scroll, layout
  await home();
  await step("home loads with title", async () => { if (!(await page.title())) throw new Error("no title"); });
  await step("no sideways scroll on home", () => noOverflow(page, "home"));
  await step("chat input and all starter questions are visible without scrolling", async () => {
    const r = await page.evaluate(() => ({ vh: innerHeight, y: scrollY, input: document.querySelector(".inrow").getBoundingClientRect().bottom, chip: [...document.querySelectorAll(".chip")].pop().getBoundingClientRect().bottom }));
    if (r.y > 0 || r.input > r.vh || r.chip > r.vh) throw new Error(`input ends at ${Math.round(r.input)}px, last chip at ${Math.round(r.chip)}px, screen is ${r.vh}px`);
  });
  await step("intro loader clears and the hero is fully shown", async () => {
    await page.waitForTimeout(3500);
    const s = await page.evaluate(() => {
      const l = document.querySelector(".loader");
      const vis = (e) => +getComputedStyle(e).opacity > 0.98;
      return { loader: l ? getComputedStyle(l).display : "none", hero: [...document.querySelectorAll("[data-h]")].every(vis), words: [...document.querySelectorAll("[data-hwords] .wi")].every((w) => Math.abs(new DOMMatrix(getComputedStyle(w).transform).f) < 1) };
    });
    if (s.loader !== "none") throw new Error("loader still showing");
    if (!s.hero || !s.words) throw new Error("hero content not fully shown");
  });
  await step("scrolling reveals every section's content", async () => {
    await scrollAll(page); await page.waitForTimeout(1800);
    const hidden = await page.evaluate(() => {
      const els = [...document.querySelectorAll("[data-a='up'], [data-a='stagger'] > *, [data-a='pop'] > *, .band h2")];
      const bad = els.filter((e) => +getComputedStyle(e).opacity < 0.98).map((e) => e.className || e.tagName);
      const words = [...document.querySelectorAll("[data-a='words'] .wi")].filter((w) => new DOMMatrix(getComputedStyle(w).transform).f > 1).length;
      const clip = [...document.querySelectorAll("[data-a='clip']")].filter((e) => !/inset\(0(px|%)? /.test(getComputedStyle(e).clipPath) && getComputedStyle(e).clipPath !== "none").length;
      return { bad, words, clip };
    });
    if (hidden.bad.length || hidden.words || hidden.clip) throw new Error(`still hidden: ${hidden.bad.length} blocks ${JSON.stringify(hidden.bad.slice(0, 4))}, ${hidden.words} words, ${hidden.clip} photos`);
  });
  await step("numbers count up to their real values", async () => {
    const t = await page.locator(".stat b").allInnerTexts();
    if (t.join("|") !== "4|5%|4 → 66|25 Mn+") throw new Error(t.join("|"));
  });
  await step(reduced ? "reduced motion: nothing animates, smooth scroll is off" : "header tightens after scrolling", async () => {
    const s = await page.evaluate(() => ({ motion: document.documentElement.classList.contains("motion"), lenis: !!window.__lenis, scrolled: document.querySelector(".hdr").classList.contains("scrolled") }));
    if (reduced ? (s.motion || s.lenis) : !s.scrolled) throw new Error(JSON.stringify(s));
  });
  await step("four section bars, in order", async () => {
    const t = await page.locator(".band h2").allInnerTexts();
    if (t.join(",") !== "Works,About,CV,Contact") throw new Error(t.join(","));
  });
  await step("no purple or teal left in the page styles", async () => {
    const css = await page.evaluate(() => [...document.styleSheets].flatMap((s) => { try { return [...s.cssRules].map((r) => r.cssText); } catch { return []; } }).join(" "));
    if (/4f46e5|6366f1|0f766e|14917f|rgb\(79, 70, 229\)|rgb\(99, 102, 241\)|rgb\(15, 118, 110\)/i.test(css)) throw new Error("old colour found");
  });

  // ---- Navigation
  const navLabels = mobile ? ["Works", "About", "CV", "Contact"] : ["Ask Prannav", "Works", "About", "CV", "Contact"];
  for (const label of navLabels) {
    await step(`nav "${label}" scrolls to its section`, async () => {
      await home();
      const link = page.locator(".nav a").filter({ hasText: new RegExp(`^${label}$`) }).first();
      if (!(await link.isVisible())) throw new Error("link not visible");
      const id = (await link.getAttribute("href")).split("#")[1];
      await page.evaluate(() => (window.__lenis ? window.__lenis.scrollTo(document.body.scrollHeight, { immediate: true }) : window.scrollTo(0, document.body.scrollHeight)));
      await page.waitForTimeout(500);
      await tap(link);
      let top = NaN, prev;  // wait for the smooth scroll to come to rest
      for (let i = 0; i < 24 && top !== prev; i++) { prev = top; await page.waitForTimeout(250); top = Math.round(await page.evaluate((i) => document.getElementById(i).getBoundingClientRect().top, id)); }
      const want = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop));
      const hdrBottom = await page.evaluate(() => document.querySelector(".hdr-pill").getBoundingClientRect().bottom);
      if (id === "ask") { const y = await page.evaluate(() => scrollY); if (y > 2) throw new Error(`did not return to top (scrollY ${y})`); return; }
      if (Math.abs(top - want) > 6 && !(id === "contact" && top < 900)) throw new Error(`#${id} top at ${top}px, expected ${want}px`);
      if (top < hdrBottom - 1 && id !== "ask") throw new Error(`#${id} starts under the header`);
    });
  }
  await step("logo returns to home", async () => {
    await page.goto(BASE + "/cv", { waitUntil: "networkidle" });
    await tap(page.locator(".hdr a").first()); await page.waitForURL(BASE + "/");
  });

  // ---- Chat: every starter chip, answer opens at its first line
  await home();
  const chipCount = await page.locator(".chip").count();
  for (let i = 0; i < chipCount; i++) {
    await home();
    const chip = page.locator(".chip").nth(i); const q = await chip.innerText();
    await step(`chat chip: "${q}"`, async () => {
      await tap(chip);
      const ans = page.locator(".msg.a").last();
      await page.waitForFunction(() => { const a = [...document.querySelectorAll(".msg.a")].pop(); return a && !a.querySelector(".dots"); }, null, { timeout: 20000 });
      await page.waitForTimeout(700);
      const text = await ans.innerText();
      if (/don't have that/i.test(text)) throw new Error("got the fallback answer");
      const { boxTop, ansTop, vh } = await page.evaluate(() => {
        const b = document.querySelector(".msgs"), a = [...document.querySelectorAll(".msg.a")].pop();
        return { boxTop: b.getBoundingClientRect().top, ansTop: a.getBoundingClientRect().top, vh: innerHeight };
      });
      if (ansTop < boxTop - 2) throw new Error(`answer starts ${Math.round(boxTop - ansTop)}px above the chat window`);
      if (ansTop < 60 || ansTop > vh - 80) throw new Error(`answer start is off-screen (top ${Math.round(ansTop)}px)`);
    });
  }
  await step("typed questions: CV, follow-up, out-of-scope", async () => {
    await home();
    const ask = async (q) => {
      const n = await page.locator(".msg.a").count();
      await page.locator(".inrow input").fill(q); await tap(page.locator(".send"));
      await page.waitForFunction((n) => { const a = document.querySelectorAll(".msg.a"); return a.length > n && !a[a.length - 1].querySelector(".dots"); }, n, { timeout: 20000 });
      await page.waitForTimeout(600);
      return page.locator(".msg.a").last();
    };
    let a = await ask("Is Prannav's CV available?");
    if (!/CV/.test(await a.innerText())) throw new Error("CV question not answered");
    if ((await a.locator(".mini").count()) !== 2) throw new Error("CV buttons missing");
    a = await ask("What is his notice period?");
    if (!/2 months/.test(await a.innerText())) throw new Error("notice period wrong");
    const top = await a.evaluate((el) => el.getBoundingClientRect().top - el.closest(".msgs").getBoundingClientRect().top);
    if (top < -2) throw new Error("third answer opened scrolled past its start");
    a = await ask("What's his favourite movie?");
    if (!/don't have that/i.test(await a.innerText())) throw new Error("should admit it doesn't know");
  });
  await step("send button disabled when input is empty", async () => {
    await home(); if (!(await page.locator(".send").isDisabled())) throw new Error("enabled");
  });
  // Voice: a stand-in for the browser's speech-to-text "hears" a question, so the test needs no microphone
  await step("mic button fills the box with the spoken question, then it can be sent", async () => {
    const vp = await ctx.newPage();
    await vp.addInitScript(() => {
      class FakeRec { start() { setTimeout(() => { this.onresult?.({ results: [[{ transcript: "What is his" }]] }); }, 150);
        setTimeout(() => { this.onresult?.({ results: [[{ transcript: "What is his notice period" }]] }); this.onend?.(); }, 450); }
        stop() { this.onend?.(); } abort() {} }
      window.webkitSpeechRecognition = FakeRec; window.SpeechRecognition = undefined;
    });
    await vp.goto(BASE, { waitUntil: "networkidle" });
    const mic = vp.getByRole("button", { name: "Speak your question" });
    await mic.waitFor({ timeout: 5000 });
    if (mobile) { // phones: mic in the send button's place until there is text
      if (await vp.locator(".send").isVisible()) throw new Error("send shown next to the mic on an empty box");
    } else {
      const mb = await mic.boundingBox(), sb = await vp.locator(".send").boundingBox();
      if (mb.x + mb.width > sb.x + 1) throw new Error("mic is not left of the send button");
    }
    await (mobile ? mic.tap() : mic.click());
    await vp.waitForFunction(() => document.querySelector(".inrow input").value === "What is his notice period", null, { timeout: 5000 });
    if (await vp.locator(".mic.on").count()) throw new Error("still shows listening after speech ended");
    if (mobile && await vp.locator(".mic").isVisible()) throw new Error("mic still shown once there is text");
    await (mobile ? vp.locator(".send").tap() : vp.locator(".send").click());
    await vp.waitForFunction(() => { const a = [...document.querySelectorAll(".msg.a")].pop(); return a && !a.querySelector(".dots"); }, null, { timeout: 20000 });
    if (!/2 months/.test(await vp.locator(".msg.a").last().innerText())) throw new Error("spoken question not answered");
    await noOverflow(vp, "home with mic");
    await vp.close();
  });
  // Speech stand-in: records what would be read aloud
  const fakeSpeech = () => {
    window.__spoken = [];
    const ss = { speaking: false, cancel() {}, getVoices: () => [], addEventListener() {}, removeEventListener() {},
      speak(u) { if (u.text.trim()) window.__spoken.push(u.text); setTimeout(() => u.onend?.(), 30); } };
    Object.defineProperty(window, "speechSynthesis", { value: ss, configurable: true });
  };
  await step("a misheard 'Pranav' is corrected, and a spoken question's answer is read aloud", async () => {
    const vp = await ctx.newPage();
    await vp.addInitScript(fakeSpeech);
    await vp.addInitScript(() => {
      class FakeRec { start() { setTimeout(() => { this.onresult?.({ results: [[{ transcript: "what has pranav built" }]] }); this.onend?.(); }, 200); } stop() { this.onend?.(); } abort() {} }
      window.webkitSpeechRecognition = FakeRec; window.SpeechRecognition = undefined;
    });
    await vp.goto(BASE, { waitUntil: "networkidle" });
    const mic = vp.getByRole("button", { name: "Speak your question" });
    await (mobile ? mic.tap() : mic.click());
    await vp.waitForFunction(() => document.querySelector(".inrow input").value === "what has Prannav built", null, { timeout: 5000 });
    await (mobile ? vp.locator(".send").tap() : vp.locator(".send").click());
    await vp.waitForFunction(() => (window.__spoken ?? []).join(" ").includes("two live apps"), null, { timeout: 20000 });
    if (!/Let's Match/.test(await vp.locator(".msg.a").last().innerText())) throw new Error("corrected question not answered");
    await vp.close();
  });
  await step("Listen reads a typed answer aloud, with the email and phone spoken naturally", async () => {
    const vp = await ctx.newPage();
    await vp.addInitScript(fakeSpeech);
    await vp.goto(BASE, { waitUntil: "networkidle" });
    await vp.locator(".inrow input").fill("How can I contact him?"); await vp.locator(".inrow input").press("Enter");
    await vp.waitForFunction(() => { const a = [...document.querySelectorAll(".msg.a")].pop(); return a && !a.querySelector(".dots"); }, null, { timeout: 20000 });
    if ((await vp.evaluate(() => window.__spoken.length)) !== 0) throw new Error("typed question was read aloud without asking");
    const listen = vp.locator(".msg.a").last().getByRole("button", { name: "Read answer aloud" });
    await (mobile ? listen.tap() : listen.click());
    const said = await vp.evaluate(() => window.__spoken.join(" "));
    if (/@|\*\*|99400/.test(said) || !/at i i m k live dot com/.test(said)) throw new Error("not spoken naturally: " + said.slice(0, 160));
    await noOverflow(vp, "answer with Listen button");
    await vp.close();
  });
  await step("blocked microphone shows a clear message", async () => {
    const vp = await ctx.newPage();
    await vp.addInitScript(() => {
      class FakeRec { start() { setTimeout(() => { this.onerror?.({ error: "not-allowed" }); this.onend?.(); }, 100); } stop() {} abort() {} }
      window.webkitSpeechRecognition = FakeRec; window.SpeechRecognition = undefined;
    });
    await vp.goto(BASE, { waitUntil: "networkidle" });
    await vp.getByRole("button", { name: "Speak your question" }).click();
    await vp.locator(".mic-err").getByText(/Microphone is blocked/).waitFor({ timeout: 5000 });
    await vp.close();
  });
  await step("no mic button where the browser has no speech-to-text", async () => {
    const vp = await ctx.newPage();
    await vp.addInitScript(() => { delete window.webkitSpeechRecognition; delete window.SpeechRecognition; window.webkitSpeechRecognition = undefined; });
    await vp.goto(BASE, { waitUntil: "networkidle" });
    await vp.waitForTimeout(500);
    if (await vp.locator(".mic").count()) throw new Error("mic shown without speech support");
    if (/Voice uses/.test(await vp.locator(".note").innerText())) throw new Error("voice note shown without speech support");
    await vp.close();
  });
  await step("chat answer cards open the right pages", async () => {
    await home();
    await tap(page.locator(".chip").first());
    await page.locator(".msg.a .mini").first().waitFor({ timeout: 20000 });
    for (const h of await page.locator(".msg.a .mini").evaluateAll((a) => a.map((x) => x.getAttribute("href"))))
      if ((await status(h)) !== 200) throw new Error(`${h} broken`);
    const [pop] = await Promise.all([ctx.waitForEvent("page"), tap(page.locator(".msg.a .mini").first())]);
    await pop.waitForLoadState(); if (!/\/works\//.test(pop.url())) throw new Error(pop.url()); await pop.close();
  });

  // ---- Works
  await home();
  if (name === "desktop") await step("'View' badge appears over a work card", async () => {
    await page.waitForTimeout(3500);
    const card = page.locator(".grid a.work").first(); await card.scrollIntoViewIfNeeded(); await page.waitForTimeout(1500);
    const bb = await card.boundingBox(); await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 3, { steps: 6 }); await page.waitForTimeout(700);
    const sc = await page.evaluate(() => new DOMMatrix(getComputedStyle(document.querySelector(".vbadge")).transform).a);
    if (sc < 0.9) throw new Error(`badge scale ${sc}`);
    await page.mouse.move(5, 5); 
  });
  for (const [i, name, site, slug] of [[0, "Let's Match", "lets-match.com", "lets-match"], [1, "Lumen", "lumenhabits.vercel.app", "lumen"]]) {
    await step(`featured: '${name}' Try the live app points to ${site}`, async () => {
      const h = await page.locator(".feat").nth(i).locator("a.btn.acc").getAttribute("href"); if (!h.includes(site)) throw new Error(h);
    });
    await step(`featured: '${name}' How it works opens its page`, async () => {
      const [pop] = await Promise.all([ctx.waitForEvent("page"), tap(page.locator(".feat").nth(i).locator("a.btn:not(.acc)"))]);
      await pop.waitForLoadState("networkidle"); if (!pop.url().endsWith(`/works/${slug}`)) throw new Error(pop.url()); await pop.close();
    });
  }
  const cards = await page.locator(".grid a.work").evaluateAll((a) => a.map((x) => x.getAttribute("href")));
  await step("four prototype cards", async () => { if (cards.length !== 4) throw new Error(cards.length); });
  await step("each prototype card shows its designed cover", async () => {
    const srcs = await page.locator(".grid .work .cover").evaluateAll((im) => im.map((i) => i.getAttribute("src")));
    if (srcs.length !== 4 || !srcs.every((x) => x.startsWith("/covers/") && x.endsWith(".webp"))) throw new Error(srcs.join(" "));
    for (const x of srcs) { const r = await ctx.request.get(new URL(x, BASE).href); if (r.status() !== 200 || !/webp/.test(r.headers()["content-type"])) throw new Error(`${x} ${r.status()}`); }
  });
  if (!reduced) await step(mobile ? "card video plays when scrolled into view" : "hovering a card swaps the cover for the playing video", async () => {
    const card = page.locator(".grid a.work").nth(2);
    if (mobile) { await card.evaluate((e) => e.scrollIntoView({ block: "center" })); }
    else { await card.scrollIntoViewIfNeeded(); await page.waitForTimeout(1200); const bb = await card.boundingBox(); await page.mouse.move(bb.x + bb.width / 2, bb.y + 60, { steps: 4 }); }
    await card.locator(".m.live").waitFor({ timeout: 10000 });
    if (!mobile) { await page.mouse.move(5, 5); await page.waitForTimeout(600); if (await card.locator(".m.live").count()) throw new Error("cover did not come back after the pointer left"); }
  });
  for (const h of ["/works/lets-match", "/works/lumen", ...cards]) {
    await step(`work page ${h}: buttons, chat, links, scroll`, async () => {
      let w;
      if (h === "/works/lets-match" || h === "/works/lumen") { w = await ctx.newPage(); await w.goto(BASE + h, { waitUntil: "networkidle" }); }
      else { await home(); [w] = await Promise.all([ctx.waitForEvent("page"), tap(page.locator(`.grid a.work[href='${h}']`))]); await w.waitForLoadState("networkidle"); }
      await noOverflow(w, h);
      const open = await w.locator("a.btn.acc").getAttribute("href");
      if (!open.startsWith("http") && (await status(open)) !== 200) throw new Error(`${open} broken`);
      const v = await w.locator(".frame video").evaluate((el) => new Promise((r) => { if (el.readyState >= 2) r(true); el.onloadeddata = () => r(true); el.onerror = () => r(false); setTimeout(() => r(el.readyState >= 1), 8000); }));
      if (!v) throw new Error("demo video did not load");
      await w.locator(".chip").first().click();
      await w.waitForFunction(() => { const a = [...document.querySelectorAll(".msg.a")].pop(); return a && !a.querySelector(".dots"); }, null, { timeout: 20000 });
      if (/don't have that/i.test(await w.locator(".msg.a").last().innerText())) throw new Error("work chat gave fallback");
      for (const l of await w.locator("a[href^='/']").evaluateAll((a) => [...new Set(a.map((x) => x.getAttribute("href")))]))
        if (!l.includes("#") && (await status(l)) !== 200) throw new Error(`broken link ${l}`);
      await w.locator(".mini").last().click(); await w.waitForURL(/\/works\//);
      await w.locator(".back").click(); await w.waitForURL(/\/#works$/);
      await w.close();
    });
  }

  // ---- CV and contact
  await home();
  await step("'View CV' opens the CV page with the PDF", async () => {
    const [pop] = await Promise.all([ctx.waitForEvent("page"), tap(page.locator("#cv a.btn.pri"))]);
    await pop.waitForLoadState(); if (!pop.url().endsWith("/cv")) throw new Error(pop.url());
    if (!(await pop.locator("iframe.cvview").count())) throw new Error("no viewer");
    await noOverflow(pop, "/cv");
    await pop.locator(".back").click(); await pop.waitForURL(/\/#cv$/); await pop.close();
  });
  await step("'Download PDF' serves a PDF", async () => {
    const r = await ctx.request.get(BASE + (await page.locator("#cv a[download]").getAttribute("href")));
    if (r.status() !== 200 || !/pdf/.test(r.headers()["content-type"])) throw new Error(`${r.status()} ${r.headers()["content-type"]}`);
  });
  await step("contact links: email, phone, LinkedIn", async () => {
    const h = await page.locator(".contact a").evaluateAll((a) => a.map((x) => x.getAttribute("href")));
    if (!h[0].startsWith("mailto:prannavb27@") || !h[1].startsWith("tel:+91") || !h[2].includes("linkedin.com/in/prannavkb")) throw new Error(h.join(" "));
  });

  // ---- Other pages
  await step("/admin shows a sign-in form; a wrong key is rejected", async () => {
    await page.goto(BASE + "/admin"); await page.locator("input[type=password]").fill("wrong-key");
    await tap(page.locator("form .send")); await page.waitForURL(/\/admin/);
    await page.waitForTimeout(400); if (await page.locator("text=Questions asked").count()) throw new Error("got in with a wrong key");
    await noOverflow(page, "/admin");
  });
  await step("robots.txt, share card, favicon load", async () => {
    for (const u of ["/robots.txt", "/opengraph-image.jpg", "/twitter-image.jpg", "/icon.png"]) if ((await status(u)) !== 200) throw new Error(u);
  });
  await step("unknown page gives 404", async () => { if ((await status("/works/nope")) !== 404) throw new Error("not 404"); });
  await step("no console or page errors", async () => { if (errors.length) throw new Error(errors.slice(0, 3).join(" | ")); });
  await ctx.close();
}
// ---- Phones that block video autoplay (iPhone Low Power Mode, data savers)
console.log("\n=== phone with autoplay blocked ===");
for (const [label, blocked, nth] of [["Let's Match demo plays on a phone", false, 0], ["Let's Match demo still animates when autoplay is blocked", true, 0], ["Lumen demo plays on a phone", false, 1], ["Lumen demo still animates when autoplay is blocked", true, 1]]) {
  const ctx = await browser.newContext(devices["iPhone 13"]);
  if (blocked) await ctx.addInitScript(() => { HTMLMediaElement.prototype.play = function () { return Promise.reject(new DOMException("blocked", "NotAllowedError")); }; });
  const p = await ctx.newPage();
  try {
    await p.goto(BASE, { waitUntil: "networkidle" }); await p.waitForTimeout(3500);
    await p.locator(".feat .phone").nth(nth).evaluate((e) => e.scrollIntoView({ block: "center" })); await p.waitForTimeout(3800);
    const r = await p.locator(".feat .phone").nth(nth).evaluate((ph) => { const v = ph.querySelector("video"), i = ph.querySelector("img"); return v ? { v: !v.paused && v.currentTime > 0.5 } : { i: !!(i && i.complete && i.naturalWidth > 0) }; });
    if (blocked ? !r.i : !r.v) throw new Error(JSON.stringify(r));
    passN++; console.log("  ✓", label);
  } catch (e) { fails.push(`[phone] ${label}: ${e.message}`); console.log("  ✗", label, "-", e.message); }
  await ctx.close();
}

await browser.close();
console.log(`\n${passN} passed, ${fails.length} failed`); fails.forEach((f) => console.log("  ✗", f));
process.exit(fails.length ? 1 : 0);
