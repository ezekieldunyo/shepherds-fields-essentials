type Props = {
  title: string;
  message: string;
  /** Use "h1" when the message is the whole page. */
  heading?: "h1" | "h2";
  /** A line drawing shown above the title. */
  icon?: React.ReactNode;
  children?: React.ReactNode;
};

export function EmptyState({
  title,
  message,
  heading: Heading = "h2",
  icon,
  children,
}: Props) {
  return (
    <section className="rounded-2xl bg-white px-6 py-10 text-center shadow-sm">
      {icon && (
        <div
          aria-hidden
          className="mx-auto mb-4 flex size-20 items-center justify-center rounded-full bg-blush text-brand *:size-9"
        >
          {icon}
        </div>
      )}
      <Heading className="text-lg font-bold text-brand">{title}</Heading>
      <p className="mx-auto mt-1 max-w-md text-gray-700">{message}</p>
      {children && (
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          {children}
        </div>
      )}
    </section>
  );
}
