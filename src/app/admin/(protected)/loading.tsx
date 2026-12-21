export default function Loading() {
  return (
    <div role="status" aria-label="Loading" className="space-y-4">
      <div className="h-8 w-40 rounded bg-brand-light" />
      <div className="h-40 rounded-2xl bg-white shadow-sm motion-safe:animate-pulse" />
      <div className="h-40 rounded-2xl bg-white shadow-sm motion-safe:animate-pulse" />
    </div>
  );
}
