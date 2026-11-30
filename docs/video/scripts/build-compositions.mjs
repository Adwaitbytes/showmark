// Writes the HyperFrames project (index.html, one scene per file in compositions/, and the captions track)
// from the scene list below, so timing, copy and the shared brand styles live in one place.
// Run: node scripts/build-compositions.mjs   (from docs/video)
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { VOICE_LINES } from "./voice-lines.mjs";

const OUT = new URL("../project/", import.meta.url).pathname;
mkdirSync(`${OUT}compositions`, { recursive: true });

const PAPER = "#F3EFE6";
const INK = "#141311";
const VERMILION = "#E4442B";

const FONTS = `
@font-face { font-family: "Instrument Serif"; src: url("assets/fonts/instrument-serif.woff2") format("woff2"); font-weight: 400; font-style: normal; }
@font-face { font-family: "Instrument Serif"; src: url("assets/fonts/instrument-serif-italic.woff2") format("woff2"); font-weight: 400; font-style: italic; }
@font-face { font-family: "Geist"; src: url("assets/fonts/geist.woff2") format("woff2"); font-weight: 100 900; }
@font-face { font-family: "Geist Mono"; src: url("assets/fonts/geist-mono.woff2") format("woff2"); font-weight: 100 900; }`;

const NOISE =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0.08 0 0 0 0 0.07 0 0 0 0 0.06 0 0 0 0.55 0'/></filter><rect width='100%' height='100%' filter='url(%23n)' opacity='.14'/></svg>\")";

const BASE = `
${FONTS}
#root { position: absolute; inset: 0; overflow: hidden; background-color: ${PAPER}; background-image: ${NOISE}; color: ${INK}; font-family: "Geist", sans-serif; }
.serif { font-family: "Instrument Serif", serif; font-weight: 400; letter-spacing: -0.012em; }
.mono { font-family: "Geist Mono", monospace; }
.eyebrow { font-family: "Geist Mono", monospace; font-size: 28px; letter-spacing: 0.14em; text-transform: uppercase; color: rgba(20,19,17,0.62); }
.accent { color: ${VERMILION}; }
.bf { position: absolute; border-radius: 14px; overflow: hidden; background: #fbf9f4; border: 1px solid rgba(20,19,17,0.14);
  box-shadow: 0 1px 2px rgba(20,19,17,0.06), 0 12px 28px -8px rgba(20,19,17,0.18), 0 40px 80px -30px rgba(20,19,17,0.28); transform-origin: 0 0; }
.bf-bar { height: 44px; display: flex; align-items: center; gap: 18px; padding: 0 18px; background: #ebe6da; border-bottom: 1px solid rgba(20,19,17,0.12); }
.bf-dots { display: flex; gap: 8px; }
.bf-dots i { width: 11px; height: 11px; border-radius: 50%; background: rgba(20,19,17,0.18); display: block; }
.bf-url { font-family: "Geist Mono", monospace; font-size: 22px; color: rgba(20,19,17,0.72); background: rgba(255,255,255,0.55); border-radius: 7px; padding: 4px 14px; }
.bf-body { position: relative; overflow: hidden; }
.bf-body video, .bf-body img { position: absolute; left: 0; top: 0; width: 100%; height: 100%; object-fit: cover; object-position: top left; display: block; }
.push { position: absolute; inset: 0; transform-origin: 0 0; }
.phone { position: absolute; width: 404px; padding: 12px; border-radius: 54px; background: ${INK};
  box-shadow: 0 2px 4px rgba(20,19,17,0.2), 0 30px 60px -20px rgba(20,19,17,0.45); }
.phone-screen { position: relative; width: 380px; height: 822px; border-radius: 42px; overflow: hidden; background: ${PAPER}; }
.phone-screen video { position: absolute; left: 0; top: 0; width: 100%; height: 100%; object-fit: cover; display: block; }
.tag { position: absolute; font-family: "Geist Mono", monospace; font-size: 24px; color: #fff; background: ${VERMILION}; padding: 6px 12px; border-radius: 6px; white-space: nowrap; }
.ring { position: absolute; border: 3px solid ${VERMILION}; border-radius: 10px; }
`;

const SEAL = (size) => `<svg viewBox="0 0 32 32" width="${size}" height="${size}" aria-hidden="true">
  <circle cx="16" cy="16" r="14.4" fill="none" stroke="${VERMILION}" stroke-width="2.2"/>
  <circle cx="16" cy="16" r="11.1" fill="none" stroke="${VERMILION}" stroke-width="0.9"/>
  <text x="16" y="21.6" text-anchor="middle" font-size="16.5" fill="${VERMILION}" font-family="Instrument Serif, serif">S</text></svg>`;

/** A browser window holding one screen recording or screenshot, at 0.75 of the 1920 x 1080 capture. */
function frame({ id, url, x = 240, y = 50, w = 1440, media }) {
  const h = Math.round((w * 1080) / 1920);
  return `<div class="bf" id="${id}" style="left:${x}px;top:${y}px;width:${w}px;">
      <div class="bf-bar"><span class="bf-dots"><i></i><i></i><i></i></span><span class="bf-url">${url}</span></div>
      <div class="bf-body" style="height:${h}px;"><div class="push" id="${id}-push">${media}</div></div>
    </div>`;
}

