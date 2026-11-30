// A small user agent parser: device class, OS family and browser family, which is all the dashboard shows.
// Hand-written so it has no dependency and every rule is covered by ua.test.ts. Order matters: browsers that
// embed another browser's token (Edge and Opera say "Chrome", Chrome says "Safari") are checked first.

export type DeviceType = "mobile" | "tablet" | "desktop" | "bot";

export interface ParsedAgent {
  device: DeviceType;
  os: string;
  browser: string;
  isBot: boolean;
}

const BOT =
  /bot\b|bot\/|crawl|spider|slurp|scrape|headless|lighthouse|pagespeed|preview|facebookexternalhit|embedly|whatsapp|telegram|discord|slack|vercel|curl\/|wget\/|python-requests|python-urllib|aiohttp|httpx|go-http-client|node-fetch|undici|axios\/|okhttp|java\/|libwww|phantomjs|puppeteer|playwright|selenium|uptime|monitor|pingdom|statuscake|datadog|chrome-lighthouse|gptbot|claudebot|perplexity|bytespider|petalbot|yandex|baiduspider|duckduckbot|applebot|ahrefs|semrush|mj12/i;

/** True for crawlers, link previewers, monitors, scripts and automated browsers. An empty agent is a bot. */
export function isBotAgent(ua: string): boolean {
  if (ua.trim() === "") return true;
  return BOT.test(ua);
}

const BROWSERS: [RegExp, string][] = [
  [/EdgiOS|EdgA|Edg\//, "Edge"],
  [/OPR\/|OPiOS|Opera/, "Opera"],
  [/SamsungBrowser/, "Samsung Internet"],
  [/UCBrowser/, "UC Browser"],
  [/YaBrowser/, "Yandex"],
  [/Brave/, "Brave"],
  [/Vivaldi/, "Vivaldi"],
  [/MetaMask|Trust\/|TokenPocket|imToken|QIEWallet|qiewallet/i, "Wallet browser"],
  [/FBAN|FBAV|Instagram|Line\/|Twitter|LinkedInApp/, "In-app browser"],
  [/FxiOS|Firefox\//, "Firefox"],
  [/CriOS|Chrome\/|Chromium\//, "Chrome"],
  [/Safari\//, "Safari"],
];

function browserOf(ua: string): string {
  for (const [pattern, name] of BROWSERS) if (pattern.test(ua)) return name;
  return "Other";
}

function osOf(ua: string): string {
  if (/iPhone|iPad|iPod/.test(ua)) return "iOS";
  if (/Android/.test(ua)) return "Android";
  if (/CrOS/.test(ua)) return "ChromeOS";
  if (/Windows/.test(ua)) return "Windows";
  // iPadOS 13+ reports itself as a Mac; the touch check happens on the client, so it stays macOS here.
  if (/Macintosh|Mac OS X/.test(ua)) return "macOS";
  if (/Linux|X11/.test(ua)) return "Linux";
  return "Other";
}

function deviceOf(ua: string, os: string): DeviceType {
  if (/iPad|Tablet/.test(ua)) return "tablet";
  // Android phones say "Mobile"; Android tablets do not.
  if (os === "Android") return /Mobile/.test(ua) ? "mobile" : "tablet";
  if (/Mobi|iPhone|iPod|Windows Phone/.test(ua)) return "mobile";
  return "desktop";
}

export function parseUserAgent(raw: string | null | undefined): ParsedAgent {
  const ua = (raw ?? "").slice(0, 512);
  const isBot = isBotAgent(ua);
  const os = osOf(ua);
  return { device: isBot ? "bot" : deviceOf(ua, os), os, browser: browserOf(ua), isBot };
}
