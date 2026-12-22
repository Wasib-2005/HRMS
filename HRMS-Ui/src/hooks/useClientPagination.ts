"use client";

import { useCallback, useMemo, useState } from "react";
import {
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
  MIN_PAGE_SIZE,
} from "@/hooks/usePaginatedData";

export function useClientPagination<T>(items: readonly T[]) {
  const [requestedPage, setRequestedPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const page = Math.min(requestedPage, totalPages);

  const goToPage = useCallback(
    (nextPage: number) => {
      setRequestedPage(Math.max(1, Math.min(totalPages, Math.floor(nextPage))));
    },
    [totalPages],
  );

  const changePageSize = useCallback((nextPageSize: number) => {
    setPageSize(
      Math.max(MIN_PAGE_SIZE, Math.min(MAX_PAGE_SIZE, Math.floor(nextPageSize))),
    );
    setRequestedPage(1);
  }, []);

  const resetPage = useCallback(() => setRequestedPage(1), []);
  const data = useMemo(
    () => items.slice((page - 1) * pageSize, page * pageSize),
    [items, page, pageSize],
  );

  return {
    data,
    page,
    pageSize,
    totalPages,
    goToPage,
    setPageSize: changePageSize,
    resetPage,
  };
}
