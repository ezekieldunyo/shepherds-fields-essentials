/**
 * Ghana phone numbers. Stored in E.164: "+233" followed by the 9-digit
 * national number (no leading 0), e.g. "+233240146205".
 *
 * Accepts the ways people actually type them: "024 014 6205", "0240146205",
 * "233240146205", "+233 24 014 6205", "00233…", and "+233 024…".
 */

// National number: 9 digits. Mobile numbers start with 2 or 5, landlines with 3.
const NATIONAL_NUMBER = /^[235]\d{8}$/;

/** Returns the number in E.164 (+233XXXXXXXXX), or null if it isn't a valid Ghana number. */
export function normalizeGhanaPhone(input: string): string | null {
  // Drop spaces, dashes, dots and brackets; keep digits and a leading "+".
  let digits = input.trim().replace(/[\s\-.()]/g, "");

  if (digits.startsWith("+233")) digits = digits.slice(4);
  else if (digits.startsWith("00233")) digits = digits.slice(5);
  else if (digits.startsWith("233") && digits.length >= 12)
    digits = digits.slice(3);
  else if (digits.startsWith("0")) digits = digits.slice(1);
  else return null;

  // "+233 024…": drop the trunk 0 people keep after the country code.
  if (digits.length === 10 && digits.startsWith("0")) digits = digits.slice(1);

  return NATIONAL_NUMBER.test(digits) ? `+233${digits}` : null;
}

export function isGhanaPhone(input: string): boolean {
  return normalizeGhanaPhone(input) !== null;
}

/**
 * "+233240146205" → "024 014 6205", the way people write it locally. Uses
 * non-breaking spaces so the number stays on one line.
 */
export function formatGhanaPhone(e164: string): string {
  return e164.replace(/^\+233(\d{2})(\d{3})(\d{4})$/, "0$1\u00a0$2\u00a0$3");
}
