"use client";

import { useCallback, useSyncExternalStore } from "react";

const EVENT = "apblitz-stored";

/**
 * A small string kept on this device. Every component using the same key stays in step, and other tabs do too.
 * It is null while the server draws the page, and when nothing is saved.
 */
export function useStored(key: string): [string | null, (value: string | null) => void] {
  const subscribe = useCallback((notify: () => void) => {
    window.addEventListener("storage", notify);
    window.addEventListener(EVENT, notify);
    return () => {
      window.removeEventListener("storage", notify);
      window.removeEventListener(EVENT, notify);
    };
  }, []);
  const value = useSyncExternalStore(
    subscribe,
    () => {
      try {
        return window.localStorage.getItem(key);
      } catch {
        return null;
      }
    },
    () => null,
  );
  const set = useCallback(
    (next: string | null) => {
      try {
        if (next === null) window.localStorage.removeItem(key);
        else window.localStorage.setItem(key, next);
      } catch {
        // Private windows can refuse. The page still works, it just won't remember.
      }
      window.dispatchEvent(new Event(EVENT));
    },
    [key],
  );
  return [value, set];
}

const never = () => () => {};
/** False while the server draws the page, true once it runs in the browser. */
export function useInBrowser() {
  return useSyncExternalStore(never, () => true, () => false);
}