const video = (id, src, start, dur) =>
  `<video id="${id}" class="clip" src="assets/clips/${src}" data-start="${start}" data-duration="${dur}" data-track-index="1" muted playsinline></video>`;

/** Standard entrance and exit for a framed shot: settle in from slightly large with a short blur, leave with a blur swap. */
const frameInOut = (sel, dur) => `
    tl.fromTo("${sel}", { opacity: 0, scale: 1.02, filter: "blur(8px)" }, { opacity: 1, scale: 1, filter: "blur(0px)", duration: 0.7, ease: "expo.out" }, 0.05);
    tl.to("${sel}", { opacity: 0, filter: "blur(8px)", duration: 0.3, ease: "power3.in" }, ${(dur - 0.35).toFixed(2)});`;

function scene({ id, dur, body, script, css = "" }) {
  const html = `<template>
  <style>${BASE}${css}</style>
  <div id="root" data-composition-id="${id}" data-width="1920" data-height="1080" data-duration="${dur}">
    ${body}
  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
    ${script}
    window.__timelines["${id}"] = tl;
  </script>
</template>
`;
  writeFileSync(`${OUT}compositions/${id}.html`, html);
}

/** A framed screen recording with nothing else on it; the captions carry the story. */
function screenScene({ id, dur, url, src, clipDur }) {
  scene({
    id,
    dur,
    body: frame({ id: `${id}-frame`, url, media: video(`${id}-video`, src, 0, clipDur) }),
    script: frameInOut(`#${id}-frame`, dur),
  });
}

// ---------------------------------------------------------------- scenes
// Each scene carries its own captions as [start, end, text] in scene seconds; the build turns them into one captions track.

const VOICE = JSON.parse(readFileSync(`${OUT}assets/voice/manifest.json`, "utf8"));
const linesFor = (scene) => VOICE_LINES.filter((l) => l.scene === scene).map((l) => ({ ...l, dur: VOICE[l.id].duration }));

/** Splits a spoken line into caption cards at sentence ends, and at commas when a sentence runs long. */
function captionCards(text) {
  const sentences = text.split(/(?<=[.?:])\s+/).map((x) => x.trim()).filter(Boolean);
  const cards = [];
  for (const sentence of sentences) {
    if (sentence.length <= 58) { cards.push(sentence); continue; }
    let cur = "";
    for (const part of sentence.split(/(?<=,)\s+/)) {
      if (cur && (cur + " " + part).length > 58) { cards.push(cur); cur = part; } else cur = cur ? `${cur} ${part}` : part;
    }
    if (cur) cards.push(cur);
  }
  // Fold very short cards into their neighbour so nothing flashes by.
  for (let i = cards.length - 1; i > 0; i--) if (cards[i].length < 14 && (cards[i - 1] + " " + cards[i]).length <= 64) { cards[i - 1] += " " + cards[i]; cards.splice(i, 1); }
  if (cards.length > 1 && cards[0].length < 14) cards.splice(0, 2, `${cards[0]} ${cards[1]}`);
  return cards;
}

/** Each scene lasts at least its picture's length, and long enough for its voice to finish with a short breath after. */
const scenes = [];
const add = (id, base, _caps, build) => {
  const lines = linesFor(id);
  const dur = Math.ceil(Math.max(base, ...lines.map((l) => l.at + l.dur + 0.7)) * 10) / 10;
  const caps = [];
  for (const l of lines) {
    if (l.caption === false) continue;
    const cards = captionCards(l.cap);
    const total = cards.reduce((n, c) => n + c.length, 0);
    let t = l.at;
    for (const c of cards) {
      const len = (l.dur * c.length) / total;
      caps.push([+t.toFixed(2), +(t + len - 0.04).toFixed(2), c]);
      t += len;
    }
  }
  scenes.push({ id, dur, caps, lines });
  build(id, dur);
};

/** A slow camera move on a frame's inner wrapper: push to a framing, hold, and optionally ease back out. */
const push = (sel, at, to, len = 2.4) =>
  `tl.to("${sel}", { scale: ${to.s}, x: ${to.x}, y: ${to.y}, duration: ${len}, ease: "power2.inOut" }, ${at});`;
const pushStart = (sel) => `tl.set("${sel}", { scale: 1, x: 0, y: 0 }, 0);`;

