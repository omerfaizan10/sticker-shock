"use client";
import { useId, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { ServiceLite } from "@/lib/model";

/**
 * Combobox over the 70 shoppable services. Matches on name, code, code type or
 * category. Either navigates to `${hrefBase}/${slug}` or calls onSelect.
 */
export default function ServicePicker({
  services,
  current,
  hrefBase,
  onSelect,
  labelText = "Service",
}: {
  services: ServiceLite[];
  current?: number;
  hrefBase?: string;
  onSelect?: (s: ServiceLite) => void;
  labelText?: string;
}) {
  const router = useRouter();
  const id = useId();
  const cur = services.find((s) => s.id === current);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return services;
    const words = q.split(/\s+/);
    return services.filter((s) => {
      const hay =
        `${s.label} ${s.codes} ${s.codeType} ${s.category}`.toLowerCase();
      return words.every((w) => hay.includes(w));
    });
  }, [query, services]);

  function choose(s: ServiceLite) {
    setOpen(false);
    setQuery("");
    if (onSelect) onSelect(s);
    else if (hrefBase) router.push(`${hrefBase}/${s.slug}`);
  }

  function onKey(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((a) => Math.min(a + 1, matches.length - 1));
      scrollTo(Math.min(active + 1, matches.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
      scrollTo(Math.max(active - 1, 0));
    } else if (e.key === "Enter") {
      if (open && matches[active]) {
        e.preventDefault();
        choose(matches[active]);
      }
    } else if (e.key === "Escape") {
      setOpen(false);
      setQuery("");
    }
  }

  function scrollTo(i: number) {
    const el = listRef.current?.children[i] as HTMLElement | undefined;
    el?.scrollIntoView({ block: "nearest" });
  }

  return (
    <div className="combo">
      <label htmlFor={`${id}-input`} className="field-label">
        {labelText}
      </label>
      <input
        id={`${id}-input`}
        role="combobox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-activedescendant={
          open && matches[active]
            ? `${id}-opt-${matches[active].id}`
            : undefined
        }
        autoComplete="off"
        spellCheck={false}
        placeholder={
          cur
            ? `${cur.label} (${cur.codes})`
            : "Search by name or code, e.g. 73721"
        }
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
          setActive(0);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        onKeyDown={onKey}
      />
      {open && (
        <ul
          id={`${id}-list`}
          role="listbox"
          ref={listRef}
          className="combo-list"
          aria-label="Services"
        >
          {matches.length === 0 && (
            <li className="combo-empty">
              No service matches &ldquo;{query}&rdquo;
            </li>
          )}
          {matches.map((s, i) => (
            <li
              key={s.id}
              id={`${id}-opt-${s.id}`}
              role="option"
              aria-selected={i === active}
              className={s.id === current ? "is-current" : undefined}
              onMouseDown={(e) => {
                e.preventDefault();
                choose(s);
              }}
              onMouseEnter={() => setActive(i)}
            >
              <span>{s.label}</span>
              <span className="num combo-code">
                {s.codeType} {s.codes}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
