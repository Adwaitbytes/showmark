// Records the QIE testnet explorer for the check-in and its settlement, zoomed for legibility.
import { chromium } from "./pw.mjs";
import { renameSync, readdirSync, mkdirSync, rmSync } from "node:fs";
const EXP = "https://testnet.qie.digital/tx/";
const TXS = {
  checkintx: "0xec4d8cd34a44ea9a927c6986b721903b141f156aa15b03fc1e69a7e901c887b1",
  settletx: "0x43d58c594e7cd2a54fa208e78d5bca3d1ae8bbd26c7928011e49c6e5f015d1b3",
};
const b = await chromium.launch();
for (const [name, hash] of Object.entries(TXS)) {
  if (process.argv[2] && process.argv[2] !== name) continue;
  const dir = `rec/pages/${name}`; rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
  const c = await b.newContext({ viewport: { width: 1920, height: 1080 }, recordVideo: { dir, size: { width: 1920, height: 1080 } } });
  const p = await c.newPage();
  await p.goto(EXP + hash, { waitUntil: "networkidle", timeout: 90000 });
  await p.getByText("Transaction hash").first().waitFor({ timeout: 60000 });
  // The explorer's Logs tab fails to load on testnet, so the details view is shown, zoomed for reading at video size.
  await p.evaluate(() => { document.documentElement.style.zoom = "1.45"; });
  await p.waitForTimeout(10000);
  await p.screenshot({ path: `rec/pages/${name}.png` });
  await c.close();
  const f = readdirSync(dir).find((x) => x.endsWith(".webm"));
  renameSync(`${dir}/${f}`, `rec/pages/${name}.webm`); rmSync(dir, { recursive: true });
  console.log("ok", name);
}
await b.close();