add("title", 6, [], (id, dur) =>
  scene({
    id, dur,
    css: `
      #title-mark { position: absolute; left: 0; right: 0; top: 270px; display: flex; justify-content: center; align-items: center; gap: 30px; }
      #title-word { font-size: 120px; line-height: 1; }
      #title-line { position: absolute; left: 0; right: 0; top: 450px; text-align: center; font-size: 112px; line-height: 1.05; }
      #title-meta { position: absolute; left: 0; right: 0; top: 760px; text-align: center; }`,
    body: `
    <div id="title-mark"><div id="title-seal">${SEAL(104)}</div><div id="title-word" class="serif">Showmark</div></div>
    <div id="title-line" class="serif"><span class="tw">Sponsors</span> <span class="tw">pay</span> <span class="tw">only</span> <span class="tw">for</span> <span class="tw">people</span><br><span class="tw">who</span> <span class="tw accent"><em>actually</em></span> <span class="tw">show</span> <span class="tw">up.</span></div>
    <div id="title-meta" class="eyebrow">QIE Hackathon 3.0, product demo, 30 Nov 2026</div>`,
    script: `
    tl.fromTo("#title-seal", { opacity: 0, scale: 1.6, rotation: -14 }, { opacity: 1, scale: 1, rotation: -6, duration: 0.3, ease: "power4.out" }, 0.15);
    tl.fromTo("#title-line .tw", { opacity: 0, filter: "blur(6px)" }, { opacity: 1, filter: "blur(0px)", duration: 0.14, ease: "power2.out", stagger: 0.07 }, 0.45);
    tl.fromTo("#title-meta", { opacity: 0 }, { opacity: 1, duration: 0.4, ease: "power2.out" }, 1.8);
    tl.to(["#title-mark", "#title-line", "#title-meta"], { opacity: 0, filter: "blur(8px)", duration: 0.3, ease: "power3.in" }, ${dur - 0.4});`,
  }));

add("problem", 9,
  [[0.3, 4.4, "Sponsors pay for a headcount on a slide."], [4.5, 8.7, "Nobody can check that those people came."]],
  (id, dur) =>
    scene({
      id, dur,
      body: frame({ id: "problem-frame", url: "showmark.vercel.app/deck", media: `<img id="problem-img" src="assets/stills/deck-problem.png" alt="">` }),
      script: `${frameInOut("#problem-frame", dur)}
    ${pushStart("#problem-frame-push")}
    ${push("#problem-frame-push", 4.2, { s: 1.6, x: -864, y: -260 }, 1.2)}`,
    }));

add("pitch", 13,
  [[0.3, 4.2, "Showmark locks the budget in escrow on QIE."], [4.3, 8.4, "It pays only when a person is verified at the door."], [8.5, 12.7, "Whatever nobody earns goes back to the sponsor."]],
  (id, dur) =>
    scene({
      id, dur,
      body: frame({ id: "pitch-frame", url: "showmark.vercel.app", media: video("pitch-video", "landing.mp4", 0, Math.min(dur, 13)) }),
      script: `${frameInOut("#pitch-frame", dur)}
    ${pushStart("#pitch-frame-push")}
    ${push("#pitch-frame-push", 0.5, { s: 1.22, x: -60, y: -20 }, 3.2)}
    ${push("#pitch-frame-push", 5.0, { s: 1, x: 0, y: 0 }, 1.0)}
    ${push("#pitch-frame-push", 8.2, { s: 1.15, x: -110, y: -30 }, 2.6)}`,
    }));

// The door and the phone: desk footage starts 5.5 s into its recording; the phone recording starts 14.2 s into the desk
// recording, so it enters at 8.7 s here and both clocks stay in step. The phone shows "You are checked in" 7.3 s after it
// opened the link, and the desk count ticks from 1 to 2 about half a second later.
const PHONE_IN = 8.7;
const STAMP = PHONE_IN + 7.3;
add("door", 26,
  [
    [0.3, 4.2, "The door screen: our Judges' desk."],
    [4.3, 8.5, "Its signed code changes every 15 seconds."],
    [8.7, 12.6, "A phone opens the door link, live on QIE testnet."],
    [12.7, 15.9, "No app. No wallet. No gas."],
    [16.0, 20.4, "Stamped in 7.3 seconds. The count goes up by one."],
    [20.5, 25.7, "Our relayer paid the network fee."],
  ],
  (id, dur) =>
    scene({
      id, dur,
      css: `
      #door-phone { left: 1400px; top: 40px; transform-origin: 50% 20%; }
      #door-watch { position: absolute; left: 110px; top: 790px; width: 1100px; height: 80px; }
      #door-watch-n { position: absolute; left: 0; bottom: 0; font-family: "Geist Mono", monospace; font-size: 72px; line-height: 1; color: ${VERMILION}; }
      #door-watch-l, #door-watch-l2 { position: absolute; left: 260px; bottom: 8px; font-size: 30px; color: rgba(20,19,17,0.75); }
      #door-watch-l2 { opacity: 0; color: ${INK}; }
      #door-live { position: absolute; left: 110px; top: 884px; font-size: 24px; }`,
      body: `
    ${frame({ id: "door-frame", url: "showmark.vercel.app/judges", media: video("door-desk", "desk.mp4", 0, 26) })}
    <div class="phone" id="door-phone"><div class="phone-screen">${video("door-phonevid", "phone-checkin.mp4", PHONE_IN, 17.3)}</div></div>
    <div id="door-watch"><span id="door-watch-n">0.0 s</span><span id="door-watch-l">since the phone opened the link</span><span id="door-watch-l2">from opening the link to the stamp</span></div>
    <div id="door-live" class="eyebrow">Live on QIE testnet, 30 Nov 2026, 19:01 IST</div>`,
      script: `${frameInOut("#door-frame", dur)}
    ${pushStart("#door-frame-push")}
    ${push("#door-frame-push", 0.6, { s: 1.12, x: -40, y: -60 }, 3.4)}
    ${push("#door-frame-push", 6.6, { s: 1, x: 0, y: 0 }, 1.2)}
    tl.to("#door-frame", { x: -144, y: 30, scale: 0.78, duration: 0.8, ease: "power2.inOut" }, ${PHONE_IN - 0.9});
    tl.fromTo("#door-phone", { opacity: 0, x: 120, scale: 1 }, { opacity: 1, x: 0, scale: 1, duration: 0.8, ease: "expo.out" }, ${PHONE_IN - 0.5});
    tl.to("#door-phone", { scale: 1.08, duration: 0.5, ease: "power3.out" }, ${STAMP - 0.25});
    tl.to("#door-phone", { scale: 1, duration: 0.8, ease: "power2.inOut" }, ${STAMP + 4.2});
    tl.to("#door-phone", { opacity: 0, filter: "blur(8px)", duration: 0.3, ease: "power3.in" }, ${dur - 0.35});
    tl.fromTo(["#door-watch", "#door-live"], { opacity: 0 }, { opacity: 1, duration: 0.4, ease: "power2.out" }, ${PHONE_IN - 0.2});
    tl.to(["#door-watch", "#door-live"], { opacity: 0, duration: 0.3, ease: "power3.in" }, ${dur - 0.35});
    const watch = { v: 0 };
    const watchEl = document.querySelector("#door-watch-n");
    tl.fromTo(watch, { v: 0 }, { v: 7.3, duration: 7.3, ease: "none", onUpdate: () => { watchEl.textContent = watch.v.toFixed(1) + " s"; } }, ${PHONE_IN});
    tl.fromTo("#door-watch-n", { scale: 1 }, { scale: 1.12, duration: 0.18, ease: "power3.out", transformOrigin: "0% 100%" }, ${STAMP});
    tl.to("#door-watch-n", { scale: 1, duration: 0.4, ease: "power2.out" }, ${STAMP + 0.18});
    tl.fromTo("#door-watch-l2", { opacity: 0 }, { opacity: 1, duration: 0.2 }, ${STAMP});
    tl.fromTo("#door-watch-l", { opacity: 1 }, { opacity: 0, duration: 0.2 }, ${STAMP});`,
    }));

