// Generates one voice clip per line in voice-lines.mjs with Gemini TTS, trims the silence at both ends,
// normalizes each clip to -16 LUFS, and writes project/assets/voice/<id>.wav plus manifest.json with the durations.
// Reads only GEMINI_API_KEYS from the repo's .env.local and never prints a key.
// Run: node scripts/make-voice.mjs [id ...]   (from docs/video; ids limit it to those lines)
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { VOICE_LINES, DIRECTION } from "./voice-lines.mjs";

const ROOT = new URL("../", import.meta.url).pathname;
const OUT = `${ROOT}project/assets/voice`;
const RAW = `${ROOT}rec/voice`;
mkdirSync(OUT, { recursive: true });
mkdirSync(RAW, { recursive: true });

const MODEL = "gemini-3.8-flash-tts";
const ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;
const VOICE = "Sulafat";

function readKeys() {
  const env = readFileSync(`${ROOT}../../.env.local`, "utf8");
  const line = env.split("\n").find((l) => l.startsWith("GEMINI_API_KEYS="));
  if (!line) throw new Error("GEMINI_API_KEYS is not set in .env.local");
  const keys = line.slice("GEMINI_API_KEYS=".length).replace(/^["']|["']$/g, "").split(",").map((k) => k.trim()).filter(Boolean);
  if (keys.length === 0) throw new Error("GEMINI_API_KEYS is empty");
  return keys;
}

const keys = readKeys();
let keyIndex = 0;

async function speak(text) {
  for (let attempt = 0; attempt < keys.length * 3; attempt++) {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": keys[keyIndex] },
      body: JSON.stringify({
        contents: [{ parts: [{ text: DIRECTION ? `${DIRECTION} ${text}` : text }] }],
        generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICE } } } },
      }),
    });
    if (res.status === 429 || res.status >= 500) {
      keyIndex = (keyIndex + 1) % keys.length;
      await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
      continue;
    }
    if (!res.ok) throw new Error(`TTS failed with HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);
    const body = await res.json();
    const part = body.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
    if (!part) throw new Error("TTS response had no audio");
    const audio = Buffer.from(part.inlineData.data, "base64");
    if (audio.subarray(0, 4).toString("ascii") !== "RIFF") throw new Error(`TTS audio is not a WAV (${part.inlineData.mimeType})`);
    return audio;
  }
  throw new Error("TTS kept failing after rotating through every key");
}

const duration = (file) =>
  Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file]).toString().trim());

const only = process.argv.slice(2);
const manifestPath = `${OUT}/manifest.json`;
const manifest = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, "utf8")) : {};

for (const line of VOICE_LINES) {
  if (only.length && !only.includes(line.id)) continue;
  const raw = `${RAW}/${line.id}.wav`;
  writeFileSync(raw, await speak(line.say));
  const out = `${OUT}/${line.id}.wav`;
  // Trim leading and trailing silence, then normalize to -16 LUFS so every clip sits at the same level.
  execFileSync("ffmpeg", ["-y", "-v", "error", "-i", raw, "-af",
    "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.1,areverse,loudnorm=I=-16:TP=-1.5:LRA=11",
    "-ar", "48000", "-ac", "1", out]);
  manifest[line.id] = { duration: +duration(out).toFixed(3) };
  console.log(`${line.id}: ${manifest[line.id].duration} s`);
}
writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
