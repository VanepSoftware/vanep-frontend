import { describe, expect, it } from "vitest";

import { ApiErrorCodes, emptyApiProblem } from "@/lib/admin/api-problem";
import {
  type ContractFilters,
  EMPTY_FILTERS,
  activeFilterCount,
  clearFilters,
  dateColumnLabel,
  filterChips,
  filtersHref,
  filtersSearchParams,
  listEmptyState,
  listFooter,
  listQuery,
  parseFilters,
  removeFilter,
  searchSummary,
  showNeedsAction,
  startOfDayInSaoPaulo,
  toggleSituation,
  updatedFrom,
} from "@/lib/admin/contracts/filters";
import { CONTRACT_ERROR_CODES, contractProblemMessage } from "@/lib/admin/contracts/messages";

import { NOW } from "./fixtures/contracts";

const filters = (overrides: Partial<ContractFilters> = {}): ContractFilters => ({ ...EMPTY_FILTERS, ...overrides });
const FERNANDA = { token: "drv-1", name: "Fernanda Dias" };

describe("parseFilters", () => {
  it("reads every filter from the URL", () => {
    const params = new URLSearchParams(
      "q=%20fernanda%20&situation=SIGNED&situation=AWAITING_CLIENT&situation=SIGNED" +
        "&driver=drv-1&driverName=Fernanda%20Dias&updated=7d&page=2",
    );
    expect(parseFilters(params)).toEqual({
      q: "fernanda",
      needsAction: false,
      situations: ["AWAITING_CLIENT", "SIGNED"],
      driver: FERNANDA,
      updated: "7d",
      page: 2,
    });
  });

  it("drops the statuses in \"Precisam de ação\"", () => {
    const params = new URLSearchParams("needsAction=1&situation=SIGNED");
    expect(parseFilters(params)).toEqual(filters({ needsAction: true }));
  });

  it("ignores invalid values", () => {
    const params = new URLSearchParams("needsAction=true&situation=NOPE&driver=%20&updated=1y&page=-1");
    expect(parseFilters(params)).toEqual(EMPTY_FILTERS);
  });

  it("keeps a driver without a name", () => {
    expect(parseFilters(new URLSearchParams("driver=drv-1")).driver).toEqual({ token: "drv-1", name: "" });
  });
});

describe("filtersSearchParams", () => {
  it("writes only what is not the default, in a stable order", () => {
    const applied = filters({
      situations: ["SIGNED", "AWAITING_CLIENT"],
      driver: FERNANDA,
      updated: "7d",
      page: 1,
      q: "ana",
    });
    expect(filtersSearchParams(applied).toString()).toBe(
      "q=ana&situation=AWAITING_CLIENT&situation=SIGNED&driver=drv-1" +
        "&driverName=Fernanda+Dias&updated=7d&page=1",
    );
  });

  it("leaves the address bare when nothing is applied", () => {
    expect(filtersHref(EMPTY_FILTERS)).toBe("/admin/contracts");
    expect(filtersHref(filters({ needsAction: true }))).toBe("/admin/contracts?needsAction=1");
    expect(filtersHref(filters({ driver: { token: "drv-1", name: "" } }))).toBe("/admin/contracts?driver=drv-1");
  });

  it("round-trips through the URL", () => {
    const applied = filters({ situations: ["ACTIVE"], driver: FERNANDA, updated: "30d", q: "x" });
    expect(parseFilters(filtersSearchParams(applied))).toEqual(applied);
  });
});

describe("listQuery", () => {
  it("asks the oldest first in \"Precisam de ação\"", () => {
    expect(listQuery(filters({ needsAction: true }), NOW).toString()).toBe(
      "page=0&size=20&sort=updatedAt%2Casc&needsAction=true",
    );
  });

  it("asks the most recent first otherwise, with every filter", () => {
    const query = listQuery(
      filters({ situations: ["SIGNED"], q: "ana", driver: FERNANDA, updated: "today", page: 3 }),
      NOW,
    );
    expect(Object.fromEntries(query)).toEqual({
      page: "3",
      size: "20",
      sort: "updatedAt,desc",
      q: "ana",
      situation: "SIGNED",
      driver: "drv-1",
      updatedFrom: "2026-12-04T03:00:00.000Z",
    });
  });

  it("counts today in the last 7 and 30 days, from midnight in São Paulo", () => {
    expect(updatedFrom("any", NOW)).toBeNull();
    expect(updatedFrom("7d", NOW)).toBe("2026-11-28T03:00:00.000Z");
    expect(updatedFrom("30d", NOW)).toBe("2026-11-05T03:00:00.000Z");
  });

  it("uses the São Paulo day even after 21:00", () => {
    expect(startOfDayInSaoPaulo(new Date("2026-12-05T01:30:00Z"), 0)).toBe("2026-12-04T03:00:00.000Z");
  });
});

