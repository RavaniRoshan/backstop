"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";

export type SearchEntry = {
  slug: string;
  title: string;
  description: string;
  headings: string[];
};

type Result = { entry: SearchEntry; score: number; matchedHeading?: string };

function scoreEntry(entry: SearchEntry, query: string): Result | null {
  const q = query.trim().toLowerCase();
  if (!q) return null;
  const title = entry.title.toLowerCase();
  if (title === q) return { entry, score: 100 };
  if (title.startsWith(q)) return { entry, score: 80 };
  if (title.includes(q)) return { entry, score: 60 };
  const heading = entry.headings.find((h) => h.toLowerCase().includes(q));
  if (heading) return { entry, score: 40, matchedHeading: heading };
  if (entry.description.toLowerCase().includes(q)) return { entry, score: 25 };
  // tolerate one missing character in the query (catches "instal", "concurrncy")
  const fuzzy = q.length > 4 && title.split("").some((_c, i) => title.slice(0, i) + title.slice(i + 1) === q);
  if (fuzzy) return { entry, score: 15 };
  return null;
}

export function DocsSearch({ entries }: { entries: SearchEntry[] }) {
  const router = useRouter();
  const listId = useId();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const results = useMemo(
    () =>
      entries
        .map((entry) => scoreEntry(entry, query))
        .filter((result): result is Result => result !== null)
        .sort((a, b) => b.score - a.score)
        .slice(0, 7),
    [entries, query],
  );

  useEffect(() => setActive(0), [query]);

  const go = useCallback(
    (entry: SearchEntry) => {
      router.push(entry.slug === "index" ? "/docs/" : `/docs/${entry.slug}/`);
      setOpen(false);
      setQuery("");
    },
    [router],
  );

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      setQuery("");
      setOpen(false);
      inputRef.current?.blur();
      return;
    }
    if (!results.length) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((index) => (index + 1) % results.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((index) => (index - 1 + results.length) % results.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      go(results[active].entry);
    }
  };

  return (
    <div className="doc-search">
      <label className="sr-only" htmlFor={`${listId}-input`}>
        Search the documentation
      </label>
      <input
        ref={inputRef}
        id={`${listId}-input`}
        type="search"
        placeholder="Search docs"
        value={query}
        autoComplete="off"
        aria-controls={listId}
        aria-expanded={open && query.length > 0}
        aria-autocomplete="list"
        onChange={(event) => {
          setQuery(event.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => window.setTimeout(() => setOpen(false), 120)}
        onKeyDown={onKeyDown}
      />
      {open && query.trim() ? (
        <ul id={listId} className="doc-search-results" role="listbox">
          {results.length ? (
            results.map((result, index) => (
              <li key={result.entry.slug} role="option" aria-selected={index === active}>
                <button
                  type="button"
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseEnter={() => setActive(index)}
                  onClick={() => go(result.entry)}
                >
                  <strong>{result.entry.title}</strong>
                  <span>{result.matchedHeading ?? result.entry.description}</span>
                </button>
              </li>
            ))
          ) : (
            <li className="doc-search-empty">No page matches “{query}”.</li>
          )}
        </ul>
      ) : null}
    </div>
  );
}
