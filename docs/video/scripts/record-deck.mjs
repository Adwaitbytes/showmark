// Prints section offsets for the pages the recordings scroll through, and screenshots all ten /deck slides into rec/probe.
import { chromium } from "./pw.mjs";
const b = await chromium.launch();
const p = await (await b.newContext({ viewport: { width: 1920, height: 1080 } })).newPage();
for (const u of ["/", "/traction", "/sponsor/2", "/sponsor"]) {
  await p.goto("https://showmark.vercel.app" + u, { waitUntil: "networkidle" });
  const hs = await p.$$eval("h1,h2,h3", (els) => els.map((e) => `${Math.round(e.getBoundingClientRect().top + scrollY)} ${e.tagName} ${e.textContent.trim().slice(0, 70)}`));
  console.log("==", u, await p.evaluate(() => document.documentElement.scrollHeight)); console.log(hs.join("\n"));
}
await p.goto("https://showmark.vercel.app/deck", { waitUntil: "networkidle" });
for (let i = 0; i < 10; i++) { await p.screenshot({ path: `rec/probe/deck${i+1}.png` }); await p.keyboard.press("ArrowRight"); await p.waitForTimeout(900); }
await b.close();
