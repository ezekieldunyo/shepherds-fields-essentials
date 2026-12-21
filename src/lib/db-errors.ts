/** True when a value that must be unique (email, SKU, …) is already used. */
export function isUniqueClash(error: unknown): boolean {
  return error instanceof Error && "code" in error && error.code === "P2002";
}
