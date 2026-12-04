import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { buildQuery, cn } from "@/lib/utils";

export function Pagination({
  page,
  totalPages,
  total,
  base,
}: {
  page: number;
  totalPages: number;
  total: number;
  base: Record<string, string | number | undefined | null>;
}) {
  if (totalPages <= 1) {
    return (
      <p className="text-xs text-ink/50">
        {total} {total === 1 ? "result" : "results"}
      </p>
    );
  }

  const pages: number[] = [];
  const start = Math.max(1, Math.min(page - 2, totalPages - 4));
  const end = Math.min(totalPages, Math.max(page + 2, 5));
  for (let index = start; index <= end; index += 1) pages.push(index);

  return (
    <nav className="flex flex-wrap items-center justify-between gap-3" aria-label="Pagination">
      <p className="text-xs text-ink/50">
        Page {page} of {totalPages} · {total} results
      </p>
      <div className="flex items-center gap-1">
        <Link
          href={buildQuery(base, { page: Math.max(1, page - 1) })}
          aria-disabled={page <= 1}
          className={cn(
            "inline-flex h-8 items-center gap-1 rounded-sm border border-line bg-white px-2.5 text-xs text-navy-800",
            page <= 1 && "pointer-events-none opacity-40",
          )}
        >
          <ChevronLeft className="h-3.5 w-3.5" /> Prev
        </Link>
        {pages.map((item) => (
          <Link
            key={item}
            href={buildQuery(base, { page: item })}
            className={cn(
              "inline-flex h-8 w-8 items-center justify-center rounded-sm border text-xs",
              item === page
                ? "border-navy-900 bg-navy-900 text-white"
                : "border-line bg-white text-navy-800 hover:bg-parchment",
            )}
          >
            {item}
          </Link>
        ))}
        <Link
          href={buildQuery(base, { page: Math.min(totalPages, page + 1) })}
          aria-disabled={page >= totalPages}
          className={cn(
            "inline-flex h-8 items-center gap-1 rounded-sm border border-line bg-white px-2.5 text-xs text-navy-800",
            page >= totalPages && "pointer-events-none opacity-40",
          )}
        >
          Next <ChevronRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </nav>
  );
}
