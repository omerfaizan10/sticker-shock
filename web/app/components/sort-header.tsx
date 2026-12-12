"use client";

export type SortState<K> = { key: K; dir: 1 | -1 };

/** A column heading that sorts its table; announces the order through aria-sort. */
export default function SortHeader<K>({
  k,
  sort,
  onSort,
  right,
  children,
}: {
  k: K;
  sort: SortState<K>;
  onSort: (s: SortState<K>) => void;
  right?: boolean;
  children: React.ReactNode;
}) {
  const on = sort.key === k;
  return (
    <th
      className={right ? "r" : undefined}
      aria-sort={on ? (sort.dir === 1 ? "ascending" : "descending") : "none"}
    >
      <button
        type="button"
        className="sort-btn"
        onClick={() =>
          onSort({ key: k, dir: on ? (sort.dir === 1 ? -1 : 1) : 1 })
        }
      >
        {children}
        <span className="sort-arrow" aria-hidden="true">
          {on ? (sort.dir === 1 ? "↑" : "↓") : ""}
        </span>
      </button>
    </th>
  );
}
