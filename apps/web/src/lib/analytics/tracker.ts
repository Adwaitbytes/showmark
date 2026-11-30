import { MAX_BATCH_BYTES, MAX_BATCH_ITEMS, TRACK_ENDPOINT, type TrackBatch, type TrackContext, type TrackItem, type VitalName } from "./protocol";
import { cleanErrorMessage, cleanHref, cleanLabel, cleanPath, referrerHost } from "./sanitize";
import type { EventSink, QueuedEvent } from "./track";

// The first-party tracker. Loaded by <Analytics /> after the page is idle, never on the critical path. No cookies:
// a random visitor id in localStorage and a session id in sessionStorage that is renewed after 30 minutes without
// activity. It records pageviews, engaged time and scroll depth, clicks on links and buttons (role, visible label,
// destination path), named events from track(), JavaScript errors and web vitals. It never reads form fields, the
// URL fragment (door links keep the ticket key there) or query values other than utm_*.

const VISITOR_KEY = "showmark.analytics.visitor";
const SESSION_KEY = "showmark.analytics.session";
const SESSION_IDLE_MS = 30 * 60_000;
const HEARTBEAT_MS = 15_000;
const FLUSH_DELAY_MS = 1_000;
const MAX_CLICKS_PER_PAGE = 100;
const MAX_ERRORS_PER_PAGE = 10;
/** Pages where people connect a wallet; only there is the wallet store watched. */
const WALLET_PATHS = ["/pass/link", "/organize", "/door", "/sponsor"];

interface Page {
  id: string;
  path: string;
  engagedMs: number;
  activeSince: number | null;
  scroll: number;
  sent: { ms: number; scroll: number };
  clicks: number;
  errors: Set<string>;
}

let started = false;
let visitor = "";
let session = "";
let context: TrackContext | null = null;
let page: Page | null = null;
const queue: TrackItem[] = [];
let flushTimer: ReturnType<typeof setTimeout> | null = null;
let lastSlide: string | null = null;
let walletWatched = false;
const memory = new Map<string, string>();

