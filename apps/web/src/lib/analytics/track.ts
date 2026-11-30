import type { TrackProps } from "./protocol";

// The only analytics code that ships with a page. `track()` puts a named event on a queue on `window`; the
// tracker, loaded after the page is idle, drains the queue and replaces it with one that sends directly. On the
// check-in route this keeps the critical path to a few hundred bytes.

export interface QueuedEvent {
  n: string;
  props?: TrackProps;
  ms?: number;
  t: number;
}

export interface EventSink {
  push(event: QueuedEvent): unknown;
}

declare global {
  interface Window {
    __smq?: EventSink;
  }
}

/** Fired on window for each tracked event, so the loader can wait for the end of a check-in. */
export const TRACK_SIGNAL = "showmark:track";

/** Records a named event, for example `track("checkin_failed", { code: "stale_code" })`. Does nothing on the server. */
export function track(name: string, props?: TrackProps, ms?: number): void {
  if (typeof window === "undefined") return;
  (window.__smq ??= [] as QueuedEvent[]).push({ n: name, props, ms, t: Date.now() });
  window.dispatchEvent(new CustomEvent(TRACK_SIGNAL, { detail: name }));
}
