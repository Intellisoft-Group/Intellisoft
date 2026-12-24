export type PageItem = number | "ellipsis";

/** Compact pager items: first/last pages, a neighborhood around current, and ellipsis for skipped ranges. */
export function compactPageItems(current: number, total: number): PageItem[] {
  const safeTotal = Math.max(1, Math.floor(total) || 1);
  const safeCurrent = Math.min(safeTotal, Math.max(1, Math.floor(current) || 1));

  if (safeTotal <= 7) {
    return Array.from({ length: safeTotal }, (_, i) => i + 1);
  }

  const pages = new Set<number>([1, safeTotal, safeCurrent]);
  if (safeCurrent > 1) pages.add(safeCurrent - 1);
  if (safeCurrent < safeTotal) pages.add(safeCurrent + 1);

  if (safeCurrent <= 3) {
    pages.add(2);
    pages.add(3);
    if (safeCurrent === 2) pages.add(4);
  }

  if (safeCurrent >= safeTotal - 2) {
    pages.add(safeTotal - 1);
    pages.add(safeTotal - 2);
    if (safeCurrent === safeTotal - 1) pages.add(safeTotal - 3);
  }

  const sorted = [...pages]
    .filter((n) => n >= 1 && n <= safeTotal)
    .sort((a, b) => a - b);

  const items: PageItem[] = [];
  for (let i = 0; i < sorted.length; i++) {
    const n = sorted[i];
    if (i > 0) {
      const prev = sorted[i - 1];
      const gap = n - prev;
      if (gap === 2) items.push(prev + 1);
      else if (gap > 2) items.push("ellipsis");
    }
    items.push(n);
  }
  return items;
}
