"use client";

import { useSyncExternalStore } from "react";

// Reads a localStorage/sessionStorage key as React state. Subscribes to the
// browser's `storage` event (other tabs) and our own event (this tab), and
// renders `null` on the server so hydration never mismatches.

const EVENT = "ach:storage";

type Area = "local" | "session";
const store = (area: Area) => (area === "local" ? localStorage : sessionStorage);

function subscribe(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(EVENT, cb);
  };
}

export function useStored(key: string, area: Area = "local") {
  return useSyncExternalStore(
    subscribe,
    () => store(area).getItem(key),
    () => null,
  );
}

export function writeStored(key: string, value: string, area: Area = "local") {
  store(area).setItem(key, value);
  window.dispatchEvent(new Event(EVENT));
}

const noop = () => () => {};

/**
 * False while this component is hydrating, true after. Unlike a mounted flag
 * in a provider, it is per component: a Suspense boundary that hydrates late
 * still sees `false` during its own hydration, so it renders exactly what the
 * server rendered and only then switches to browser-stored values.
 */
export function useIsClient() {
  return useSyncExternalStore(noop, () => true, () => false);
}
