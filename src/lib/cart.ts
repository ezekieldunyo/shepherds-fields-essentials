/**
 * Cart rules, shared by the browser store and the server's validation.
 * A cart line never holds a price: prices always come from the server.
 */
export type CartLine = { variantId: string; quantity: number };

export const MAX_QUANTITY = 99;
export const MAX_LINES = 50;

function isLine(value: unknown): value is CartLine {
  if (typeof value !== "object" || value === null) return false;
  const { variantId, quantity } = value as Record<string, unknown>;
  return (
    typeof variantId === "string" &&
    variantId !== "" &&
    Number.isInteger(quantity) &&
    (quantity as number) >= 1
  );
}

/** Adds to the line if the item is already in the cart. */
export function addLine(
  lines: CartLine[],
  variantId: string,
  quantity = 1,
): CartLine[] {
  const existing = lines.find((l) => l.variantId === variantId);
  if (existing) {
    return setQuantity(lines, variantId, existing.quantity + quantity);
  }
  if (lines.length >= MAX_LINES) return lines;
  return [...lines, { variantId, quantity: Math.min(quantity, MAX_QUANTITY) }];
}

/** Keeps the quantity between 1 and the limit; use `removeLine` to remove. */
export function setQuantity(
  lines: CartLine[],
  variantId: string,
  quantity: number,
): CartLine[] {
  const safe = Math.min(Math.max(Math.trunc(quantity), 1), MAX_QUANTITY);
  return lines.map((l) =>
    l.variantId === variantId ? { variantId, quantity: safe } : l,
  );
}

export function removeLine(lines: CartLine[], variantId: string): CartLine[] {
  return lines.filter((l) => l.variantId !== variantId);
}

/** Reads a saved cart. Anything damaged or unknown is dropped. */
export function parseCart(saved: string | null): CartLine[] {
  if (!saved) return [];
  try {
    const value: unknown = JSON.parse(saved);
    if (!Array.isArray(value)) return [];
    return value
      .filter(isLine)
      .reduce<CartLine[]>(
        (lines, l) => addLine(lines, l.variantId, l.quantity),
        [],
      );
  } catch {
    return [];
  }
}

export function countItems(lines: CartLine[]): number {
  return lines.reduce((sum, l) => sum + l.quantity, 0);
}
