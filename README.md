# Prannav's portfolio

Live at https://prannavportfolio-inky.vercel.app (also https://prannav.vercel.app). Next.js on Vercel; every push to `main` deploys.

The home page is built around **Ask Prannav**, an assistant that answers from a hand-written knowledge base, with a language model only as a fallback.

## Project map

```
app/                      Pages and server routes (Next.js app router)
  page.tsx                Home: hero + chat, Works, About, CV, Contact
  works/[slug]/page.tsx   One page per project (Let's Match, Lumen, the 4 prototypes)
  cv/page.tsx             CV viewer (embeds public/Prannav_K_B_CV.pdf)
  admin/page.tsx          Private question log (needs ADMIN_KEY)
  api/ask/route.ts        The assistant: knowledge-base match, then the model, plus rules and safety checks
  api/status/route.ts     Shows which settings are present (never their values)
  api/admin/login/        Admin sign-in
  layout.tsx              Site-wide shell, fonts, page metadata
  globals.css             All styles
  icon.png, opengraph-image.jpg, twitter-image.jpg   Favicon and link-preview images

components/               UI pieces
  Chat.tsx                The assistant UI: messages, voice input, read-aloud, formatting
  ChatCaseStudy.tsx       "How it works" panel inside the chat
  Header.tsx              Floating nav
  Motion.tsx              Scroll and intro animations
  WorkCard.tsx, AutoVideo.tsx, Split.tsx

lib/                      Logic shared by pages and routes
  projects.ts             All project content (taglines, facts, evidence, metrics)
  knowledge.ts            Assistant search (BM25-style scoring) and answer cards
  guard.ts                Rate limits, daily model cap, cache
  log.ts                  Anonymous question log (Upstash)
  auth.ts                 Admin key check

data/knowledge.json       The assistant's knowledge base: edit answers here

public/                   Files served as-is at the site root (paths are public URLs: don't rename casually)
  Prannav_K_B_CV.pdf      The CV (built from tools/cv)
  prototypes/             The clickable prototypes (standalone HTML)
  media/                  Demo videos, posters and animated fallbacks
  covers/, shots/         Project card images
  prannav.jpg, prannav-sm.webp, wordmark.svg, logo.svg, inter.woff2

tools/
  cv/                     CV source (cv.html) and builder; fails if it runs past one page
  demo-videos/            Re-records the prototype demo videos

tests/
  smoke.mjs               Quick checks of every page and the assistant
  full.mjs                Full click-through on desktop, phone and tablet
  run-all.sh              Build, serve, run smoke tests (used by .githooks/pre-push)

design/                   Original brand files and screenshots (not served by the site)
```

## Common tasks

| Task | How |
|---|---|
| Run locally | `npm install`, then `npm run dev` and open http://localhost:3000 |
| Change an assistant answer | Edit `data/knowledge.json` (each entry: sample questions + answer) |
| Change project content | Edit `lib/projects.ts` |
| Update the CV | Edit `tools/cv/cv.html`, then `node tools/cv/build.mjs` |
| Test | `npm run build`, `npx next start -p 3311`, then `BASE_URL=http://localhost:3311 node tests/full.mjs` (and `tests/smoke.mjs`) |
| Deploy | Push to `main` |

## Settings

Copy `.env.example` to `.env.local` for local runs; on Vercel set them under Settings → Environment Variables. Without a model key the assistant still answers from the knowledge base.
