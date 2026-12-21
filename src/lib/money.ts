/**
 * Money helpers. All amounts are integers in pesewas (₵1 = 100 pesewas).
 * Never use floats for money: parsing works on the string, not on parseFloat.
 */

function groupThousands(digits: string): string {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

/** Formats pesewas for display, e.g. 123456 → "₵1,234.56". */
export function formatGHS(pesewas: number): string {
  if (!Number.isSafeInteger(pesewas)) {
    throw new RangeError(`formatGHS expects whole pesewas, got ${pesewas}`);
  }
  const sign = pesewas < 0 ? "-" : "";
  const abs = Math.abs(pesewas);
  const cedis = groupThousands(String(Math.trunc(abs / 100)));
  const rest = String(abs % 100).padStart(2, "0");
  return `${sign}₵${cedis}.${rest}`;
}

// Whole part: plain digits, or digits grouped with commas ("1,250"). Up to 2 decimals.
const CEDIS_PATTERN = /^(\d{1,3}(?:,\d{3})+|\d*)(?:\.(\d{1,2}))?$/;

/**
 * Parses a cedi amount typed by a person (e.g. "150", "1,250.50", "₵45")
 * into pesewas. Throws a RangeError for anything that isn't a valid,
 * non-negative amount with at most 2 decimal places.
 */
export function toPesewas(cedis: string): number {
  const cleaned = cedis
    .trim()
    .replace(/^(GHS|GH₵|₵)/i, "")
    .trim();
  const match = CEDIS_PATTERN.exec(cleaned);
  const whole = match?.[1]?.replace(/,/g, "") ?? "";
  const fraction = match?.[2] ?? "";
  if (!match || (whole === "" && fraction === "")) {
    throw new RangeError(`Not a valid cedi amount: "${cedis}"`);
  }
  const pesewas =
    Number(whole || "0") * 100 + Number(fraction.padEnd(2, "0") || "0");
  if (!Number.isSafeInteger(pesewas)) {
    throw new RangeError(`Cedi amount is too large: "${cedis}"`);
  }
  return pesewas;
}

/** Pesewas as text for a form field, e.g. 15000 → "150", 15050 → "150.50". */
export function toCedisInput(pesewas: number): string {
  return formatGHS(pesewas).replace(/[₵,]/g, "").replace(/\.00$/, "");
}