describe("applied filters", () => {
  it("counts Status, Driver and Updated once each, never the toggle", () => {
    expect(activeFilterCount(EMPTY_FILTERS)).toBe(0);
    expect(activeFilterCount(filters({ needsAction: true, q: "x" }))).toBe(0);
    expect(activeFilterCount(filters({ situations: ["SIGNED", "ACTIVE"], q: "x" }))).toBe(1);
    expect(activeFilterCount(filters({ situations: ["SIGNED"], driver: FERNANDA, updated: "7d" }))).toBe(3);
  });

  it("shows the first status and the rest as +N", () => {
    expect(filterChips(filters({ situations: ["SIGNED", "AWAITING_CLIENT"], driver: FERNANDA, updated: "7d" })))
      .toEqual([
        { key: "status", name: "Status", value: "Aguardando responsável +1" },
        { key: "driver", name: "Motorista", value: "Fernanda Dias" },
        { key: "updated", name: "Atualizado", value: "Últimos 7 dias" },
      ]);
    expect(filterChips(filters({ needsAction: true }))).toEqual([]);
    expect(filterChips(filters({ driver: { token: "drv-1", name: "" } }))[0].value).toBe("—");
  });

  it("removes one filter and keeps the search", () => {
    const applied = filters({
      q: "ana",
      situations: ["SIGNED"],
      driver: FERNANDA,
      updated: "7d",
      page: 2,
    });
    expect(removeFilter(applied, "status")).toEqual({ ...applied, situations: [], page: 0 });
    expect(removeFilter(applied, "driver")).toEqual({ ...applied, driver: null, page: 0 });
    expect(removeFilter(applied, "updated")).toEqual({ ...applied, updated: "any", page: 0 });
    expect(clearFilters(applied)).toEqual({ ...EMPTY_FILTERS, q: "ana" });
    expect(clearFilters(filters({ needsAction: true, updated: "7d" }))).toEqual(filters({ needsAction: true }));
  });

  it("switches the toggle, without mixing it with statuses", () => {
    const applied = filters({ q: "ana", situations: ["SIGNED"], driver: FERNANDA, page: 2 });
    const needsAction = showNeedsAction(applied, true);
    expect(needsAction).toEqual({ ...applied, needsAction: true, situations: [], page: 0 });
    expect(showNeedsAction(needsAction, false)).toEqual({ ...needsAction, needsAction: false });
    expect(toggleSituation(needsAction, "ACTIVE")).toMatchObject({ needsAction: false, situations: ["ACTIVE"] });
  });

  it("toggles a status in the panel order", () => {
    const one = toggleSituation(EMPTY_FILTERS, "SIGNED");
    const two = toggleSituation(one, "AWAITING_CLIENT");
    expect(two.situations).toEqual(["AWAITING_CLIENT", "SIGNED"]);
    expect(toggleSituation(two, "SIGNED").situations).toEqual(["AWAITING_CLIENT"]);
  });
});

describe("list texts", () => {
  it("calls the date column \"Desde\" in \"Precisam de ação\" alone", () => {
    expect(dateColumnLabel(filters({ needsAction: true }))).toBe("Desde");
    expect(dateColumnLabel(filters({ needsAction: true, updated: "7d" }))).toBe("Atualizado");
  });

  it("picks the empty state", () => {
    expect(listEmptyState(EMPTY_FILTERS)).toBe("none");
    expect(listEmptyState(filters({ needsAction: true }))).toBe("needsAction");
    expect(listEmptyState(filters({ needsAction: true, q: "ana" }))).toBe("filters");
    expect(listEmptyState(filters({ q: "joaquina" }))).toBe("search");
    expect(listEmptyState(filters({ situations: ["ACTIVE"], q: "x" }))).toBe("filters");
  });

  it("says the total and the order in the footer", () => {
    expect(listFooter(EMPTY_FILTERS, 128)).toBe("128 contratos");
    expect(listFooter(filters({ needsAction: true }), 5)).toBe(
      "5 contratos precisam da equipe",
    );
    expect(listFooter(filters({ needsAction: true }), 1)).toBe(
      "1 contrato precisa da equipe",
    );
    expect(listFooter(filters({ q: "fernanda" }), 2)).toBe("2 contratos encontrados");
    expect(listFooter(filters({ q: "x", situations: ["SIGNED"] }), 2)).toBe(
      "2 contratos",
    );
  });

  it("summarizes a search with no filter", () => {
    expect(searchSummary(filters({ q: "fernanda" }), 2)).toBe(
      "2 contratos com “fernanda” no nome do responsável ou do motorista, em todas as situações.",
    );
    expect(searchSummary(filters({ q: "fernanda", updated: "7d" }), 2)).toBeNull();
    expect(searchSummary(filters({ q: "fernanda", needsAction: true }), 2)).toBeNull();
    expect(searchSummary(EMPTY_FILTERS, 2)).toBeNull();
  });
});

describe("contractProblemMessage", () => {
  it("has a text for every contract code", () => {
    const codes = Object.values(ApiErrorCodes).filter((code) => code.startsWith("contract."));
    expect(codes.filter((code) => !CONTRACT_ERROR_CODES[code])).toEqual([]);
  });

  it("picks the text by code, then the API detail, then a generic one", () => {
    const problem = emptyApiProblem(409);
    expect(contractProblemMessage({ ...problem, code: "contract.document.render_in_progress" })).toBe(
      "O documento já está sendo gerado.",
    );
    expect(contractProblemMessage({ ...emptyApiProblem(403), code: "auth.forbidden" })).toBe(
      "Você não tem permissão para realizar esta ação.",
    );
    expect(contractProblemMessage({ ...problem, code: "x.y", detail: "Texto da API." })).toBe("Texto da API.");
    expect(contractProblemMessage(problem)).toBe("Algo deu errado. Tente de novo.");
  });
});
