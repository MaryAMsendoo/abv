"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "@/components/shared/Icon";
import { formatNaira } from "@/lib/currency";
import { fetchStoreProducts, type PublicProductSummary } from "@/services/storefrontApi";

/**
 * The header search box with suggestions while typing: products whose name,
 * brand or category contains the words, or is a close spelling ("jewlery").
 * Picking one opens the product; Enter shows every result on the shop page.
 */
export function SearchSuggest({ id, className, inputClassName }: { id: string; className?: string; inputClassName?: string }) {
  const router = useRouter();
  const listId = useId();
  const [text, setText] = useState("");
  const [items, setItems] = useState<PublicProductSummary[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [loading, setLoading] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const words = text.trim();
    if (words.length < 2) {
      setItems([]);
      return;
    }
    let current = true;
    const timer = window.setTimeout(() => {
      setLoading(true);
      fetchStoreProducts({ search: words, limit: 6 })
        .then((result) => {
          if (!current) return;
          setItems(result.products);
          setActive(-1);
        })
        .catch(() => current && setItems([]))
        .finally(() => current && setLoading(false));
    }, 200);
    return () => {
      current = false;
      window.clearTimeout(timer);
    };
  }, [text]);

  // Close when tapping elsewhere.
  useEffect(() => {
    function outside(event: PointerEvent) {
      if (box.current && !box.current.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, []);

  function goToResults() {
    const words = text.trim();
    setOpen(false);
    router.push(words ? `/shop?q=${encodeURIComponent(words)}` : "/shop");
  }

  function openProduct(item: PublicProductSummary) {
    setOpen(false);
    setText("");
    router.push(`/products/${item.slug}`);
  }

  const showList = open && text.trim().length >= 2;

  return (
    <div className={`relative ${className ?? ""}`} ref={box}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (active >= 0 && items[active]) openProduct(items[active]!);
          else goToResults();
        }}
        role="search"
      >
        <label className="sr-only" htmlFor={id}>
          Search products
        </label>
        <input
          aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
          aria-autocomplete="list"
          aria-controls={listId}
          aria-expanded={showList}
          autoComplete="off"
          className={inputClassName}
          id={id}
          name="q"
          onChange={(event) => {
            setText(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              event.preventDefault();
              setOpen(true);
              setActive((index) => Math.min(index + 1, items.length - 1));
            } else if (event.key === "ArrowUp") {
              event.preventDefault();
              setActive((index) => Math.max(index - 1, -1));
            } else if (event.key === "Escape") {
              setOpen(false);
            }
          }}
          placeholder="What are you looking for?"
          role="combobox"
          type="search"
          value={text}
        />
        <button
          aria-label="Search"
          className="absolute inset-y-0 right-0 inline-flex w-11 items-center justify-center text-foreground hover:text-brand-copper"
          type="submit"
        >
          <Icon name="search" />
        </button>
      </form>

      {showList && (
        <div className="absolute inset-x-0 top-full z-50 mt-1 overflow-hidden rounded-md border border-border bg-white shadow-[var(--shadow-popover)]">
          <ul aria-label="Suggestions" id={listId} role="listbox">
            {items.map((item, index) => (
              <li
                aria-selected={index === active}
                className={`flex cursor-pointer items-center gap-3 px-3 py-2 ${index === active ? "bg-surface" : "hover:bg-surface"}`}
                id={`${listId}-${index}`}
                key={item.id}
                onClick={() => openProduct(item)}
                onPointerEnter={() => setActive(index)}
                role="option"
              >
                {item.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img alt="" className="size-10 shrink-0 rounded object-cover" src={item.imageUrl} />
                ) : (
                  <span aria-hidden className="size-10 shrink-0 rounded bg-surface" />
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-foreground">{item.name}</span>
                  <span className="block truncate text-xs text-muted">{item.category.name}</span>
                </span>
                <span className="shrink-0 text-sm font-semibold tabular-nums">{formatNaira(Number(item.priceKobo) / 100)}</span>
              </li>
            ))}
          </ul>
          {items.length === 0 ? (
            <p className="px-3 py-3 text-sm text-muted">{loading ? "Searching…" : "No matches yet. Keep typing, or press Enter to search."}</p>
          ) : (
            <button
              className="block w-full border-t border-border px-3 py-2.5 text-left text-sm font-semibold text-brand-copper hover:bg-surface"
              onClick={goToResults}
              type="button"
            >
              See all results for “{text.trim()}”
            </button>
          )}
        </div>
      )}
    </div>
  );
}
