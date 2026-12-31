"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";

import { EmptyCard } from "@/components/admin/empty-card";
import { FilterButton, FilterChips } from "@/components/admin/filter-bar";
import { ListPager } from "@/components/admin/list-pager";
import { LoadError } from "@/components/admin/load-error";
import { SearchBox } from "@/components/admin/search-box";
import { problemMessage } from "@/lib/admin/api-problem";
import {
  type ClientFilters,
  EMPTY_FILTERS,
  SEARCH_MAX_LENGTH,
  activeFilterCount,
  filterChips,
  filtersHref,
  listEmptyState,
  listFooter,
  parseFilters,
  removeFilter,
  searchBody,
} from "@/lib/admin/clients/filters";
import { clientRow } from "@/lib/admin/clients/row";
import { readSearchText, subscribeSearchText, writeSearchText } from "@/lib/admin/clients/search-text";
import type { ClientListItem } from "@/lib/admin/clients/types";
import { CLIENTS_SEARCH_URL } from "@/lib/admin/clients/urls";
import { ApiProblemError } from "@/lib/admin/fetch-json";
import { parseSpringPage } from "@/lib/admin/spring-page";
import { useJsonResource } from "@/lib/admin/use-json-resource";
import { t } from "@/lib/l10n";

import { ClientTable } from "./_components/client-table";
import { FilterPanel } from "./_components/filter-panel";
import { ListEmpty } from "./_components/list-empty";

const list = t("admin").clients.list;

function errorMessage(error: unknown): string {
  return error instanceof ApiProblemError
    ? problemMessage(error.problem, undefined, list.error.message)
    : list.error.message;
}

export default function ClientsPage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">{list.loading}</p>}>
      <ClientList />
    </Suspense>
  );
}

function useClientFilters() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const query = searchParams.toString();
  const filters = useMemo(() => parseFilters(new URLSearchParams(query)), [query]);

  const push = useCallback((next: ClientFilters) => router.push(filtersHref(next), { scroll: false }), [router]);
  const replace = useCallback((next: ClientFilters) => router.replace(filtersHref(next), { scroll: false }), [router]);

  return { filters, push, replace };
}

function ClientList() {
  const { filters, push, replace } = useClientFilters();
  const q = useSyncExternalStore(
    subscribeSearchText,
    () => readSearchText(sessionStorage),
    () => "",
  );
  const [panelOpen, setPanelOpen] = useState(false);

  const { state, reload } = useJsonResource<unknown>(CLIENTS_SEARCH_URL, searchBody(filters, q, new Date()));
  const data = useMemo(() => (state.status === "ready" ? parseSpringPage<ClientListItem>(state.data) : null), [state]);

  const lastPage = data ? Math.max(data.totalPages - 1, 0) : 0;
  useEffect(() => {
    if (data && filters.page > lastPage) replace({ ...filters, page: lastPage });
  }, [data, filters, lastPage, replace]);

  const search = useCallback(
    (text: string) => {
      writeSearchText(sessionStorage, text);
      if (filters.page > 0) replace({ ...filters, page: 0 });
    },
    [filters, replace],
  );
  const openPanel = () => setPanelOpen(true);
  const emptyState = listEmptyState(filters, q);

  return (
    <section>
      <header className="mb-6">
        <h1 className="font-display text-2xl font-bold text-foreground">{list.title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{list.description}</p>
      </header>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <SearchBox
          initial={q}
          onSearch={search}
          label={list.searchLabel}
          placeholder={list.searchPlaceholder}
          clearLabel={list.clearSearch}
          maxLength={SEARCH_MAX_LENGTH}
          className="w-110"
        />
        <FilterButton
          count={activeFilterCount(filters)}
          labels={list}
          onOpen={openPanel}
          onClear={() => push(EMPTY_FILTERS)}
        />
      </div>

      <FilterChips
        chips={filterChips(filters)}
        labels={list}
        onOpen={openPanel}
        onRemove={(key) => push(removeFilter(filters, key))}
      />

      {state.status === "error" ? (
        <>
          <LoadError message={errorMessage(state.error)} onRetry={reload} />
          <EmptyCard title={list.error.title} body={list.error.body} />
        </>
      ) : data && data.totalElements === 0 ? (
        <ListEmpty
          state={emptyState}
          q={q}
          onAction={() => (emptyState === "search" ? search("") : push(EMPTY_FILTERS))}
        />
      ) : (
        <>
          <ClientTable rows={data && data.content.map(clientRow)} />
          {data && (
            <ListPager
              text={listFooter(data.totalElements, q)}
              page={data.page}
              totalPages={data.totalPages}
              onPage={(page) => push({ ...filters, page })}
              labels={list}
            />
          )}
        </>
      )}

      <FilterPanel
        open={panelOpen}
        onOpenChange={setPanelOpen}
        applied={filters}
        onApply={(next) => {
          setPanelOpen(false);
          push(next);
        }}
      />
    </section>
  );
}
