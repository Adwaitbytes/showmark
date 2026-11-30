// Records read-only public pages that show Showmark live on QIE Mainnet: the verified ShowmarkRegistry on the explorer
// and the mainnet Judges' desk. It only loads pages; it never signs, sends or checks in.
import { chromium } from "./pw.mjs";
import { renameSync, readdirSync, mkdirSync, rmSync } from "node:fs";
const REGISTRY = "https://mainnet.qie.digital/address/0x2046359d5EB76Db1588538D38A0F6451d2e16e37";

const shots = {
  "mainnet-registry": async (p) => {
    await p.goto(REGISTRY, { waitUntil: "networkidle", timeout: 90000 });
    await p.evaluate(() => { document.documentElement.style.zoom = "1.3"; });
    await p.waitForTimeout(2500);
    const tab = p.getByRole("tab", { name: /^Contract/ }).first();
    if (await tab.count()) await tab.click().catch(() => {});
    await p.waitForTimeout(6000);
    await p.screenshot({ path: "rec/pages/mainnet-registry.png" });
  },
  "mainnet-desk": async (p) => {
    await p.goto("https://showmark.vercel.app/judges", { waitUntil: "networkidle", timeout: 60000 });
    await p.waitForTimeout(12000);
    await p.screenshot({ path: "rec/pages/mainnet-desk.png" });
  },
};

const b = await chromium.launch();
for (const [name, run] of Object.entries(shots)) {
  const dir = `rec/pages/${name}`; rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
  const c = await b.newContext({ viewport: { width: 1920, height: 1080 }, recordVideo: { dir, size: { width: 1920, height: 1080 } } });
  const p = await c.newPage();
  try { await run(p); console.log("ok", name); } catch (e) { console.log("FAIL", name, e.message.split("\n")[0]); }
  await c.close();
  const f = readdirSync(dir).find((x) => x.endsWith(".webm"));
  renameSync(`${dir}/${f}`, `rec/pages/${name}.webm`); rmSync(dir, { recursive: true });
}
await b.close();
