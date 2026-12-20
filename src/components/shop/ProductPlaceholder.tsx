/**
 * Stands in for a product photo until the product has a `ProductImage` row.
 * Plain inline SVG per category, so it costs no extra request.
 * To add real photos, see README → "Product photos".
 */
const drawings: Record<string, React.ReactNode> = {
  perfumes: (
    <>
      <rect x="26" y="8" width="12" height="8" rx="2" />
      <path d="M28 16v6h8v-6" />
      <rect x="14" y="22" width="36" height="34" rx="6" />
      <path d="M14 40h36" />
    </>
  ),
  "body-splash": (
    <>
      <path d="M26 8h10v8H26zM36 10h6" />
      <path d="M22 26c0-6 4-6 4-10h10c0 4 4 4 4 10v26a4 4 0 0 1-4 4H26a4 4 0 0 1-4-4z" />
      <path d="M22 34h18M48 6v.01M50 11v.01M48 16v.01" />
    </>
  ),
  "shower-gels": (
    <>
      <path d="M32 18v-8M22 10h12" />
      <rect x="25" y="18" width="14" height="6" rx="1" />
      <rect x="17" y="24" width="30" height="32" rx="6" />
      <path d="M32 33s6 6 6 10a6 6 0 0 1-12 0c0-4 6-10 6-10z" />
    </>
  ),
  "ladies-bags": (
    <>
      <path d="M12 26h40l4 26a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4z" />
      <path d="M21 32V20a11 11 0 0 1 22 0v12" />
    </>
  ),
  sneakers: (
    <>
      <path d="M6 24c4 3 10 3 14-4l14 14c4 3 10 3 16 5 5 1 8 4 8 9H6z" />
      <path d="M6 42h52M24 25l-4 4M29 30l-4 4" />
    </>
  ),
};

const fallback = (
  <>
    <rect x="10" y="14" width="44" height="36" rx="4" />
    <circle cx="23" cy="26" r="4" />
    <path d="m12 46 14-12 8 7 8-9 10 10" />
  </>
);

export function CategoryDrawing({
  categorySlug,
  className,
}: {
  categorySlug: string;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={className}
    >
      {drawings[categorySlug] ?? fallback}
    </svg>
  );
}

export function ProductPlaceholder({
  categorySlug,
  caption,
}: {
  categorySlug: string;
  /** Shown under the drawing on the product page. */
  caption?: string;
}) {
  return (
    <div className="flex size-full flex-col items-center justify-center gap-3 bg-brand-light text-brand">
      <CategoryDrawing categorySlug={categorySlug} className="size-2/5" />
      {caption && <p className="text-sm">{caption}</p>}
    </div>
  );
}
