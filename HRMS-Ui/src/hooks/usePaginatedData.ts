"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export const DEFAULT_PAGE_SIZE = 50;
export const MIN_PAGE_SIZE = 1;
export const MAX_PAGE_SIZE = 100;

interface PageResponse<T> {
  data?: T[];
  pagination?: {
    pages?: number;
    total?: number;
    limit?: number;
  };
}

type FetchPageResult<T> = T[] | PageResponse<T>;

export function usePaginatedData<T>(
  fetchPage: (page: number, limit: number) => Promise<FetchPageResult<T>>,
) {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [totalPages, setTotalPages] = useState<number | null>(null);
  const requestIdRef = useRef(0);

  const loadPage = useCallback(
    async (nextPage: number, nextPageSize: number) => {
      const requestId = ++requestIdRef.current;
      setLoading(true);
      setError("");

      try {
        const result = await fetchPage(nextPage, nextPageSize);
        if (requestId !== requestIdRef.current) return;

        const response = Array.isArray(result) ? null : result;
        const pageData = Array.isArray(result) ? result : result.data ?? [];
        const reportedTotalPages = response?.pagination?.pages ??
          (typeof response?.pagination?.total === "number"
            ? Math.ceil(response.pagination.total / nextPageSize)
            : undefined);
        const knownTotalPages = reportedTotalPages === undefined
          ? undefined
          : Math.max(1, reportedTotalPages);

        if (pageData.length === 0 && nextPage > 1 && knownTotalPages === undefined) {
          setTotalPages(nextPage - 1);
          setHasMore(false);
          return;
        }

        setData(pageData);
        setPage(nextPage);
        setPageSize(nextPageSize);
        setTotalPages(
          typeof knownTotalPages === "number"
            ? knownTotalPages
            : pageData.length < nextPageSize
              ? nextPage
              : null,
        );
        setHasMore(
          typeof knownTotalPages === "number"
            ? nextPage < knownTotalPages
            : pageData.length === nextPageSize,
        );
      } catch (loadError) {
        if (requestId !== requestIdRef.current) return;
        setError(
          loadError instanceof Error ? loadError.message : "Unable to load records.",
        );
      } finally {
        if (requestId === requestIdRef.current) setLoading(false);
      }
    },
    [fetchPage],
  );

  useEffect(() => {
    void Promise.resolve().then(() => loadPage(1, pageSize));
  }, [loadPage, pageSize]);

  const goToPage = useCallback(
    (nextPage: number) => {
      const maxPage = totalPages ?? (hasMore ? Math.max(page + 1, 5) : page);
      const validPage = Math.max(1, Math.min(Math.floor(nextPage), maxPage));
      if (validPage !== page || error) void loadPage(validPage, pageSize);
    },
    [error, hasMore, loadPage, page, pageSize, totalPages],
  );

  const changePageSize = useCallback(
    (nextPageSize: number) => {
      const validPageSize = Math.max(
        MIN_PAGE_SIZE,
        Math.min(MAX_PAGE_SIZE, Math.floor(nextPageSize)),
      );
      if (validPageSize !== pageSize) setPageSize(validPageSize);
    },
    [pageSize],
  );

  const reload = useCallback(() => loadPage(1, pageSize), [loadPage, pageSize]);

  return {
    data,
    setData,
    loading,
    hasMore,
    error,
    page,
    pageSize,
    totalPages,
    displayTotalPages: totalPages ?? (hasMore ? Math.max(page + 1, 5) : page),
    reload,
    goToPage,
    setPageSize: changePageSize,
  };
}
