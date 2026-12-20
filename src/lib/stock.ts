export type StockStatus = "in" | "low" | "out";

/** Used if the `stock.lowThreshold` setting is missing or not a number. */
export const DEFAULT_LOW_STOCK_THRESHOLD = 3;

/** A variant at or below the threshold (but above zero) is "low" (C-05). */
export function stockStatus(stock: number, lowThreshold: number): StockStatus {
  if (stock <= 0) return "out";
  return stock <= lowThreshold ? "low" : "in";
}
