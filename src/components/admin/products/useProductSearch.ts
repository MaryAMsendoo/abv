"use client";

import { useEffect, useState } from "react";
import { listRealProducts, type ProductListParams, type RealAdminProduct } from "@/services/catalogApi";

/**
 * Products matching what's typed, searched on the server a moment after
 * typing stops (the newest ones while the box is empty). For pickers, so
 * they never load the whole catalogue.
 */
export function useProductSearch(term: string, state?: ProductListParams["state"], limit = 20) {
  const [results, setResults] = useState<RealAdminProduct[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const timer = window.setTimeout(() => {
      listRealProducts({ search: term, ...(state ? { state } : {}), limit })
        .then((page) => {
          if (active) setResults(page.products);
        })
        .catch(() => {
          if (active) setResults([]);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 300);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [term, state, limit]);

  return { results, loading };
}