const ringed = (x, still, hash, tag) =>
  frame({
    id: `explorer-${x}`,
    url: `testnet.qie.digital/tx/${hash}`,
    media: `<img src="assets/stills/${still}" alt=""><div class="ring" id="explorer-${x}-ring" style="left:292px;top:446px;width:744px;height:92px;"></div><div class="ring" id="explorer-${x}-ring2" style="left:292px;top:628px;width:770px;height:50px;"></div><div class="tag" id="explorer-${x}-tag" style="left:1076px;top:636px;">${tag}</div>`,
  });
add("explorer", 13,
  [[0.3, 4.6, "The check-in, on ShowmarkRegistry."], [4.8, 8.9, "Same block: the payout, from CampaignVault."], [9.0, 12.7, "Anyone can open both and check."]],
  (id, dur) =>
    scene({
      id, dur,
      css: `#explorer-b { opacity: 0; }`,
      body: `
    ${ringed("a", "explorer-checkin.png", "0xec4d8c…87b1", "ShowmarkRegistry")}
    ${ringed("b", "explorer-settle.png", "0x43d58c…d1b3", "CampaignVault")}`,
      script: `
    ${pushStart("#explorer-a-push")}
    ${pushStart("#explorer-b-push")}
    tl.fromTo("#explorer-a", { opacity: 0, scale: 1.02, filter: "blur(8px)" }, { opacity: 1, scale: 1, filter: "blur(0px)", duration: 0.7, ease: "expo.out" }, 0.05);
    tl.fromTo(["#explorer-a-ring", "#explorer-a-ring2", "#explorer-a-tag"], { opacity: 0, scale: 1.08 }, { opacity: 1, scale: 1, duration: 0.3, ease: "power3.out", stagger: 0.25 }, 0.9);
    ${push("#explorer-a-push", 1.2, { s: 1.3, x: -330, y: -120 }, 3.0)}
    tl.to("#explorer-a", { opacity: 0, filter: "blur(8px)", duration: 0.25, ease: "power3.in" }, 4.55);
    tl.fromTo("#explorer-b", { opacity: 0, filter: "blur(8px)" }, { opacity: 1, filter: "blur(0px)", duration: 0.35, ease: "power2.out" }, 4.7);
    tl.fromTo(["#explorer-b-ring", "#explorer-b-ring2", "#explorer-b-tag"], { opacity: 0, scale: 1.08 }, { opacity: 1, scale: 1, duration: 0.3, ease: "power3.out", stagger: 0.25 }, 5.3);
    ${push("#explorer-b-push", 5.6, { s: 1.3, x: -330, y: -120 }, 3.0)}
    ${push("#explorer-b-push", 9.2, { s: 1, x: 0, y: 0 }, 1.4)}
    tl.to("#explorer-b", { opacity: 0, filter: "blur(8px)", duration: 0.3, ease: "power3.in" }, ${dur - 0.35});`,
    }));

