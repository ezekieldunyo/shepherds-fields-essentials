"use client";

import { useSyncExternalStore } from "react";
import {
  addLine,
  parseCart,
  removeLine,
  setQuantity,
  type CartLine,
} from "./cart";

/** The cart, kept on the customer's device in localStorage (C-06). */
const STORAGE_KEY = "sfe.cart";

const listeners = new Set<() => void>();
let lines: CartLine[] | null = null;

function read(): CartLine[] {
  if (lines === null) {
    try {
      lines = parseCart(localStorage.getItem(STORAGE_KEY));
    } catch {
      lines = []; // Storage is blocked: the cart lasts until the page closes.
    }
  }
  return lines;
}

function write(next: CartLine[]) {
  lines = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Storage is blocked or full; keep going with the copy in memory.
  }
  listeners.forEach((notify) => notify());
}

/** Another tab changed the cart (key is null when storage is cleared). */
function onStorage(event: StorageEvent) {
  if (event.key !== STORAGE_KEY && event.key !== null) return;
  lines = null;
  listeners.forEach((notify) => notify());
}

function subscribe(notify: () => void) {
  if (listeners.size === 0) window.addEventListener("storage", onStorage);
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
    if (listeners.size === 0) window.removeEventListener("storage", onStorage);
  };
}

/** Cart lines, or null while the page is loading (the server has no cart). */
export function useCart(): CartLine[] | null {
  return useSyncExternalStore<CartLine[] | null>(subscribe, read, () => null);
}

function update(change: (current: CartLine[]) => CartLine[]) {
  write(change(read()));
}

export const cart = {
  add: (variantId: string) => update((l) => addLine(l, variantId)),
  setQuantity: (variantId: string, quantity: number) =>
    update((l) => setQuantity(l, variantId, quantity)),
  remove: (variantId: string) => update((l) => removeLine(l, variantId)),
  clear: () => write([]),
};
