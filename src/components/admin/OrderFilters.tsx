"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { field } from "@/components/ui/styles";

type Options = Record<string, string>;

/** Two lists that change the orders as soon as one is picked. */
export function OrderFilters({
  status,
  date,
  statuses,
  dates,
}: {
  status: string;
  date: string;
  statuses: Options;
  dates: Options;
}) {
  const router = useRouter();
  const [isBusy, startTransition] = useTransition();

  const list = (
    name: "status" | "date",
    label: string,
    value: string,
    options: Options,
  ) => (
    <label className="min-w-0 text-sm font-medium">
      {label}
      <select
        value={value}
        onChange={(e) => {
          const next = { status, date, [name]: e.target.value };
          startTransition(() =>
            router.push(`/admin/orders?${new URLSearchParams(next)}`),
          );
        }}
        className={`${field} mt-1 font-normal`}
      >
        {Object.entries(options).map(([key, text]) => (
          <option key={key} value={key}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <div
      aria-busy={isBusy}
      className={`grid grid-cols-2 gap-3 ${isBusy ? "opacity-50" : ""}`}
    >
      {list("status", "Show", status, statuses)}
      {list("date", "When", date, dates)}
    </div>
  );
}