add("sponsor", 12,
  [[0.3, 4.0, "The sponsor sees every verified person."], [4.1, 8.0, "0.006 QIE to the attendee, 0.004 QIE to the organizer."], [8.1, 11.7, "Each payout links to its transaction."]],
  (id, dur) =>
    scene({
      id, dur,
      body: frame({ id: "sponsor-frame", url: "showmark.vercel.app/sponsor/2", media: video("sponsor-video", "sponsor.mp4", 0, Math.min(dur, 12.4)) }),
      script: `${frameInOut("#sponsor-frame", dur)}
    ${pushStart("#sponsor-frame-push")}
    ${push("#sponsor-frame-push", 0.5, { s: 1.3, x: -300, y: -150 }, 2.6)}
    ${push("#sponsor-frame-push", 3.6, { s: 1, x: 0, y: 0 }, 1.0)}
    ${push("#sponsor-frame-push", 7.6, { s: 1.3, x: -300, y: -110 }, 2.4)}`,
    }));

add("passport", 12,
  [[0.3, 4.0, "The new stamp is already in the passport."], [4.1, 8.0, "Stamps are soulbound, so they cannot be sold."], [8.1, 11.7, "Its 0.006 QIE reward is waiting there."]],
  (id, dur) =>
    scene({
      id, dur,
      css: `
      #passport-phone { left: 1250px; top: 40px; }
      #passport-copy { position: absolute; left: 200px; top: 250px; width: 900px; }
      #passport-head { font-size: 104px; line-height: 1.0; margin-top: 28px; }
      #passport-sub { font-size: 32px; line-height: 1.45; color: rgba(20,19,17,0.75); margin-top: 40px; width: 800px; }`,
      body: `
    <div id="passport-copy">
      <div class="eyebrow" id="passport-eyebrow">The attendee's passport</div>
      <div class="serif" id="passport-head">Every place they <em class="accent">actually</em> showed up.</div>
      <div id="passport-sub">The pass lives on the phone. The reward waits until they link QIE Wallet.</div>
    </div>
    <div class="phone" id="passport-phone"><div class="phone-screen">${video("passport-video", "phone-passport.mp4", 0, Math.min(dur, 14))}</div></div>`,
      script: `
    tl.fromTo("#passport-phone", { opacity: 0, y: 60 }, { opacity: 1, y: 0, duration: 0.9, ease: "expo.out" }, 0.05);
    tl.fromTo("#passport-eyebrow", { opacity: 0 }, { opacity: 1, duration: 0.3 }, 0.4);
    tl.fromTo("#passport-head", { opacity: 0, filter: "blur(8px)" }, { opacity: 1, filter: "blur(0px)", duration: 0.2, ease: "power2.out" }, 0.6);
    tl.fromTo("#passport-sub", { opacity: 0, filter: "blur(6px)" }, { opacity: 1, filter: "blur(0px)", duration: 0.25, ease: "power2.out" }, 4.2);
    tl.to(["#passport-phone", "#passport-copy"], { opacity: 0, filter: "blur(8px)", duration: 0.3, ease: "power3.in" }, ${dur - 0.35});`,
    }));

add("diagram", 8,
  [[0.3, 4.0, "The door, the phone and the code's ticket key all sign."], [4.1, 7.7, "One stamp and one payout out."]],
  (id, dur) =>
    scene({
      id, dur,
      body: frame({ id: "diagram-frame", url: "showmark.vercel.app/deck", media: `<img src="assets/stills/deck-diagram.png" alt="">` }),
      script: `${frameInOut("#diagram-frame", dur)}
    ${pushStart("#diagram-frame-push")}
    ${push("#diagram-frame-push", 0.5, { s: 1.05, x: -10, y: -20 }, 6.8)}`,
    }));

add("traction", 13,
  [[0.3, 6.4, "Every number on this page is read from the chain."], [6.5, 9.6, "Team pools are labelled apart from outside sponsors."], [9.7, 12.7, "Real events start after the mainnet launch."]],
  (id, dur) =>
    scene({
      id, dur,
      body: `${frame({ id: "traction-frame", url: "showmark.vercel.app/traction", media: video("traction-video", "traction.mp4", 0, Math.min(dur, 15)) })}
    <div class="tag" id="traction-tag" style="left:1420px;top:110px;">QIE testnet</div>`,
      script: `${frameInOut("#traction-frame", dur)}
    ${pushStart("#traction-frame-push")}
    ${push("#traction-frame-push", 0.5, { s: 1.3, x: -260, y: -180 }, 2.8)}
    ${push("#traction-frame-push", 6.2, { s: 1, x: 0, y: 0 }, 1.0)}
    tl.fromTo("#traction-tag", { opacity: 0, scale: 1.2 }, { opacity: 1, scale: 1, duration: 0.3, ease: "power3.out" }, 7.0);
    tl.to("#traction-tag", { opacity: 0, duration: 0.3 }, ${dur - 0.35});`,
    }));

