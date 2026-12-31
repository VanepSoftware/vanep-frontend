import { NextRequest, NextResponse } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/server/api", () => ({ proxyApiRequest: vi.fn(async () => NextResponse.json({ ok: true })) }));

import { GET as getDetails } from "@/app/api/admin/clients/[token]/details/route";
import { POST as searchClients } from "@/app/api/admin/clients/search/route";
import {
  EMPTY_FILTERS,
  activeFilterCount,
  contractStatesSummary,
  filterChips,
  filtersHref,
  listEmptyState,
  listFooter,
  parseFilters,
  removeFilter,
  searchBody,
  toggleContractState,
} from "@/lib/admin/clients/filters";
import { clientRow } from "@/lib/admin/clients/row";
import {
  CLIENT_SEARCH_KEY,
  readSearchText,
  subscribeSearchText,
  writeSearchText,
} from "@/lib/admin/clients/search-text";
import type { ClientListItem } from "@/lib/admin/clients/types";
import { CLIENTS_SEARCH_URL, clientDetailsUrl, clientPageHref } from "@/lib/admin/clients/urls";
import { proxyApiRequest } from "@/lib/server/api";

const proxyMock = vi.mocked(proxyApiRequest);
const NOW = new Date("2026-12-31T15:00:00Z");
const parse = (query: string) => parseFilters(new URLSearchParams(query));

describe("client routes", () => {
  beforeEach(() => proxyMock.mockClear());

  it("posts the search body to the API", async () => {
    const req = new NextRequest(`http://localhost:3000${CLIENTS_SEARCH_URL}`, { method: "POST", body: '{"q":"ana"}' });
    await searchClients(req);
    expect(proxyMock).toHaveBeenCalledWith(req, "/api/clients/search", { method: "POST", body: '{"q":"ana"}' });
  });

  it("reads the details with the encoded token", async () => {
    const req = new NextRequest(`http://localhost:3000${clientDetailsUrl("tok 1")}`);
    await getDetails(req, { params: Promise.resolve({ token: "tok 1" }) });
    expect(proxyMock).toHaveBeenCalledWith(req, "/api/clients/tok%201/details");
    expect(clientDetailsUrl("tok 1")).toBe("/api/admin/clients/tok%201/details");
    expect(clientPageHref("tok 1")).toBe("/admin/clients/tok%201");
  });
});

describe("client filters", () => {
  it("reads the URL in the panel order and ignores what it does not know", () => {
    expect(parse("contract=NONE&contract=CONTRACTED&contract=NONE&contract=x&since=30d&page=2")).toEqual({
      contractStates: ["CONTRACTED", "NONE"],
      since: "30d",
      page: 2,
    });
    expect(parse("contract=x&since=ontem&page=-1")).toEqual(EMPTY_FILTERS);
    expect(parse("page=99999999").page).toBe(1_000_000);
  });

  it("writes the same filters back to the URL", () => {
    expect(filtersHref(EMPTY_FILTERS)).toBe("/admin/clients");
    const href = filtersHref({ contractStates: ["SIGNING", "CONTRACTED"], since: "7d", page: 3 });
    expect(href).toBe("/admin/clients?contract=CONTRACTED&contract=SIGNING&since=7d&page=3");
  });

  it("builds the request with only what is applied", () => {
    expect(JSON.parse(searchBody(EMPTY_FILTERS, "  ", NOW))).toEqual({ page: 0, size: 20 });
    expect(JSON.parse(searchBody({ contractStates: ["ENDED"], since: "7d", page: 1 }, " ana ", NOW))).toEqual({
      page: 1,
      size: 20,
      q: "ana",
      contractStates: ["ENDED"],
      createdFrom: "2026-12-25T03:00:00.000Z",
    });
  });

  it("toggles contract states and summarizes them", () => {
    const one = toggleContractState(EMPTY_FILTERS, "SIGNING");
    const two = toggleContractState(one, "CONTRACTED");
    expect(contractStatesSummary(EMPTY_FILTERS)).toBe("");
    expect(contractStatesSummary(two)).toBe("Com contrato, Em assinatura");
    expect(toggleContractState(two, "CONTRACTED")).toEqual(one);
  });

  it("shows one chip per filter and removes each one", () => {
    const filters = parse("contract=CONTRACTED&contract=SIGNING&since=7d&page=4");
    expect(filterChips(filters)).toEqual([
      { key: "contract", name: "Contrato", value: "Com contrato +1" },
      { key: "since", name: "Cliente desde", value: "Últimos 7 dias" },
    ]);
    expect(activeFilterCount(filters)).toBe(2);
    expect(removeFilter(filters, "contract")).toEqual({ contractStates: [], since: "7d", page: 0 });
    expect(removeFilter(filters, "since")).toEqual({
      contractStates: ["CONTRACTED", "SIGNING"],
      since: "any",
      page: 0,
    });
    expect(filterChips(parse("contract=NONE"))[0].value).toBe("Sem contrato");
  });

  it("explains an empty list and counts a full one", () => {
    expect(listEmptyState(EMPTY_FILTERS, "")).toBe("none");
    expect(listEmptyState(EMPTY_FILTERS, "ana")).toBe("search");
    expect(listEmptyState(parse("since=7d"), "ana")).toBe("filters");
    expect(listFooter(214, "")).toBe("214 clientes · o cadastro mais recente primeiro");
    expect(listFooter(1, "Pedro")).toBe("1 cliente para “Pedro”");
  });
});

describe("clientRow", () => {
  const client: ClientListItem = {
    token: "c1",
    name: "Helena Costa",
    email: "helena@example.test",
    dependents: [
      { name: "Pedro Costa", isSelf: false },
      { name: " Sofia  Costa", isSelf: false },
    ],
    cityName: "Brasília",
    stateUf: "DF",
    contractState: "CONTRACTED",
    createdAt: "2026-03-14T13:26:00Z",
  };

  it("shows first names, city and contract", () => {
    expect(clientRow(client)).toEqual({
      token: "c1",
      name: "Helena Costa",
      email: "helena@example.test",
      dependents: "Pedro e Sofia",
      city: "Brasília, DF",
      contract: { label: "Com contrato", tone: "success" },
    });
  });

  it("says when the only student is the client, and leaves out what is missing", () => {
    expect(clientRow({ ...client, dependents: [{ name: "Helena Costa", isSelf: true }] }).dependents).toBe("O próprio");
    const bare = clientRow({ ...client, dependents: [], cityName: null, stateUf: null, contractState: "NONE" });
    expect(bare).toMatchObject({ dependents: null, city: null, contract: { label: "Sem contrato", tone: "outline" } });
  });
});

describe("search text", () => {
  function memoryStorage() {
    const values = new Map<string, string>();
    return {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => void values.set(key, value),
      removeItem: (key: string) => void values.delete(key),
    };
  }

  it("keeps the text, warns who listens and forgets an empty one", () => {
    const storage = memoryStorage();
    const listener = vi.fn();
    const unsubscribe = subscribeSearchText(listener);
    expect(readSearchText(storage)).toBe("");

    writeSearchText(storage, " ana ");
    expect(readSearchText(storage)).toBe("ana");
    writeSearchText(storage, " ");
    expect(storage.getItem(CLIENT_SEARCH_KEY)).toBeNull();
    expect(listener).toHaveBeenCalledTimes(2);

    unsubscribe();
    writeSearchText(storage, "bia");
    expect(listener).toHaveBeenCalledTimes(2);
  });
});
