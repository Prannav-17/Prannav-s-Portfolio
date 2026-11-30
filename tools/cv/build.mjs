// Builds public/Prannav_K_B_CV.pdf from tools/cv/cv.html (A4, one page). Run: node tools/cv/build.mjs
import { chromium } from "playwright";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.resolve(here, "../../public/Prannav_K_B_CV.pdf");
const b = await chromium.launch();
const pg = await b.newPage();
await pg.goto("file://" + path.join(here, "cv.html"));
await pg.evaluate(() => document.fonts.ready);
// Fail loudly if the content no longer fits on one A4 page
const over = await pg.evaluate(() => { const p = document.querySelector(".page"), bottom = p.getBoundingClientRect().bottom - 30; return [...p.querySelectorAll("li,p,div,span")].map((e) => Math.ceil(e.getBoundingClientRect().bottom - bottom)); });
if (Math.max(...over) > 0) { console.error("CV overflows one page by", Math.max(...over), "px. Trim content."); process.exit(1); }
await pg.pdf({ path: out, format: "A4", printBackground: true, preferCSSPageSize: true });
await b.close();
console.log("Wrote", out);
