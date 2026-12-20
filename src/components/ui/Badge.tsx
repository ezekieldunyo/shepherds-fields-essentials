const tones = {
  brand: "bg-brand text-white",
  cta: "bg-cta text-gray-900",
  green: "bg-green-100 text-green-800",
  amber: "bg-amber-100 text-amber-900",
  gray: "bg-gray-200 text-gray-700",
} as const;

export function Badge({
  tone,
  children,
}: {
  tone: keyof typeof tones;
  children: React.ReactNode;
}) {
  return (
    <span
      className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${tones[tone]}`}
    >
      {children}
    </span>
  );
}