add("integrations", 12,
  [[0.3, 3.8, "Built on QIE where the product needs it."], [3.9, 7.8, "QIE Wallet, QIE ID names, QIE and QUSDC escrow."], [7.9, 11.7, "The QIE/USDT oracle, QIEDEX and a Safe."]],
  (id, dur) =>
    scene({
      id, dur,
      body: frame({ id: "integrations-frame", url: "showmark.vercel.app", media: video("integrations-video", "integrations.mp4", 0, Math.min(dur, 12.2 + 6)) }),
      script: `${frameInOut("#integrations-frame", dur)}
    ${pushStart("#integrations-frame-push")}
    ${push("#integrations-frame-push", 1.4, { s: 1.4, x: -180, y: -120 }, 1.4)}`,
    }));

add("security", 11,
  [[4.0, 10.6, "Every exploit the reviewer found is now a regression test."]],
  (id, dur) =>
    scene({
      id, dur,
      css: `
      #security-eyebrow { position: absolute; left: 200px; top: 150px; }
      #security-head { position: absolute; left: 200px; top: 200px; font-size: 92px; line-height: 1.05; width: 1500px; }
      .stat { position: absolute; top: 430px; width: 460px; }
      .stat-n { font-family: "Instrument Serif", serif; font-size: 200px; line-height: 0.9; }
      .stat-l { font-size: 30px; line-height: 1.35; color: rgba(20,19,17,0.75); margin-top: 22px; border-top: 1px solid rgba(20,19,17,0.2); padding-top: 22px; }
      #security-foot { position: absolute; left: 200px; top: 810px; }`,
      body: `
    <div class="eyebrow" id="security-eyebrow">Security</div>
    <div class="serif" id="security-head">Money only moves when the contracts agree.</div>
    <div class="stat" id="stat-1" style="left:200px;"><div class="stat-n">242</div><div class="stat-l">Foundry tests, with fuzz and invariant suites, rerun 30 Nov</div></div>
    <div class="stat" id="stat-2" style="left:730px;"><div class="stat-n">100<span class="accent">%</span></div><div class="stat-l">line and branch coverage of the contracts</div></div>
    <div class="stat" id="stat-3" style="left:1260px;"><div class="stat-n">4</div><div class="stat-l">independent review rounds</div></div>
    <div class="eyebrow" id="security-foot">Audit report and Slither notes in the repo</div>`,
      script: `
    tl.fromTo("#security-eyebrow", { opacity: 0 }, { opacity: 1, duration: 0.3 }, 0.2);
    tl.fromTo("#security-head", { opacity: 0, filter: "blur(8px)" }, { opacity: 1, filter: "blur(0px)", duration: 0.2, ease: "power2.out" }, 0.35);
    tl.fromTo(".stat", { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.7, ease: "expo.out", stagger: 0.12 }, 0.9);
    tl.fromTo("#security-foot", { opacity: 0 }, { opacity: 1, duration: 0.4 }, 1.8);
    tl.to(["#security-eyebrow", "#security-head", ".stat", "#security-foot"], { opacity: 0, filter: "blur(8px)", duration: 0.3, ease: "power3.in" }, ${dur - 0.4});`,
    }));

add("mainnet", 12, [], (id, dur) =>
  scene({
    id, dur,
    css: `#mainnet-b { opacity: 0; } #mainnet-tag { left: 1336px; top: 64px; }`,
    body: `
    ${frame({ id: "mainnet-a", url: "mainnet.qie.digital/address/0x2046…6e37", media: `<img src="assets/stills/mainnet-registry.png" alt=""><div class="ring" id="mainnet-a-ring" style="left:264px;top:344px;width:1120px;height:60px;"></div><div class="ring" id="mainnet-a-ring2" style="left:264px;top:416px;width:470px;height:40px;"></div>` })}
    ${frame({ id: "mainnet-b", url: "showmark.vercel.app/judges", media: video("mainnet-desk", "mainnet-desk.mp4", 0, Math.min(dur, 12)) })}
    <div class="tag" id="mainnet-tag">QIE Mainnet, chain 1990</div>`,
    script: `
    ${pushStart("#mainnet-a-push")}
    tl.fromTo("#mainnet-a", { opacity: 0, scale: 1.02, filter: "blur(8px)" }, { opacity: 1, scale: 1, filter: "blur(0px)", duration: 0.7, ease: "expo.out" }, 0.05);
    tl.fromTo("#mainnet-tag", { opacity: 0, scale: 1.2 }, { opacity: 1, scale: 1, duration: 0.3, ease: "power3.out" }, 0.5);
    tl.fromTo(["#mainnet-a-ring", "#mainnet-a-ring2"], { opacity: 0, scale: 1.08 }, { opacity: 1, scale: 1, duration: 0.3, ease: "power3.out", stagger: 0.25 }, 1.0);
    ${push("#mainnet-a-push", 1.3, { s: 1.04, x: 0, y: -8 }, 3.6)}
    tl.to("#mainnet-a", { opacity: 0, filter: "blur(8px)", duration: 0.25, ease: "power3.in" }, 6.4);
    tl.fromTo("#mainnet-b", { opacity: 0, filter: "blur(8px)" }, { opacity: 1, filter: "blur(0px)", duration: 0.35, ease: "power2.out" }, 6.55);
    tl.to(["#mainnet-b", "#mainnet-tag"], { opacity: 0, filter: "blur(8px)", duration: 0.3, ease: "power3.in" }, ${dur - 0.35});`,
  }));

