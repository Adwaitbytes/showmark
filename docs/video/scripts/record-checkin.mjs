// Records a real testnet check-in: the Judges' desk on a desktop and a fresh pass on a phone-sized viewport.
import { chromium } from "./pw.mjs";
import { writeFileSync } from "node:fs";
const BASE = "https://showmark.vercel.app";
const OUT = "rec/checkin";
const log = [];
const t0 = Date.now();
const mark = (m) => { const s = ((Date.now() - t0) / 1000).toFixed(2); log.push(`${s} ${m}`); console.log(s, m); };

const b = await chromium.launch();
const desk = await b.newContext({ viewport: { width: 1920, height: 1080 }, recordVideo: { dir: `${OUT}/desk`, size: { width: 1920, height: 1080 } } });
const dp = await desk.newPage();
await dp.goto(`${BASE}/judges`, { waitUntil: "networkidle" });
mark("desk loaded");
await dp.waitForTimeout(8000);

const res = await fetch(`${BASE}/api/judges-desk/pass`);
const { url } = await res.json();
if (!url) throw new Error(`no pass url: ${res.status}`);
mark("pass url fetched");

const phone = await b.newContext({
  viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
  userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36",
  recordVideo: { dir: `${OUT}/phone`, size: { width: 780, height: 1688 } },
});
const pp = await phone.newPage();
const navStart = Date.now();
mark("phone navigating");
await pp.goto(url, { waitUntil: "domcontentloaded" });
await pp.getByText(/You are checked in/i).first().waitFor({ timeout: 60000 });
const secs = ((Date.now() - navStart) / 1000).toFixed(1);
mark(`checked in after ${secs}s`);
await pp.waitForTimeout(4000);
await pp.screenshot({ path: `${OUT}/phone-stamp.png` });
const links = await pp.$$eval("a", (as) => as.map((a) => [a.textContent?.trim(), a.href]));
writeFileSync(`${OUT}/phone-links.json`, JSON.stringify(links, null, 2));
const txLink = links.find(([, h]) => /\/tx\/0x/.test(h));
mark(`tx link ${txLink?.[1]}`);
await pp.evaluate(() => window.scrollTo({ top: 400, behavior: "smooth" }));
await pp.waitForTimeout(2500);
await pp.evaluate(() => window.scrollTo({ top: 0, behavior: "smooth" }));
await pp.waitForTimeout(1500);
const open = pp.getByRole("link", { name: /passport/i }).first();
if (await open.count()) { await open.click(); mark("opened passport"); } else { await pp.goto(`${BASE}/pass`); mark("navigated to /pass"); }
await pp.waitForLoadState("networkidle").catch(() => {});
await pp.waitForTimeout(5000);
await pp.screenshot({ path: `${OUT}/phone-pass.png`, fullPage: true });
await pp.evaluate(() => window.scrollTo({ top: 600, behavior: "smooth" }));
await pp.waitForTimeout(3000);
await pp.evaluate(() => window.scrollTo({ top: 0, behavior: "smooth" }));
await pp.waitForTimeout(2500);
mark("phone done");
await dp.waitForTimeout(6000);
mark("desk done");
await phone.close(); await desk.close(); await b.close();
writeFileSync(`${OUT}/log.txt`, log.join("\n") + "\n");
