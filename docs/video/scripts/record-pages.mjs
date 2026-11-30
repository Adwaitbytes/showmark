// Records desktop screen clips of the live app, one webm per shot. Pass a shot name to record only that one.
import { chromium } from "./pw.mjs";
import { renameSync, readdirSync, mkdirSync, rmSync } from "node:fs";
const BASE = "https://showmark.vercel.app";
const only = process.argv[2];

const glide = (page, y, ms) => page.evaluate(([y, ms]) => new Promise((done) => {
  const from = scrollY, t0 = performance.now();
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const step = (now) => { const t = Math.min(1, (now - t0) / ms); scrollTo(0, from + (y - from) * ease(t)); t < 1 ? requestAnimationFrame(step) : done(); };
  requestAnimationFrame(step);
}), [y, ms]);

const shots = {
  landing: async (p) => { await p.goto(BASE + "/", { waitUntil: "networkidle" }); await p.waitForTimeout(4000); await glide(p, 1060, 2200); await p.waitForTimeout(5000); },
  integrations: async (p) => { await p.goto(BASE + "/", { waitUntil: "networkidle" }); await p.evaluate(() => scrollTo(0, 2560)); await p.waitForTimeout(2500); await glide(p, 3000, 6000); await p.waitForTimeout(2000); },
  sponsor: async (p) => { await p.goto(BASE + "/sponsor/2", { waitUntil: "networkidle" }); await p.waitForTimeout(4000); await glide(p, 1500, 3000); await p.waitForTimeout(5000); },
  traction: async (p) => { await p.goto(BASE + "/traction", { waitUntil: "networkidle" }); await p.waitForTimeout(4000); await glide(p, 560, 2500); await p.waitForTimeout(3500); await glide(p, 1060, 2500); await p.waitForTimeout(3500); },
};

const b = await chromium.launch();
for (const [name, run] of Object.entries(shots)) {
  if (only && only !== name) continue;
  const dir = `rec/pages/${name}`; rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
  const c = await b.newContext({ viewport: { width: 1920, height: 1080 }, recordVideo: { dir, size: { width: 1920, height: 1080 } } });
  const p = await c.newPage();
  try { await run(p); console.log("ok", name); } catch (e) { console.log("FAIL", name, e.message.split("\n")[0]); }
  await c.close();
  const f = readdirSync(dir).find((x) => x.endsWith(".webm"));
  renameSync(`${dir}/${f}`, `rec/pages/${name}.webm`); rmSync(dir, { recursive: true });
}
await b.close();