add("plan", 11,
  [[3.0, 10.6, "Each milestone is counted from contract events anyone can check."]],
  (id, dur) =>
    scene({
      id, dur,
      css: `
      #plan-eyebrow { position: absolute; left: 200px; top: 150px; }
      #plan-head { position: absolute; left: 200px; top: 200px; font-size: 92px; line-height: 1.05; }
      .ms { position: absolute; left: 200px; width: 1520px; display: flex; align-items: baseline; gap: 40px; border-top: 1px solid rgba(20,19,17,0.2); padding-top: 18px; }
      .ms-n { font-family: "Geist Mono", monospace; font-size: 28px; color: ${VERMILION}; width: 60px; }
      .ms-t { font-family: "Instrument Serif", serif; font-size: 52px; width: 560px; }
      .ms-d { font-size: 28px; color: rgba(20,19,17,0.75); }`,
      body: `
    <div class="eyebrow" id="plan-eyebrow">The next 90 days</div>
    <div class="serif" id="plan-head">10 Dec 2026 to 10 Mar 2027</div>
    <div class="ms" style="top:380px;"><span class="ms-n">01</span><span class="ms-t">Real events on mainnet</span><span class="ms-d">Campus and city events on our calendar</span></div>
    <div class="ms" style="top:490px;"><span class="ms-n">02</span><span class="ms-t">Wallet growth</span><span class="ms-d">Guests who link QIE Wallet to withdraw</span></div>
    <div class="ms" style="top:600px;"><span class="ms-n">03</span><span class="ms-t">Recurring users</span><span class="ms-d">Event series with streaks for regulars</span></div>
    <div class="ms" style="top:710px;"><span class="ms-n">04</span><span class="ms-t">Volume and monthly use</span><span class="ms-d">Counted from contract events on /traction</span></div>`,
      script: `
    tl.fromTo("#plan-eyebrow", { opacity: 0 }, { opacity: 1, duration: 0.3 }, 0.2);
    tl.fromTo("#plan-head", { opacity: 0, filter: "blur(8px)" }, { opacity: 1, filter: "blur(0px)", duration: 0.2, ease: "power2.out" }, 0.35);
    tl.fromTo(".ms", { opacity: 0, x: -24 }, { opacity: 1, x: 0, duration: 0.6, ease: "expo.out", stagger: 0.08 }, 0.9);
    tl.to(["#plan-eyebrow", "#plan-head", ".ms"], { opacity: 0, filter: "blur(8px)", duration: 0.3, ease: "power3.in" }, ${dur - 0.4});`,
    }));

add("end", 9,
  [],
  (id, dur) =>
    scene({
      id, dur,
      css: `
      #end-mark { position: absolute; left: 0; right: 0; top: 200px; display: flex; justify-content: center; align-items: center; gap: 30px; }
      #end-word { font-size: 140px; line-height: 1; }
      #end-try { position: absolute; left: 0; right: 0; top: 400px; text-align: center; font-size: 64px; }
      .end-row { position: absolute; left: 0; right: 0; text-align: center; }
      .end-row .eyebrow { display: block; margin-bottom: 8px; font-size: 28px; }
      .end-row .mono { font-size: 44px; }
      #end-note { position: absolute; left: 0; right: 0; top: 850px; text-align: center; font-size: 28px; color: rgba(20,19,17,0.7); }`,
    body: `
    <div id="end-mark"><div id="end-seal">${SEAL(124)}</div><div id="end-word" class="serif">Showmark</div></div>
    <div id="end-try" class="serif">Sponsors pay only for people who <em class="accent">actually</em> show up.</div>
    <div class="end-row" id="end-l1" style="top:530px;"><span class="eyebrow">Judges' desk, check in now</span><span class="mono">showmark.vercel.app/judges</span></div>
    <div class="end-row" id="end-l2" style="top:650px;"><span class="eyebrow">Live app and code</span><span class="mono">showmark.vercel.app</span>&nbsp;&nbsp;<span class="mono" style="color:rgba(20,19,17,0.5)">/</span>&nbsp;&nbsp;<span class="mono">github.com/Adwaitbytes/showmark</span></div>
    <div id="end-note">Built during QIE Hackathon 3.0 with AI-assisted development.</div>`,
      script: `
    tl.fromTo("#end-seal", { opacity: 0, scale: 1.6, rotation: -14 }, { opacity: 1, scale: 1, rotation: -6, duration: 0.32, ease: "power4.out" }, 0.3);
    tl.fromTo("#end-word", { opacity: 0, filter: "blur(8px)" }, { opacity: 1, filter: "blur(0px)", duration: 0.2, ease: "power2.out" }, 0.5);
    tl.fromTo("#end-try", { opacity: 0, filter: "blur(8px)" }, { opacity: 1, filter: "blur(0px)", duration: 0.2, ease: "power2.out" }, 1.0);
    tl.fromTo(["#end-l1", "#end-l2"], { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.6, ease: "expo.out", stagger: 0.12 }, 1.5);
    tl.fromTo("#end-note", { opacity: 0 }, { opacity: 1, duration: 0.4 }, 2.3);`,
    }));

