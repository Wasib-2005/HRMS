"use client";

import { useLanguage } from "@/context/LanguageContext";
import { MAX_PAGE_SIZE, MIN_PAGE_SIZE } from "@/hooks/usePaginatedData";

interface PaginationControlsProps {
  page: number;
  pageSize: number;
  totalPages: number;
  isLoading?: boolean;
  hasError?: boolean;
  onRetry?: () => void;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
}

export default function PaginationControls({
  page,
  pageSize,
  totalPages,
  isLoading = false,
  hasError = false,
  onRetry,
  onPageChange,
  onPageSizeChange,
}: PaginationControlsProps) {
  const { t } = useLanguage();
  const commitPageSize = (input: HTMLInputElement) => {
    const parsed = Number(input.value);
    if (!Number.isFinite(parsed)) return;
    const nextPageSize = Math.max(MIN_PAGE_SIZE, Math.min(MAX_PAGE_SIZE, Math.floor(parsed)));
    input.value = String(nextPageSize);
    onPageSizeChange(nextPageSize);
  };

  const commitPage = (input: HTMLInputElement) => {
    const parsed = Number(input.value);
    if (!Number.isFinite(parsed)) return;
    const nextPage = Math.max(1, Math.min(totalPages, Math.floor(parsed)));
    input.value = String(nextPage);
    onPageChange(nextPage);
  };

  const firstVisiblePage = Math.max(1, Math.min(page - 2, totalPages - 4));
  const pageNumbers = Array.from(
    { length: Math.min(totalPages, 5) },
    (_, index) => firstVisiblePage + index,
  );

  return (
    <nav
      aria-label={t("Pagination")}
      className="flex flex-col gap-3 border-t border-slate-100 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
    >
      <label className="flex items-center gap-2 text-xs text-slate-600">
        <span>{t("Rows per page")}</span>
        <input
          aria-label={t("Rows per page")}
          type="number"
          min={MIN_PAGE_SIZE}
          max={MAX_PAGE_SIZE}
          step={1}
          key={pageSize}
          defaultValue={pageSize}
          disabled={isLoading}
          onBlur={(event) => commitPageSize(event.currentTarget)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.currentTarget.blur();
            }
          }}
          className="w-16 appearance-none rounded-lg border border-slate-200 px-2 py-1.5 text-center text-xs text-slate-800 disabled:bg-slate-50"
        />
      </label>

      <div className="flex flex-wrap items-center justify-center gap-1">
        <button
          type="button"
          aria-label={t("Previous page")}
          disabled={isLoading || page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          &lt;
        </button>
        {pageNumbers.map((pageNumber) =>
          totalPages > 5 && pageNumber === page ? (
            <input
              aria-label={t("Current page")}
              type="number"
              min={1}
              max={totalPages}
              step={1}
              key={page}
              defaultValue={page}
              disabled={isLoading}
              onBlur={(event) => commitPage(event.currentTarget)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.currentTarget.blur();
                }
              }}
              className="w-12 appearance-none rounded-lg border border-sky-300 bg-sky-50 px-1.5 py-1.5 text-center text-xs font-semibold text-sky-800 disabled:opacity-50"
            />
          ) : (
            <button
              key={pageNumber}
              type="button"
              aria-current={pageNumber === page ? "page" : undefined}
              disabled={isLoading}
              onClick={() => onPageChange(pageNumber)}
              className={`min-w-8 rounded-lg border px-2.5 py-1.5 text-xs disabled:opacity-50 ${
                pageNumber === page
                  ? "border-sky-600 bg-sky-600 font-semibold text-white"
                  : "border-slate-200 text-slate-700 hover:bg-slate-50"
              }`}
            >
              {pageNumber}
            </button>
          ),
        )}
        <button
          type="button"
          aria-label={t("Next page")}
          disabled={isLoading || page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          &gt;
        </button>
      </div>
      {hasError && onRetry && (
        <button
          type="button"
          disabled={isLoading}
          onClick={onRetry}
          className="text-xs font-semibold text-sky-700 hover:underline disabled:opacity-50"
        >
          {t("Retry")}
        </button>
      )}
    </nav>
  );
}
