import { startOfDayInSaoPaulo } from "@/lib/admin/contracts/filters";
import { parsePageIndex } from "@/lib/admin/driver-compliance/queue";
import { interpolate, plural, t } from "@/lib/l10n";

import { contractStateLabel } from "./contract-state";
import { CLIENT_CONTRACT_STATES, type ClientContractState } from "./types";
import { CLIENTS_PAGE_HREF } from "./urls";

const messages = t("admin").clients;
const texts = messages.filters;
const list = messages.list;

export const PAGE_SIZE = 20;
export const SEARCH_MAX_LENGTH = 100;
const MAX_PAGE = 1_000_000;

export const SINCE_RANGES = ["any", "7d", "30d"] as const;

export type SinceRange = (typeof SINCE_RANGES)[number];

export type ClientFilters = {
  contractStates: ClientContractState[];
  since: SinceRange;
  page: number;
};

export const EMPTY_FILTERS: ClientFilters = { contractStates: [], since: "any", page: 0 };

const DAYS_BACK: Record<Exclude<SinceRange, "any">, number> = { "7d": 6, "30d": 29 };

export function isSinceRange(value: string | null): value is SinceRange {
  return SINCE_RANGES.some((range) => range === value);
}

function sortStates(states: Iterable<string>): ClientContractState[] {
  const chosen = new Set(states);
  return CLIENT_CONTRACT_STATES.filter((state) => chosen.has(state));
}

export function parseFilters(params: URLSearchParams): ClientFilters {
  const since = params.get("since");
  return {
    contractStates: sortStates(params.getAll("contract")),
    since: isSinceRange(since) ? since : "any",
    page: Math.min(parsePageIndex(params.get("page")), MAX_PAGE),
  };
}

export function filtersHref(filters: ClientFilters): string {
  const params = new URLSearchParams();
  for (const state of sortStates(filters.contractStates)) params.append("contract", state);
  if (filters.since !== "any") params.set("since", filters.since);
  if (filters.page > 0) params.set("page", String(filters.page));
  const query = params.toString();
  return query ? `${CLIENTS_PAGE_HREF}?${query}` : CLIENTS_PAGE_HREF;
}

export function searchBody(filters: ClientFilters, q: string, now: Date): string {
  const text = q.trim();
  return JSON.stringify({
    page: filters.page,
    size: PAGE_SIZE,
    ...(text ? { q: text } : {}),
    ...(filters.contractStates.length > 0 ? { contractStates: sortStates(filters.contractStates) } : {}),
    ...(filters.since === "any" ? {} : { createdFrom: startOfDayInSaoPaulo(now, DAYS_BACK[filters.since]) }),
  });
}

export function toggleContractState(filters: ClientFilters, state: ClientContractState): ClientFilters {
  const contractStates = filters.contractStates.includes(state)
    ? filters.contractStates.filter((current) => current !== state)
    : sortStates([...filters.contractStates, state]);
  return { ...filters, contractStates };
}

export function contractStatesSummary(filters: ClientFilters): string {
  return sortStates(filters.contractStates).map(contractStateLabel).join(", ");
}

export type ClientFilterKey = "contract" | "since";

export type ClientFilterChip = { key: ClientFilterKey; name: string; value: string };

export function filterChips(filters: ClientFilters): ClientFilterChip[] {
  const chips: ClientFilterChip[] = [];
  const [first, ...others] = sortStates(filters.contractStates);
  if (first) {
    const more = others.length > 0 ? ` ${interpolate(texts.more, { count: others.length })}` : "";
    chips.push({ key: "contract", name: texts.contract, value: `${contractStateLabel(first)}${more}` });
  }
  if (filters.since !== "any") {
    chips.push({ key: "since", name: texts.since, value: texts.sinceOptions[filters.since] });
  }
  return chips;
}

export function activeFilterCount(filters: ClientFilters): number {
  return filterChips(filters).length;
}

export function removeFilter(filters: ClientFilters, key: ClientFilterKey): ClientFilters {
  return key === "contract"
    ? { ...filters, contractStates: [], page: 0 }
    : { ...filters, since: "any", page: 0 };
}

export type ListEmptyState = "none" | "search" | "filters";

export function listEmptyState(filters: ClientFilters, q: string): ListEmptyState {
  if (activeFilterCount(filters) > 0) return "filters";
  return q ? "search" : "none";
}

export function listFooter(total: number, q: string): string {
  return q ? plural(list.footer.search, total, { q }) : plural(list.footer.all, total);
}
