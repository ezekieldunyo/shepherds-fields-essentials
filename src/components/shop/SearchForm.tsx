import Form from "next/form";
import { brandButton, field } from "@/components/ui/styles";

export function SearchForm({ query }: { query?: string }) {
  return (
    <Form action="/search" role="search" className="flex gap-2">
      <label htmlFor="q" className="sr-only">
        Search by product or brand
      </label>
      <input
        // Re-mount when the URL changes so Back/Forward updates the box.
        key={query}
        id="q"
        name="q"
        type="search"
        defaultValue={query}
        maxLength={80}
        placeholder="Product or brand"
        enterKeyHint="search"
        className={field}
      />
      <button type="submit" className={brandButton}>
        Search
      </button>
    </Form>
  );
}
