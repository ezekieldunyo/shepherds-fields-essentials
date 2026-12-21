import { useId } from "react";
import { field } from "@/components/ui/styles";

type Shared = {
  label: string;
  hint?: string;
  error?: string;
};

type Props = Shared &
  Omit<React.ComponentProps<"input">, "id"> & {
    /** Something other than a one-line box, given the shared attributes. */
    render?: (props: {
      id: string;
      className: string;
      "aria-invalid"?: true;
      "aria-describedby"?: string;
    }) => React.ReactNode;
  };

/** A labelled form field with an optional hint and error. */
export function Field({
  label,
  hint,
  error,
  render,
  className = "",
  ...input
}: Props) {
  // Unique even when Next.js keeps another page with the same form in memory.
  const id = useId();
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`]
    .filter(Boolean)
    .join(" ");
  const shared = {
    id,
    className: `${field} mt-1 ${error ? "border-2 border-red-700" : ""}`,
    "aria-invalid": error ? (true as const) : undefined,
    "aria-describedby": describedBy || undefined,
  };
  return (
    <div className={className}>
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {render ? render(shared) : <input {...shared} {...input} />}
      {error && (
        <p id={`${id}-error`} className="mt-1 text-sm font-medium text-red-700">
          {error}
        </p>
      )}
      {hint && (
        <p id={`${id}-hint`} className="mt-1 text-sm text-gray-700">
          {hint}
        </p>
      )}
    </div>
  );
}

type TickProps = Omit<React.ComponentProps<"input">, "type"> & {
  label: string;
  hint?: string;
};

export function Tick({ label, hint, ...input }: TickProps) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3">
      <input
        type="checkbox"
        className="size-6 shrink-0 accent-brand"
        {...input}
      />
      <span>
        {label}
        {hint && <span className="block text-sm text-gray-700">{hint}</span>}
      </span>
    </label>
  );
}
