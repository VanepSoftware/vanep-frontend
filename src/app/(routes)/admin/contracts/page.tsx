"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";

import { useContractActionCount } from "@/components/admin/contract-action-count";
import { ListPager } from "@/components/admin/list-pager";
import { LoadError } from "@/components/admin/load-error";
import { SearchBox } from "@/components/admin/search-box";
import {
  type ContractFilters,
  EMPTY_FILTERS,
  type FilterKey,
  clearFilters,
  dateColumnLabel,
  filtersHref,
  isLandingQuery,
  listEmptyState,
  listFooter,
  listQuery,
  parseFilters,
  removeFilter,
  searchSummary,
} from "@/lib/admin/contracts/filters";
import { contractProblemMessage } from "@/lib/admin/contracts/messages";
import { contractRow } from "@/lib/admin/contracts/row";
import type { Contract } from "@/lib/admin/contracts/types";
import { contractsUrl } from "@/lib/admin/contracts/urls";
import { ApiProblemError } from "@/lib/admin/fetch-json";
import { parseSpringPage } from "@/lib/admin/spring-page";
import { useJsonResource } from "@/lib/admin/use-json-resource";
import { t } from "@/lib/l10n";

import { ContractTable } from "./_components/contract-table";
import { FilterButton, FilterChips } from "./_components/filter-bar";
import { FilterPanel } from "./_components/filter-panel";
import { EmptyCard, ListEmpty } from "./_components/list-empty";

const list = t("admin").contracts.list;

function errorMessage(error: unknown): string {
  return error instanceof ApiProblemError ? contractProblemMessage(error.problem) : list.error.message;
}

export default function ContractsPage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">{list.loading}</p>}>
      <ContractList />
    </Suspense>
  );
}

/** Os filtros vêm da URL, para o voltar do navegador manter o lugar (design D5). */
function useContractListParams() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const query = searchParams.toString();
  const params = useMemo(() => new URLSearchParams(query), [query]);
  const filters = useMemo(() => parseFilters(params), [params]);

  /** Filtros e páginas entram no histórico; a busca, digitada letra a letra, e a abertura substituem. */
  const push = useCallback((next: ContractFilters) => router.push(filtersHref(next), { scroll: false }), [router]);
  const replace = useCallback(
    (next: ContractFilters) => router.replace(filtersHref(next), { scroll: false }),
    [router],
  );

  return { filters, landing: isLandingQuery(params), push, replace };
}

/**
 * Aberta sem parâmetros, a lista espera o contador: com algo em "Precisam de
 * ação", vai para lá; senão, para a lista inteira (design D5, abertura).
 */
function useLanding(landing: boolean, replace: (filters: ContractFilters) => void) {
  const { count, ensureFresh } = useContractActionCount();

  useEffect(() => ensureFresh(), [ensureFresh]);

  useEffect(() => {
    if (!landing || count.status === "loading") return;
    const hasWork = count.status === "ready" && count.count > 0;
    replace(hasWork ? { ...EMPTY_FILTERS, needsAction: true } : EMPTY_FILTERS);
  }, [landing, count, replace]);

  return count.status === "ready" ? count.count : null;
}

function ContractList() {
  const { filters, landing, push, replace } = useContractListParams();
  const needsActionCount = useLanding(landing, replace);
  const [panelOpen, setPanelOpen] = useState(false);

  // O "agora" das datas relativas; o `updatedFrom` só muda à meia-noite, então a URL fica estável.
  const now = new Date();
  const url = landing ? null : contractsUrl(listQuery(filters, now));
  const { state, reload } = useJsonResource<unknown>(url);
  const data = useMemo(() => (state.status === "ready" ? parseSpringPage<Contract>(state.data) : null), [state]);

  // A página pedida deixou de existir (a lista mudou): vai para a última.
  const lastPage = data ? Math.max(data.totalPages - 1, 0) : 0;
  useEffect(() => {
    if (data && filters.page > lastPage) replace({ ...filters, page: lastPage });
  }, [data, filters, lastPage, replace]);

  const search = useCallback((q: string) => replace({ ...filters, q, page: 0 }), [filters, replace]);
  const remove = (key: FilterKey) => push(removeFilter(filters, key));
  const emptyState = listEmptyState(filters);
  const summary = data ? searchSummary(filters, data.totalElements) : null;

  const emptyAction = () => {
    if (emptyState === "search") replace({ ...filters, q: "", page: 0 });
    else if (emptyState === "filters") push(clearFilters(filters));
    else push(EMPTY_FILTERS);
  };

  return (
    <section>
      <header className="mb-6">
        <h1 className="font-display text-2xl font-bold text-foreground">{list.title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{list.description}</p>
      </header>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SearchBox
          initial={filters.q}
          onSearch={search}
          label={list.searchLabel}
          placeholder={list.searchPlaceholder}
          clearLabel={list.clearSearch}
          className="w-96"
        />
        <div className="ml-auto">
          <FilterButton filters={filters} onOpen={() => setPanelOpen(true)} onClear={() => push(clearFilters(filters))} />
        </div>
      </div>

      <FilterChips filters={filters} onOpen={() => setPanelOpen(true)} onRemove={remove} />

      {summary && <p className="mb-4 text-sm text-muted-foreground">{summary}</p>}

      {state.status === "error" ? (
        <>
          <LoadError message={errorMessage(state.error)} onRetry={reload} />
          <EmptyCard title={list.error.title} body={list.error.body} />
        </>
      ) : data && data.content.length === 0 && data.page === 0 ? (
        <ListEmpty state={emptyState} q={filters.q} onAction={emptyAction} />
      ) : (
        <div>
          <ContractTable
            rows={data ? data.content.map((contract) => contractRow(contract, now)) : null}
            dateColumn={dateColumnLabel(filters)}
          />
          {data && (
            <ListPager
              text={listFooter(filters, data.totalElements)}
              page={data.page}
              totalPages={data.totalPages}
              onPage={(page) => push({ ...filters, page })}
              labels={list}
            />
          )}
        </div>
      )}

      <FilterPanel
        open={panelOpen}
        onOpenChange={setPanelOpen}
        applied={filters}
        needsActionCount={needsActionCount}
        onApply={(next) => {
          setPanelOpen(false);
          push(next);
        }}
      />
    </section>
  );
}
