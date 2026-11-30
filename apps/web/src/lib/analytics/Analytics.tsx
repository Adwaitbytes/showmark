"use client";

import { useEffect } from "react";
import { TRACK_SIGNAL, type QueuedEvent } from "./track";

// Mounted once in the root layout. It renders nothing and adds nothing to first paint: the tracker is a separate
// chunk fetched with a dynamic import once the browser is idle. On the check-in route it waits until the stamp
// lands or the check-in fails, so it never competes with the check-in for the network.

/** True when the visitor asked not to be tracked (Do Not Track or Global Privacy Control). */
export function optedOut(): boolean {
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
  const win = window as Window & { doNotTrack?: string };
  return nav.doNotTrack === "1" || win.doNotTrack === "1" || nav.globalPrivacyControl === true;
}

const CHECK_IN_DONE = new Set(["checkin_succeeded", "checkin_failed"]);
/** A door link that never starts a check-in (a broken code) still gets counted after this long. */
const CHECK_IN_FALLBACK_MS = 60_000;

function whenIdle(run: () => void): () => void {
  if ("requestIdleCallback" in window) {
    const handle = window.requestIdleCallback(run, { timeout: 4_000 });
    return () => window.cancelIdleCallback(handle);
  }
  const timer = setTimeout(run, 2_000);
  return () => clearTimeout(timer);
}

export function Analytics() {
  useEffect(() => {
    const path = window.location.pathname;
    if (optedOut() || path.startsWith("/admin") || path.startsWith("/dev")) return;

    let cancelIdle: (() => void) | null = null;
    let started = false;
    const start = () => {
      if (started) return;
      started = true;
      cancelIdle = whenIdle(() => {
        import("./tracker").then(
          (tracker) => tracker.startTracker(),
          (error: unknown) => console.warn("Showmark analytics did not load", error),
        );
      });
    };

    if (!path.startsWith("/c/")) {
      start();
      return () => cancelIdle?.();
    }

    // The check-in can finish before this effect runs; then the outcome is already on the queue.
    const queued = window.__smq;
    if (Array.isArray(queued) && queued.some((e: QueuedEvent) => CHECK_IN_DONE.has(e.n))) {
      start();
      return () => cancelIdle?.();
    }

    const onTrack = (event: Event) => {
      if (event instanceof CustomEvent && typeof event.detail === "string" && CHECK_IN_DONE.has(event.detail)) start();
    };
    window.addEventListener(TRACK_SIGNAL, onTrack);
    const fallback = setTimeout(start, CHECK_IN_FALLBACK_MS);
    return () => {
      window.removeEventListener(TRACK_SIGNAL, onTrack);
      clearTimeout(fallback);
      cancelIdle?.();
    };
  }, []);

  return null;
}