// ---------------------------------------------------------------- captions

const CAPTIONS = [];
let at = 0;
for (const { dur, caps } of scenes) {
  for (const [s, e, text] of caps) CAPTIONS.push([+(at + s).toFixed(2), +(at + e).toFixed(2), text]);
  at = +(at + dur).toFixed(2);
}
const TOTAL = at;

const BANNED = /[–—!]|seamless|unlock|empower|revolutioni|leverage|game-changing|next-generation/i;
for (const [, , text] of CAPTIONS) if (BANNED.test(text)) throw new Error(`caption breaks the copy rules: ${text}`);
for (let i = 1; i < CAPTIONS.length; i++) if (CAPTIONS[i][0] < CAPTIONS[i - 1][1]) throw new Error(`captions overlap at ${CAPTIONS[i][0]}`);

writeFileSync(
  `${OUT}compositions/captions.html`,
  `<template>
  <style>${FONTS}
    #root { position: absolute; inset: 0; pointer-events: none; }
    .cap { position: absolute; left: 0; right: 0; bottom: 46px; text-align: center; opacity: 0; visibility: hidden; }
    .cap span { display: inline-block; max-width: 1480px; font-family: "Geist", sans-serif; font-weight: 500; font-size: 42px; line-height: 1.3;
      letter-spacing: -0.008em; color: ${INK}; background: rgba(243,239,230,0.94); padding: 8px 24px; border-radius: 10px; }
  </style>
  <div id="root" data-composition-id="captions" data-width="1920" data-height="1080" data-duration="${TOTAL}">
${CAPTIONS.map(([, , t], i) => `    <div class="cap" id="cap-${i}"><span>${t.replace(/&/g, "&amp;")}</span></div>`).join("\n")}
  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
    const CUES = ${JSON.stringify(CAPTIONS.map(([s, e]) => [s, e]))};
    CUES.forEach(([start, end], i) => {
      const el = "#cap-" + i;
      tl.set(el, { visibility: "visible" }, start);
      tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.15, ease: "power2.out" }, start);
      tl.to(el, { opacity: 0, duration: 0.12, ease: "power2.in" }, end - 0.12);
      tl.set(el, { opacity: 0, visibility: "hidden" }, end);
    });
    window.__timelines["captions"] = tl;
  </script>
</template>
`,
);

// An SRT sidecar for YouTube, from the same cues.
const srtTime = (s) => {
  const ms = Math.round(s * 1000);
  const p = (n, w = 2) => String(n).padStart(w, "0");
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`;
};
writeFileSync(
  new URL("../showmark-demo.srt", import.meta.url).pathname,
  CAPTIONS.map(([s, e, t], i) => `${i + 1}\n${srtTime(s)} --> ${srtTime(e)}\n${t}\n`).join("\n"),
);

// ---------------------------------------------------------------- root

let t = 0;
const hosts = scenes
  .map(({ id, dur }) => {
    const h = `      <div id="${id}" data-composition-id="${id}" data-composition-src="compositions/${id}.html" data-start="${t}" data-duration="${dur}" data-track-index="1" data-track-kind="graphics" data-width="1920" data-height="1080"></div>`;
    t = +(t + dur).toFixed(2);
    return h;
  })
  .join("\n");

let voiceAt = 0;
const voiceTags = scenes
  .flatMap(({ dur, lines }) => {
    const tags = lines.map((l) => `      <audio id="vo-${l.id}" class="clip" src="assets/voice/${l.id}.wav" data-start="${+(voiceAt + l.at).toFixed(2)}" data-duration="${l.dur}" data-track-index="3" data-volume="1"></audio>`);
    voiceAt = +(voiceAt + dur).toFixed(2);
    return tags;
  })
  .join("\n");
const doorStart = +scenes.slice(0, scenes.findIndex((x) => x.id === "door")).reduce((n, x) => n + x.dur, 0).toFixed(2);
const stampAt = +(doorStart + STAMP).toFixed(2);

writeFileSync(
  `${OUT}index.html`,
  `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1920, height=1080" />
    <title>Showmark demo</title>
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { width: 1920px; height: 1080px; overflow: hidden; background: ${PAPER}; }
      #ground { position: absolute; inset: 0; background: ${PAPER}; }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${TOTAL}" data-width="1920" data-height="1080">
      <div id="ground"></div>
${hosts}
${voiceTags}
      <audio id="sfx-stamp" class="clip" src="assets/sfx/stamp.wav" data-start="${stampAt}" data-duration="0.6" data-track-index="4" data-volume="0.55"></audio>
      <div id="captions" data-composition-id="captions" data-composition-src="compositions/captions.html" data-start="0" data-duration="${TOTAL}" data-track-index="2" data-track-kind="captions" data-width="1920" data-height="1080" style="z-index: 10;"></div>
    </div>
    <script>
      window.__timelines["main"] = gsap.timeline({ paused: true });
    </script>
  </body>
</html>
`,
);

console.log(`wrote ${scenes.length} scenes, ${CAPTIONS.length} captions, ${TOTAL} s`);
