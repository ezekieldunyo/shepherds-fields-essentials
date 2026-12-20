import Form from "next/form";
import Link from "next/link";
import { brandButton, field, outlineButton } from "@/components/ui/styles";
import { SORT_OPTIONS, type ListingFilters } from "@/lib/validation/listing";

type Props = {
  path: string;
  filters: ListingFilters;
  options: { genders: string[]; sizes: string[] };
};

/** Pesewas → what the customer would type in a cedis box, e.g. "150.50". */
function toCedisInput(pesewas: number | undefined): string {
  if (pesewas === undefined) return "";
  const rest = pesewas % 100;
  const cedis = String(Math.trunc(pesewas / 100));
  return rest ? `${cedis}.${String(rest).padStart(2, "0")}` : cedis;
}

const labelClass = "block text-sm font-medium";

/**
 * Sort and filters as a plain GET form: the choices live in the URL, so they
 * can be shared, and the form works before any JavaScript loads.
 */
export function ListingControls({ path, filters, options }: Props) {
  const { sort, min, max, stock, gender, size } = filters;
  const active = [min, max, stock || undefined, gender, size].filter(
    (value) => value !== undefined,
  ).length;

  return (
    <details className="group rounded-2xl bg-white shadow-sm">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between rounded-2xl px-4 font-semibold text-brand focus-visible:outline-2 focus-visible:outline-brand [&::-webkit-details-marker]:hidden">
        <span>
          Sort and filter
          {active > 0 && ` (${active} on)`}
        </span>
        <span aria-hidden className="text-xl group-open:rotate-45">
          +
        </span>
      </summary>

      <Form
        // Re-mount when the URL changes so every field shows what's applied.
        key={JSON.stringify(filters)}
        action={path}
        scroll={false}
        className="grid gap-4 border-t border-gray-200 p-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <label className={labelClass}>
          Sort by
          <select name="sort" defaultValue={sort} className={`${field} mt-1`}>
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>

        <fieldset>
          <legend className={labelClass}>Price (₵)</legend>
          <div className="mt-1 flex items-center gap-2">
            <input
              name="min"
              inputMode="decimal"
              defaultValue={toCedisInput(min)}
              placeholder="Min"
              aria-label="Lowest price in cedis"
              className={field}
            />
            <span aria-hidden>–</span>
            <input
              name="max"
              inputMode="decimal"
              defaultValue={toCedisInput(max)}
              placeholder="Max"
              aria-label="Highest price in cedis"
              className={field}
            />
          </div>
        </fieldset>

        {options.genders.length > 1 && (
          <label className={labelClass}>
            For
            <select
              name="gender"
              defaultValue={gender ?? ""}
              className={`${field} mt-1`}
            >
              <option value="">Everyone</option>
              {options.genders.map((g) => (
                <option key={g}>{g}</option>
              ))}
            </select>
          </label>
        )}

        {options.sizes.length > 0 && (
          <label className={labelClass}>
            Size
            <select
              name="size"
              defaultValue={size ?? ""}
              className={`${field} mt-1`}
            >
              <option value="">Any size</option>
              {options.sizes.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
        )}

        <label className="flex min-h-11 items-center gap-3 self-end text-sm font-medium">
          <input
            type="checkbox"
            name="stock"
            value="1"
            defaultChecked={stock}
            className="size-5 accent-brand"
          />
          In stock only
        </label>

        <div className="flex gap-3 sm:col-span-full">
          <button type="submit" className={brandButton}>
            Show products
          </button>
          <Link href={path} scroll={false} className={outlineButton}>
            Clear
          </Link>
        </div>
      </Form>
    </details>
  );
}
