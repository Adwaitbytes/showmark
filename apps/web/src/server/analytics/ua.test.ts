import { describe, expect, it } from "vitest";
import { isBotAgent, parseUserAgent } from "./ua";

const UA = {
  iphoneSafari: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1",
  iphoneChrome: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0.6778.73 Mobile/15E148 Safari/604.1",
  pixelChrome: "Mozilla/5.0 (Linux; Android 15; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
  samsung: "Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/26.0 Chrome/122.0.0.0 Mobile Safari/537.36",
  androidTablet: "Mozilla/5.0 (Linux; Android 14; SM-X710) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  ipad: "Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1",
  macChrome: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  macSafari: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15",
  winEdge: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0",
  winFirefox: "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0",
  linuxOpera: "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36 OPR/115.0.0.0",
  instagram: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 357.0.0.25.101",
  googlebot: "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
  headless: "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/131.0.0.0 Safari/537.36",
  whatsapp: "WhatsApp/2.23.20.0",
  curl: "curl/8.7.1",
  vercel: "vercel-screenshot/1.0",
} as const;

describe("parseUserAgent", () => {
  it.each([
    [UA.iphoneSafari, "mobile", "iOS", "Safari"],
    [UA.iphoneChrome, "mobile", "iOS", "Chrome"],
    [UA.pixelChrome, "mobile", "Android", "Chrome"],
    [UA.samsung, "mobile", "Android", "Samsung Internet"],
    [UA.androidTablet, "tablet", "Android", "Chrome"],
    [UA.ipad, "tablet", "iOS", "Safari"],
    [UA.macChrome, "desktop", "macOS", "Chrome"],
    [UA.macSafari, "desktop", "macOS", "Safari"],
    [UA.winEdge, "desktop", "Windows", "Edge"],
    [UA.winFirefox, "desktop", "Windows", "Firefox"],
    [UA.linuxOpera, "desktop", "Linux", "Opera"],
    [UA.instagram, "mobile", "iOS", "In-app browser"],
  ])("reads %s", (ua, device, os, browser) => {
    expect(parseUserAgent(ua)).toEqual({ device, os, browser, isBot: false });
  });

  it("treats a missing agent as a bot with unknown families", () => {
    expect(parseUserAgent(null)).toEqual({ device: "bot", os: "Other", browser: "Other", isBot: true });
  });

  it("caps very long agents instead of scanning them whole", () => {
    expect(parseUserAgent(`${UA.macChrome}${"x".repeat(10_000)}`).browser).toBe("Chrome");
  });
});

describe("isBotAgent", () => {
  it.each([UA.googlebot, UA.headless, UA.whatsapp, UA.curl, UA.vercel, ""])("flags %s", (ua) => {
    expect(isBotAgent(ua)).toBe(true);
    expect(parseUserAgent(ua).device).toBe("bot");
  });

  it.each([UA.iphoneSafari, UA.pixelChrome, UA.winEdge, UA.instagram])("lets people through: %s", (ua) => {
    expect(isBotAgent(ua)).toBe(false);
  });
});
