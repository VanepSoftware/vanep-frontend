"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";

import { useContractActionCount } from "@/components/admin/contract-action-count";
import { EmptyCard } from "@/components/admin/empty-card";
import { FilterButton, FilterChips } from "@/components/admin/filter-bar";
import { ListPager } from "@/components/admin/list-pager";
import { LoadError } from "@/components/admin/load-error";
import { SearchBox } from "@/components/admin/search-box";
import { UndoToast } from "@/components/admin/undo-toast";
import { restoreRequest } from "@/lib/admin/contracts/actions";
import {
  deletedContractSnapshot,
  dismissDeletedContract,
  subscribeDeletedContract,
} from "@/lib/admin/contracts/deleted-handoff";
import {
  type ContractFilters,
  EMPTY_FILTERS,
  type FilterKey,
  activeFilterCount,
  clearFilters,
  dateColumnLabel,
  filterChips,
  filtersHref,
  listEmptyState,
  listFooter,
  listQuery,
  parseFilters,
  removeFilter,
  searchSummary,
  showNeedsAction,
} from "@/lib/admin/contracts/filters";
import { contractProblemMessage } from "@/lib/admin/contracts/messages";
import { contractRow } from "@/lib/admin/contracts/row";
import type { Contract } from "@/lib/admin/contracts/types";
import { contractPageHref, contractsUrl } from "@/lib/admin/contracts/urls";
import { ApiProblemError, fetchJson } from "@/lib/admin/fetch-json";
import { parseSpringPage } from "@/lib/admin/spring-page";
import { useJsonResource } from "@/lib/admin/use-json-resource";
import { interpolate, t } from "@/lib/l10n";

import { ContractTable } from "./_components/contract-table";
import { FilterPanel } from "./_components/filter-panel";
import { ListEmpty } from "./_components/list-empty";
import { ViewToggle } from "./_components/view-toggle";

const contracts = t("admin").contracts;
const list = contracts.list;
/** A API recusa uma busca maior (`contract.search.too_long`). */
const SEARCH_MAX_LENGTH = 100;
const undo = contracts.actions.undo;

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
  const filters = useMemo(() => parseFilters(new URLSearchParams(query)), [query]);

  const push = useCallback((next: ContractFilters) => router.push(filtersHref(next), { scroll: false }), [router]);
  const replace = useCallback(
    (next: ContractFilters) => router.replace(filtersHref(next), { scroll: false }),
    [router],
  );

  return { filters, push, replace };
}

function useNeedsActionCount(): number | null {
  const { count, ensureFresh } = useContractActionCount();

  useEffect(() => ensureFresh(), [ensureFresh]);

  return count.status === "ready" ? count.count : null;
}

function ContractList() {
  const { filters, push, replace } = useContractListParams();
  const needsActionCount = useNeedsActionCount();
  const [panelOpen, setPanelOpen] = useState(false);

  // O "agora" das datas relativas; o `updatedFrom` só muda à meia-noite, então a URL fica estável.
  const now = new Date();
  const url = contractsUrl(listQuery(filters, now));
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
    else if (emptyState === "filters") push({ ...EMPTY_FILTERS, q: filters.q });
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
          maxLength={SEARCH_MAX_LENGTH}
          className="w-96"
        />
        <ViewToggle
          needsAction={filters.needsAction}
          count={needsActionCount}
          onChange={(needsAction) => push(showNeedsAction(filters, needsAction))}
        />
        <div className="ml-auto">
          <FilterButton
            count={activeFilterCount(filters)}
            labels={list}
            onOpen={() => setPanelOpen(true)}
            onClear={() => push(clearFilters(filters))}
          />
        </div>
      </div>

      <FilterChips chips={filterChips(filters)} labels={list} onOpen={() => setPanelOpen(true)} onRemove={remove} />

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

      <DeletedToast />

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

/**
 * O aviso "Contrato … excluído." com "Desfazer", depois de excluir na página do
 * contrato (design D14). A lista lê o aviso uma vez e apaga; ele some 10 s
 * depois dessa leitura, mesmo que a pessoa saia da lista e volte.
 */
function DeletedToast() {
  const router = useRouter();
  const { refresh: refreshCount } = useContractActionCount();
  const deleted = useSyncExternalStore(
    subscribeDeletedContract,
    () => deletedContractSnapshot(sessionStorage),
    () => null,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const dismiss = useCallback(() => {
    dismissDeletedContract();
    setError(null);
  }, []);

  if (!deleted) return null;

  const restore = async () => {
    const { url, init } = restoreRequest(deleted.token);
    setBusy(true);
    setError(null);
    try {
      await fetchJson(url, init);
      dismissDeletedContract();
      refreshCount();
      router.push(contractPageHref(deleted.token));
    } catch (caught) {
      setError(caught instanceof ApiProblemError ? contractProblemMessage(caught.problem) : contracts.errors.generic);
    } finally {
      setBusy(false);
    }
  };

  return (
    <UndoToast
      message={interpolate(undo.deleted, { client: deleted.clientName, driver: deleted.driverName })}
      undoLabel={undo.undo}
      dismissLabel={undo.dismiss}
      onUndo={() => void restore()}
      onDismiss={dismiss}
      busy={busy}
      error={error}
      dismissAt={deleted.dismissAt}
    />
  );
}
