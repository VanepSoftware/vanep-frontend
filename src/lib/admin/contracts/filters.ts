import { todayInSaoPaulo } from "@/lib/admin/driver-compliance/format";
import { parsePageIndex } from "@/lib/admin/driver-compliance/queue";
import { interpolate, plural, t } from "@/lib/l10n";

import { SITUATIONS, isContractSituation, situationLabel } from "./situation";
import type { ContractSituation } from "./types";

const messages = t("admin").contracts;
const filterTexts = messages.filters;
const list = messages.list;

/** Itens por página da lista (design D5). */
export const PAGE_SIZE = 20;

export const UPDATED_RANGES = ["any", "today", "7d", "30d"] as const;

export type UpdatedRange = (typeof UPDATED_RANGES)[number];

export type DriverFilter = { token: string; name: string };

/** O que a lista aplica, o mesmo que fica na URL (design D5). */
export type ContractFilters = {
  /** A busca, sem espaços nas pontas. */
  q: string;
  /** O atalho "Precisam de ação". */
  needsAction: boolean;
  /** Na ordem do painel, sem repetir. */
  situations: ContractSituation[];
  driver: DriverFilter | null;
  updated: UpdatedRange;
  /** A partir de 0. */
  page: number;
};

export const EMPTY_FILTERS: ContractFilters = {
  q: "",
  needsAction: false,
  situations: [],
  driver: null,
  updated: "any",
  page: 0,
};

/** A lista inteira, de propósito: a abertura não cai em "Precisam de ação". */
export const SHOW_ALL_PARAM = "all";

const DAYS_BACK: Record<Exclude<UpdatedRange, "any">, number> = { today: 0, "7d": 6, "30d": 29 };

function isUpdatedRange(value: string | null): value is UpdatedRange {
  return UPDATED_RANGES.some((range) => range === value);
}

/** Os status na ordem do painel, sem repetir. */
export function sortSituations(situations: Iterable<ContractSituation>): ContractSituation[] {
  const chosen = new Set(situations);
  return SITUATIONS.filter((situation) => chosen.has(situation));
}

/** Lê os filtros da URL; um valor inválido é ignorado. */
export function parseFilters(params: URLSearchParams): ContractFilters {
  const driverToken = params.get("driver")?.trim();
  const updated = params.get("updated");
  return {
    q: params.get("q")?.trim() ?? "",
    needsAction: params.get("needsAction") === "1",
    situations: sortSituations(params.getAll("situation").filter(isContractSituation)),
    driver: driverToken ? { token: driverToken, name: params.get("driverName")?.trim() ?? "" } : null,
    updated: isUpdatedRange(updated) ? updated : "any",
    page: parsePageIndex(params.get("page")),
  };
}

/** Aberta sem nenhum parâmetro: a lista decide pelo contador (design D5, abertura). */
export function isLandingQuery(params: URLSearchParams): boolean {
  return params.size === 0;
}

/**
 * A URL dos filtros, sem o que está no padrão. Sem nada, vira `?all=1`, para a
 * tela não cair de novo no atalho.
 */
export function filtersSearchParams(filters: ContractFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.needsAction) params.set("needsAction", "1");
  for (const situation of sortSituations(filters.situations)) params.append("situation", situation);
  if (filters.driver) {
    params.set("driver", filters.driver.token);
    if (filters.driver.name) params.set("driverName", filters.driver.name);
  }
  if (filters.updated !== "any") params.set("updated", filters.updated);
  if (filters.page > 0) params.set("page", String(filters.page));
  if (params.size === 0) params.set(SHOW_ALL_PARAM, "1");
  return params;
}

/** O endereço da lista com estes filtros. */
export function filtersHref(filters: ContractFilters): string {
  return `/admin/contracts?${filtersSearchParams(filters)}`;
}

/** Só "Precisam de ação" no Status: a lista vai do mais antigo para o mais novo. */
export function isNeedsActionOnly(filters: ContractFilters): boolean {
  return filters.needsAction && filters.situations.length === 0;
}

/** O deslocamento de São Paulo num instante, em minutos (`-180`). */
function saoPauloOffsetMinutes(instant: Date): number {
  const name = new Intl.DateTimeFormat("en-US", { timeZone: "America/Sao_Paulo", timeZoneName: "longOffset" })
    .formatToParts(instant)
    .find((part) => part.type === "timeZoneName")?.value;
  const match = /GMT([+-])(\d{2}):(\d{2})/.exec(name ?? "");
  if (!match) return 0;
  const minutes = Number(match[2]) * 60 + Number(match[3]);
  return match[1] === "-" ? -minutes : minutes;
}

/** O início do dia em São Paulo, `daysBack` dias antes de hoje, em ISO-8601 UTC. */
export function startOfDayInSaoPaulo(now: Date, daysBack: number): string {
  const [year, month, day] = todayInSaoPaulo(now).split("-").map(Number);
  const midnightUtc = Date.UTC(year, month - 1, day - daysBack);
  const offset = saoPauloOffsetMinutes(new Date(midnightUtc + 12 * 60 * 60 * 1000));
  return new Date(midnightUtc - offset * 60 * 1000).toISOString();
}

