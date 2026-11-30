import { describe, expect, it } from "vitest";
import { cleanErrorMessage, cleanHref, cleanLabel, cleanPath, doorEventId, maskSecrets, referrerHost } from "./sanitize";

const SIG = `0x${"ab".repeat(65)}`;
const KEY = `0x${"1f".repeat(32)}`;
const ADDRESS = "0xAaca310b66413Ebbf240b59dFE75Fb873d903660";

describe("cleanPath", () => {
  it("reduces a door link to /c/[token] and never keeps the ticket key", () => {
    const { path } = cleanPath("/c/12.1732950000.MEUCIQDx_abc-def#ticketKeyMaterial");
    expect(path).toBe("/c/[token]");
    expect(path).not.toContain("ticketKey");
  });

  it("keeps query keys, drops their values, and lifts utm values out", () => {
    expect(cleanPath("/deck", "?notes=1&utm_source=x&utm_campaign=Judges&token=secret")).toEqual({
      path: "/deck?notes&token",
      utm: { source: "x", campaign: "Judges" },
    });
  });

  it("masks signatures and opaque tokens in segments but keeps addresses", () => {
    expect(cleanPath(`/p/${ADDRESS}`).path).toBe(`/p/${ADDRESS}`);
    expect(cleanPath(`/tx/${SIG}`).path).toBe("/tx/[token]");
    expect(cleanPath(`/tx/v:${KEY}`).path).toBe("/tx/v:[hex]");
    expect(cleanPath(`/x/${"a".repeat(60)}`).path).toBe("/x/[token]");
  });

  it("bounds the length", () => {
    expect(cleanPath(`/${"seg/".repeat(100)}`).path.length).toBeLessThanOrEqual(200);
  });
});

describe("secrets and labels", () => {
  it("masks long hex runs, with or without 0x", () => {
    expect(maskSecrets(`sig ${SIG} key ${KEY.slice(2)} addr ${ADDRESS}`)).toBe(`sig [hex] key [hex] addr ${ADDRESS}`);
  });

  it("collapses and truncates labels to 60 characters", () => {
    const label = cleanLabel(`  Check   in\n now ${"x".repeat(100)}`);
    expect(label.startsWith("Check in now x")).toBe(true);
    expect(label.length).toBe(60);
  });

  it("keeps only the first line of an error, masked", () => {
    expect(cleanErrorMessage(`Failed for ${KEY}\n    at secret (file.js:1:1)`)).toBe("Failed for [hex]");
    expect(cleanErrorMessage("")).toBe("Unknown error");
  });
});

describe("urls", () => {
  it("records only another site's host as the referrer", () => {
    expect(referrerHost("https://t.co/abc?x=1", "showmark.app")).toBe("t.co");
    expect(referrerHost("https://showmark.app/traction", "showmark.app")).toBeNull();
    expect(referrerHost("not a url", "showmark.app")).toBeNull();
    expect(referrerHost("", "showmark.app")).toBeNull();
  });

  it("turns hrefs into a clean path or a host", () => {
    const origin = "https://showmark.app";
    expect(cleanHref("/c/1.2.sig#key", origin)).toBe("/c/[token]");
    expect(cleanHref("https://showmark.app/traction?tab=a#x", origin)).toBe("/traction?tab");
    expect(cleanHref("https://mainnet.qie.digital/address/0x1", origin)).toBe("mainnet.qie.digital");
    expect(cleanHref("javascript:alert(1)", origin)).toBeUndefined();
  });

  it("reads the event id from a door path", () => {
    expect(doorEventId("/c/42.1732950000.sig")).toBe("42");
    expect(doorEventId("/pass")).toBeNull();
  });
});
