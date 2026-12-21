import { orderTimeline, type TimelineOrder } from "@/lib/orders";

const dots = {
  done: "bg-brand text-white",
  current: "bg-cta text-gray-900 ring-4 ring-orange-100",
  next: "border-2 border-gray-400 bg-white",
} as const;

const spoken = { done: "Done: ", current: "Now: ", next: "Still to come: " };

/** How far an order has got, from placed to picked up or delivered. */
export function OrderTimeline({
  order,
  placedOn,
}: {
  order: TimelineOrder;
  placedOn: string;
}) {
  const steps = orderTimeline(order);
  return (
    <ol className="mt-4">
      {steps.map(({ label, state }, i) => (
        <li
          key={label}
          aria-current={state === "current" ? "step" : undefined}
          className="relative flex gap-3 pb-5 last:pb-0"
        >
          {i < steps.length - 1 && (
            <span
              aria-hidden
              className={`absolute top-6 bottom-0 left-3 w-0.5 -translate-x-1/2 ${state === "done" ? "bg-brand" : "bg-gray-300"}`}
            />
          )}
          <span
            aria-hidden
            className={`relative flex size-6 shrink-0 items-center justify-center rounded-full text-sm font-bold ${dots[state]}`}
          >
            {state === "done" && "✓"}
            {state === "current" && "•"}
          </span>
          <span className={state === "next" ? "text-gray-700" : ""}>
            <span className="sr-only">{spoken[state]}</span>
            <span className={state === "current" ? "font-bold" : "font-medium"}>
              {label}
            </span>
            {i === 0 && (
              <span className="block text-sm text-gray-700">{placedOn}</span>
            )}
          </span>
        </li>
      ))}
    </ol>
  );
}
