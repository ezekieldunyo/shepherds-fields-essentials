import Link from "next/link";
import { outlineButton } from "@/components/ui/styles";

/** "Newer" and "Older" links under a list. */
export function Pager({
  path,
  params,
  page,
  hasMore,
}: {
  path: string;
  params: Record<string, string>;
  page: number;
  hasMore: boolean;
}) {
  if (page === 1 && !hasMore) return null;
  const href = (to: number) =>
    `${path}?${new URLSearchParams({ ...params, page: String(to) })}`;
  return (
    <nav aria-label="More pages" className="flex justify-between gap-3">
      {page > 1 ? (
        <Link href={href(page - 1)} className={outlineButton}>
          Newer
        </Link>
      ) : (
        <span />
      )}
      {hasMore && (
        <Link href={href(page + 1)} className={outlineButton}>
          Older
        </Link>
      )}
    </nav>
  );
}
