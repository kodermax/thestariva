"use client";

import { useState, useSyncExternalStore } from "react";

const changeEvent = "stariva:list-change";

function subscribe(refresh: () => void) {
  window.addEventListener("storage", refresh);
  window.addEventListener(changeEvent, refresh);
  return () => {
    window.removeEventListener("storage", refresh);
    window.removeEventListener(changeEvent, refresh);
  };
}

function read(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function parse<T>(
  raw: string | null,
  valid: (item: unknown) => item is T,
): T[] {
  try {
    const items: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(items) ? items.filter(valid) : [];
  } catch {
    return [];
  }
}

export function useDeviceList<T>(
  name: string,
  valid: (item: unknown) => item is T,
) {
  const key = `stariva:v1:${name}`;
  const [failed, setFailed] = useState(false);
  const snapshot = useSyncExternalStore(
    subscribe,
    () => read(key),
    () => null,
  );

  function update(change: (current: T[]) => T[]) {
    const next = change(parse(read(key), valid));
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      setFailed(true);
      return false;
    }
    setFailed(false);
    window.dispatchEvent(new Event(changeEvent));
    return true;
  }

  return { items: parse(snapshot, valid), failed, update };
}

export function useDeviceSelection(name: string) {
  const list = useDeviceList(
    name,
    (item): item is string => typeof item === "string",
  );
  function toggle(value: string) {
    list.update((items) =>
      items.includes(value)
        ? items.filter((item) => item !== value)
        : [...items, value],
    );
  }
  return { selected: new Set(list.items), failed: list.failed, toggle };
}