/** O `updatedFrom` da consulta; `null` em "Qualquer data". */
export function updatedFrom(range: UpdatedRange, now: Date): string | null {
  return range === "any" ? null : startOfDayInSaoPaulo(now, DAYS_BACK[range]);
}

/** A consulta da lista na API (design D5). */
export function listQuery(filters: ContractFilters, now: Date): URLSearchParams {
  const query = new URLSearchParams();
  query.set("page", String(filters.page));
  query.set("size", String(PAGE_SIZE));
  query.set("sort", isNeedsActionOnly(filters) ? "updatedAt,asc" : "updatedAt,desc");
  if (filters.q) query.set("q", filters.q);
  if (filters.needsAction) query.set("needsAction", "true");
  for (const situation of sortSituations(filters.situations)) query.append("situation", situation);
  if (filters.driver) query.set("driver", filters.driver.token);
  const from = updatedFrom(filters.updated, now);
  if (from) query.set("updatedFrom", from);
  return query;
}

export type FilterKey = "status" | "driver" | "updated";

function hasStatus(filters: ContractFilters): boolean {
  return filters.needsAction || filters.situations.length > 0;
}

/** Status (o atalho e os status juntos), Motorista e Atualizado contam 1 cada. */
export function activeFilterCount(filters: ContractFilters): number {
  return [hasStatus(filters), filters.driver !== null, filters.updated !== "any"].filter(Boolean).length;
}

export type FilterChip = { key: FilterKey; name: string; value: string };

/** O texto do Status: o primeiro marcado, na ordem do painel, e "+N" com o resto. */
export function statusChipValue(filters: ContractFilters): string {
  const labels = [
    ...(filters.needsAction ? [filterTexts.needsAction] : []),
    ...sortSituations(filters.situations).map(situationLabel),
  ];
  if (labels.length <= 1) return labels.join("");
  return `${labels[0]} ${interpolate(filterTexts.more, { count: labels.length - 1 })}`;
}

/** Um chip por filtro aplicado, na ordem do painel. */
export function filterChips(filters: ContractFilters): FilterChip[] {
  const chips: FilterChip[] = [];
  if (hasStatus(filters)) chips.push({ key: "status", name: filterTexts.status, value: statusChipValue(filters) });
  if (filters.driver) {
    chips.push({ key: "driver", name: filterTexts.driver, value: filters.driver.name || messages.noValue });
  }
  if (filters.updated !== "any") {
    chips.push({ key: "updated", name: filterTexts.updated, value: filterTexts.updatedOptions[filters.updated] });
  }
  return chips;
}

/** Tira um filtro, mantendo a busca, e volta à primeira página. */
export function removeFilter(filters: ContractFilters, key: FilterKey): ContractFilters {
  const next = { ...filters, page: 0 };
  switch (key) {
    case "status":
      return { ...next, needsAction: false, situations: [] };
    case "driver":
      return { ...next, driver: null };
    case "updated":
      return { ...next, updated: "any" };
  }
}

/** Tira todos os filtros do painel; a busca fica. */
export function clearFilters(filters: ContractFilters): ContractFilters {
  return { ...EMPTY_FILTERS, q: filters.q };
}

/** Marca ou desmarca um status no rascunho do painel. */
export function toggleSituation(filters: ContractFilters, situation: ContractSituation): ContractFilters {
  const situations = filters.situations.includes(situation)
    ? filters.situations.filter((current) => current !== situation)
    : sortSituations([...filters.situations, situation]);
  return { ...filters, situations };
}

export type ListEmptyState = "none" | "needsAction" | "search" | "filters";

/** O vazio da lista pelo que está aplicado. */
export function listEmptyState(filters: ContractFilters): ListEmptyState {
  if (activeFilterCount(filters) > 0) {
    return isNeedsActionOnly(filters) && activeFilterCount(filters) === 1 && !filters.q
      ? "needsAction"
      : "filters";
  }
  return filters.q ? "search" : "none";
}

/** O texto do rodapé: o total e a ordem. */
export function listFooter(filters: ContractFilters, total: number): string {
  if (activeFilterCount(filters) === 0 && filters.q) return plural(list.footer.search, total);
  if (isNeedsActionOnly(filters) && activeFilterCount(filters) === 1) {
    return plural(list.footer.needsAction, total);
  }
  return plural(list.footer.all, total);
}

/** A linha acima da tabela na busca sem filtros; `null` nos outros casos. */
export function searchSummary(filters: ContractFilters, total: number): string | null {
  if (!filters.q || activeFilterCount(filters) > 0) return null;
  return plural(list.searchSummary, total, { q: filters.q });
}

/** A última coluna se chama "Desde" quando só "Precisam de ação" está aplicado. */
export function dateColumnLabel(filters: ContractFilters): string {
  return isNeedsActionOnly(filters) && activeFilterCount(filters) === 1 ? list.columns.since : list.columns.updated;
}