function randomId(): string {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** Storage can throw (private windows, blocked site data); then ids live in memory for this page only. */
function readStore(store: () => Storage, key: string): string | null {
  try {
    return store().getItem(key);
  } catch {
    return memory.get(key) ?? null;
  }
}

function writeStore(store: () => Storage, key: string, value: string): void {
  try {
    store().setItem(key, value);
  } catch {
    memory.set(key, value);
  }
}

const local = () => window.localStorage;
const sessionStore = () => window.sessionStorage;
const validId = (value: string | null): value is string => value !== null && /^[A-Za-z0-9_-]{8,40}$/.test(value);

function visitorId(): string {
  const existing = readStore(local, VISITOR_KEY);
  if (validId(existing)) return existing;
  const id = randomId();
  writeStore(local, VISITOR_KEY, id);
  return id;
}

/** The current session id, renewed after 30 minutes without activity. Returns true in `rotated` when it changed. */
function touchSession(now: number): { id: string; rotated: boolean } {
  let id: string | null = null;
  let last = 0;
  const raw = readStore(sessionStore, SESSION_KEY);
  if (raw) {
    const [storedId, storedLast] = raw.split(":");
    if (validId(storedId) && Number.isFinite(Number(storedLast))) {
      id = storedId;
      last = Number(storedLast);
    }
  }
  if (!id || now - last > SESSION_IDLE_MS) id = randomId();
  writeStore(sessionStore, SESSION_KEY, `${id}:${now}`);
  return { id, rotated: id !== session };
}

function size(width: number, height: number): string {
  return `${Math.min(99_999, Math.max(0, Math.round(width)))}x${Math.min(99_999, Math.max(0, Math.round(height)))}`;
}

function readContext(): TrackContext {
  const root = document.documentElement;
  const dark = root.dataset.theme === "dark" || (root.dataset.theme !== "light" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  let tz = "";
  try {
    tz = Intl.DateTimeFormat().resolvedOptions().timeZone ?? "";
  } catch {
    // Old engines without Intl time zones: leave it blank.
    tz = "";
  }
  return {
    screen: size(window.screen.width, window.screen.height),
    viewport: size(window.innerWidth, window.innerHeight),
    lang: (navigator.language ?? "").slice(0, 35),
    tz: tz.slice(0, 64),
    theme: dark ? "dark" : "light",
    ref: referrerHost(document.referrer, window.location.host),
    utm: cleanPath(window.location.pathname, window.location.search).utm,
  };
}

// ------------------------------------------------------------------------------------------ queue and sending

function enqueue(item: TrackItem): void {
  const { id, rotated } = touchSession(Date.now());
  if (rotated) {
    // The old session's items go out under the old id before the new session starts.
    send(false);
    session = id;
  }
  queue.push(item);
  if (queue.length >= MAX_BATCH_ITEMS) send(false);
  else scheduleFlush();
}

function scheduleFlush(): void {
  if (flushTimer !== null) return;
  flushTimer = setTimeout(() => {
    flushTimer = null;
    send(false);
  }, FLUSH_DELAY_MS);
}

function encode(items: TrackItem[]): string {
  const batch: TrackBatch = { v: visitor, s: session, c: context ?? readContext(), e: items };
  return JSON.stringify(batch);
}

const bytes = (text: string) => new Blob([text]).size;

/** Sends everything queued, in batches under 8 KB. `beacon` is for the page going away. */
function send(beacon: boolean): void {
  if (flushTimer !== null) {
    clearTimeout(flushTimer);
    flushTimer = null;
  }
  while (queue.length > 0) {
    let items = queue.splice(0, MAX_BATCH_ITEMS);
    let body = encode(items);
    while (bytes(body) > MAX_BATCH_BYTES && items.length > 1) {
      const half = Math.ceil(items.length / 2);
      queue.unshift(...items.slice(half));
      items = items.slice(0, half);
      body = encode(items);
    }
    // Every field is bounded, so a single item cannot reach 8 KB; this guards against a future field that could.
    if (bytes(body) > MAX_BATCH_BYTES) continue;
    if (beacon && typeof navigator.sendBeacon === "function" && navigator.sendBeacon(TRACK_ENDPOINT, new Blob([body], { type: "application/json" }))) continue;
    fetch(TRACK_ENDPOINT, { method: "POST", body, keepalive: true, credentials: "omit", headers: { "content-type": "application/json" } }).catch(() => {
      // A lost analytics batch is acceptable; retrying would only add load while the network or server is down.
    });
  }
}

// ------------------------------------------------------------------------------------------ pages and engagement

const isActive = () => document.visibilityState === "visible" && document.hasFocus();

function settleActive(): void {
  if (!page) return;
  const now = performance.now();
  if (page.activeSince !== null) page.engagedMs += now - page.activeSince;
  page.activeSince = isActive() ? now : null;
}

function measureScroll(): void {
  if (!page) return;
  const height = document.documentElement.scrollHeight;
  const seen = window.scrollY + window.innerHeight;
  const depth = height <= window.innerHeight ? 100 : Math.min(100, Math.round((seen / height) * 100));
  if (depth > page.scroll) page.scroll = depth;
}

/** Queues an engagement update for the current page when its engaged time or scroll moved. */
function reportEngagement(): void {
  if (!page) return;
  settleActive();
  const ms = Math.round(page.engagedMs);
  if (ms - page.sent.ms < 1_000 && page.scroll === page.sent.scroll) return;
  page.sent = { ms, scroll: page.scroll };
  enqueue({ k: "engage", id: page.id, p: page.path, t: Date.now(), ms: Math.min(ms, 86_400_000), sc: page.scroll });
}

function currentPath(): string {
  return cleanPath(window.location.pathname, window.location.search).path;
}

function startPage(): void {
  if (page) {
    reportEngagement();
    reportVitals();
  }
  const path = currentPath();
  page = { id: randomId(), path, engagedMs: 0, activeSince: isActive() ? performance.now() : null, scroll: 0, sent: { ms: 0, scroll: 0 }, clicks: 0, errors: new Set() };
  enqueue({ k: "pageview", id: page.id, p: path, t: Date.now() });
  requestAnimationFrame(measureScroll);

  const bare = window.location.pathname;
  if (bare === "/scan") emit({ n: "scan_opened", t: Date.now() });
  if (bare === "/judges") emit({ n: "judges_desk_viewed", t: Date.now() });
  if (bare === "/deck") onDeckHash();
  if (!walletWatched && WALLET_PATHS.some((prefix) => bare.startsWith(prefix))) watchWallet();
}

function onUrlChange(): void {
  if (!page) return;
  if (window.location.pathname === "/deck") onDeckHash();
  if (currentPath() !== page.path) startPage();
}

/** The deck keeps its slide number in the hash; a numeric hash on /deck is the only fragment ever read. */
function onDeckHash(): void {
  const slide = window.location.hash.slice(1);
  if (!/^\d{1,2}$/.test(slide) || slide === lastSlide) return;
  lastSlide = slide;
  emit({ n: "deck_slide_viewed", props: { slide: Number(slide) }, t: Date.now() });
}

function patchHistory(): void {
  for (const method of ["pushState", "replaceState"] as const) {
    const original = window.history[method];
    window.history[method] = function patched(this: History, ...args: Parameters<History["pushState"]>) {
      const result = original.apply(this, args);
      queueMicrotask(onUrlChange);
      return result;
    };
  }
  window.addEventListener("popstate", onUrlChange);
  window.addEventListener("hashchange", onUrlChange);
}

// ------------------------------------------------------------------------------------------ named events, clicks, errors

function emit(event: QueuedEvent): void {
  enqueue({ k: "event", id: randomId(), p: page?.path ?? currentPath(), t: event.t, n: event.n, props: event.props, ms: event.ms });
}

function drainQueue(): void {
  const waiting = window.__smq;
  const sink: EventSink = { push: emit };
  window.__smq = sink;
  if (Array.isArray(waiting)) for (const event of waiting as QueuedEvent[]) emit(event);
}

function onClick(event: MouseEvent): void {
  if (!page || page.clicks >= MAX_CLICKS_PER_PAGE || !(event.target instanceof Element)) return;
  const target = event.target.closest("a[href], button, [role='button']");
  if (!target) return;
  page.clicks++;
  const role = target instanceof HTMLAnchorElement ? "link" : "button";
  // The visible text or accessible name of the control itself; inputs are never matched, so no typed value is read.
  const text = target.getAttribute("aria-label") ?? (target instanceof HTMLElement ? target.innerText : target.textContent) ?? "";
  const href = target instanceof HTMLAnchorElement ? cleanHref(target.href, window.location.origin) : undefined;
  enqueue({ k: "click", id: randomId(), p: page.path, t: Date.now(), role, label: cleanLabel(text), ...(href ? { href } : {}) });
}

function recordError(message: string): void {
  if (!page || page.errors.size >= MAX_ERRORS_PER_PAGE) return;
  const msg = cleanErrorMessage(message);
  if (page.errors.has(msg)) return;
  page.errors.add(msg);
  enqueue({ k: "error", id: randomId(), p: page.path, t: Date.now(), msg });
}

function onError(event: ErrorEvent): void {
  recordError(event.message || "Script error");
}

function onRejection(event: PromiseRejectionEvent): void {
  const reason: unknown = event.reason;
  recordError(reason instanceof Error ? `${reason.name}: ${reason.message}` : typeof reason === "string" ? reason : "Unhandled promise rejection");
}

// ------------------------------------------------------------------------------------------ web vitals

const vitals: Partial<Record<VitalName, number>> = {};
let vitalsPath: string | null = null;
let vitalsSent = false;

function observe(type: string, onEntries: (entries: PerformanceEntryList) => void, options: PerformanceObserverInit = {}): void {
  if (!PerformanceObserver.supportedEntryTypes?.includes(type)) return;
  new PerformanceObserver((list) => onEntries(list.getEntries())).observe({ type, buffered: true, ...options });
}

function watchVitals(): void {
  vitalsPath = currentPath();
  const nav = performance.getEntriesByType("navigation")[0];
  if (nav instanceof PerformanceNavigationTiming && nav.responseStart > 0) vitals.TTFB = Math.round(nav.responseStart);

  observe("largest-contentful-paint", (entries) => {
    const last = entries[entries.length - 1];
    if (last) vitals.LCP = Math.round(last.startTime);
  });

  // CLS: the largest burst of layout shifts (gaps under 1 s, at most 5 s long) not caused by input.
  let windowValue = 0;
  let windowStart = 0;
  let previous = 0;
  observe("layout-shift", (entries) => {
    for (const entry of entries) {
      if (!("value" in entry) || typeof entry.value !== "number") continue;
      if ("hadRecentInput" in entry && entry.hadRecentInput === true) continue;
      if (entry.startTime - previous > 1_000 || entry.startTime - windowStart > 5_000) {
        windowValue = 0;
        windowStart = entry.startTime;
      }
      windowValue += entry.value;
      previous = entry.startTime;
      vitals.CLS = Math.max(vitals.CLS ?? 0, Math.round(windowValue * 1000));
    }
  });

  // INP, approximated by the slowest interaction, which equals INP for pages with fewer than 50 interactions.
  observe(
    "event",
    (entries) => {
      for (const entry of entries) {
        const interaction = "interactionId" in entry && typeof entry.interactionId === "number" ? entry.interactionId : 0;
        if (interaction > 0) vitals.INP = Math.max(vitals.INP ?? 0, Math.round(entry.duration));
      }
    },
    { durationThreshold: 40 } as PerformanceObserverInit,
  );
}

/** Vitals describe the page as it was loaded, so they are sent once: when it is hidden or first navigated away from. */
function reportVitals(): void {
  if (vitalsSent || !vitalsPath) return;
  vitalsSent = true;
  for (const name of ["TTFB", "LCP", "CLS", "INP"] as const) {
    const value = vitals[name];
    if (value !== undefined) enqueue({ k: "vital", id: randomId(), p: vitalsPath, t: Date.now(), n: name, v: Math.min(600_000, Math.max(0, value)) });
  }
}

// ------------------------------------------------------------------------------------------ wallet

/** Watches the shared wallet store for connect attempts. Only the public address of a connected wallet is kept. */
function watchWallet(): void {
  walletWatched = true;
  import("@/lib/wallet/wallet-store").then(
    (store) => {
      let previous = store.getSnapshot().status;
      store.subscribe(() => {
        const state = store.getSnapshot();
        if (state.status === previous) return;
        previous = state.status;
        if (state.status === "connecting") emit({ n: "wallet_connect_started", t: Date.now() });
        else if ((state.status === "connected" || state.status === "wrong-chain") && state.account)
          emit({ n: "wallet_connect_succeeded", props: { address: state.account, chain: state.status === "connected" ? "ok" : "wrong" }, t: Date.now() });
        else if (state.status === "error") emit({ n: "wallet_connect_failed", props: { code: state.error?.code ?? "unknown" }, t: Date.now() });
      });
    },
    (error: unknown) => console.warn("Showmark analytics could not watch the wallet", error),
  );
}

// ------------------------------------------------------------------------------------------ start

function onHide(): void {
  if (document.visibilityState === "hidden") {
    reportEngagement();
    reportVitals();
    send(true);
  } else {
    // Back after a long absence: a new session needs its own pageview to have an entry page.
    const { rotated } = touchSession(Date.now());
    if (rotated) startPage();
    settleActive();
  }
}

export function startTracker(): void {
  if (started || typeof window === "undefined") return;
  started = true;
  visitor = visitorId();
  session = touchSession(Date.now()).id;
  context = readContext();

  startPage();
  drainQueue();
  patchHistory();
  watchVitals();

  let scrollQueued = false;
  window.addEventListener(
    "scroll",
    () => {
      if (scrollQueued) return;
      scrollQueued = true;
      requestAnimationFrame(() => {
        scrollQueued = false;
        measureScroll();
      });
    },
    { passive: true },
  );
  document.addEventListener("click", onClick, { capture: true, passive: true });
  document.addEventListener("visibilitychange", onHide);
  window.addEventListener("focus", settleActive);
  window.addEventListener("blur", settleActive);
  window.addEventListener("pagehide", () => {
    reportEngagement();
    reportVitals();
    send(true);
  });
  window.addEventListener("error", onError);
  window.addEventListener("unhandledrejection", onRejection);
  setInterval(() => {
    if (isActive()) reportEngagement();
  }, HEARTBEAT_MS);
}
