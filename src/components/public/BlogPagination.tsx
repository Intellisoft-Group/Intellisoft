import Link from "next/link";
import { compactPageItems } from "@/lib/pagination";

export function BlogPagination({
  current,
  total,
  hrefForPage,
}: {
  current: number;
  total: number;
  hrefForPage: (page: number) => string;
}) {
  if (total <= 1) return null;

  const items = compactPageItems(current, total);

  return (
    <nav className="blog-pagination" aria-label="Blog pagination">
      {current > 1 ? (
        <Link className="blog-pagination-prev" href={hrefForPage(current - 1)}>
          Previous
        </Link>
      ) : null}
      {items.map((item, index) =>
        item === "ellipsis" ? (
          <span key={`ellipsis-${index}`} className="blog-pagination-ellipsis" aria-hidden="true">
            …
          </span>
        ) : (
          <Link
            key={item}
            href={hrefForPage(item)}
            className={item === current ? "is-current" : undefined}
            aria-current={item === current ? "page" : undefined}
          >
            {item}
          </Link>
        )
      )}
      {current < total ? (
        <Link className="blog-pagination-next" href={hrefForPage(current + 1)}>
          Next
        </Link>
      ) : null}
    </nav>
  );
}
