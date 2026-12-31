// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const nav = vi.hoisted(() => ({ query: "", push: vi.fn(), replace: vi.fn() }));
const router = vi.hoisted(() => ({ push: nav.push, replace: nav.replace }));

vi.mock("next/navigation", () => ({
  useRouter: () => router,
  useSearchParams: () => new URLSearchParams(nav.query),
}));

import ClientsPage from "@/app/(routes)/admin/clients/page";
import { CLIENT_SEARCH_KEY } from "@/lib/admin/clients/search-text";

const helena = {
  token: "c1",
  name: "Helena Costa",
  email: "helena@example.test",
  dependents: [
    { name: "Pedro Costa", isSelf: false },
    { name: "Sofia Costa", isSelf: false },
  ],
  cityName: "Brasília",
  stateUf: "DF",
  contractState: "CONTRACTED",
  createdAt: "2026-03-14T13:26:00Z",
};

function pageOf(content: unknown[], page = { number: 0, totalPages: 1, totalElements: content.length }) {
  return () => new Response(JSON.stringify({ content, page: { size: 20, ...page } }), { status: 200 });
}

function stubFetch(respond: () => Response) {
  const fetchMock = vi.fn<typeof fetch>(async () => respond());
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

const bodyOf = (call: Parameters<typeof fetch>) => JSON.parse(String(call[1]?.body)) as Record<string, unknown>;

beforeEach(() => {
  nav.query = "";
  nav.push.mockClear();
  nav.replace.mockClear();
  sessionStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("ClientsPage", () => {
  it("lists the clients, each row opening its page", async () => {
    const fetchMock = stubFetch(pageOf([helena, { ...helena, token: "c2", name: "Diego Farias", dependents: [], cityName: null, stateUf: null, contractState: "NONE" }]));
    render(<ClientsPage />);

    const link = await screen.findByRole("link", { name: "Helena Costa" });
    expect(link.getAttribute("href")).toBe("/admin/clients/c1");
    const [first, second] = within(screen.getByRole("list", { name: "Clientes" })).getAllByRole("listitem");
    expect(first.textContent).toContain("Pedro e Sofia");
    expect(first.textContent).toContain("Brasília, DF");
    expect(first.textContent).toContain("Com contrato");
    expect(within(second).getAllByText("-")).toHaveLength(2);
    expect(second.textContent).toContain("Sem contrato");
    expect(screen.getByText("2 clientes · o cadastro mais recente primeiro")).toBeTruthy();
    expect(fetchMock.mock.calls[0][0]).toBe("/api/admin/clients/search");
    expect(bodyOf(fetchMock.mock.calls[0])).toEqual({ page: 0, size: 20 });
  });

  it("shows the whole text of a cut e-mail in a tooltip, and none when it fits", async () => {
    stubFetch(pageOf([helena]));
    render(<ClientsPage />);
    const email = await screen.findByText("helena@example.test");
    const width = vi.spyOn(email, "scrollWidth", "get").mockReturnValue(0);

    fireEvent.pointerMove(email, { pointerType: "mouse" });
    await new Promise((resolve) => setTimeout(resolve, 250));
    expect(screen.queryByRole("tooltip")).toBeNull();
    fireEvent.pointerLeave(email, { pointerType: "mouse" });

    width.mockReturnValue(400);
    fireEvent.pointerMove(email, { pointerType: "mouse" });
    expect((await screen.findByRole("tooltip")).textContent).toBe("helena@example.test");
    expect(email.closest("a")?.getAttribute("href")).toBe("/admin/clients/c1");
  });

  it("copies the e-mail without a link in the way", async () => {
    stubFetch(pageOf([helena]));
    const writeText = vi.fn(async () => undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    render(<ClientsPage />);

    const button = await screen.findByRole("button", { name: "Copiar e-mail de Helena Costa" });
    expect(button.closest("a")).toBeNull();
    fireEvent.click(button);
    await screen.findByText("E-mail copiado");
    expect(writeText).toHaveBeenCalledWith("helena@example.test");
  });

  it("searches by POST, keeps the text out of the URL and goes back to the first page", async () => {
    nav.query = "since=7d&page=2";
    const fetchMock = stubFetch(pageOf([helena], { number: 2, totalPages: 5, totalElements: 90 }));
    render(<ClientsPage />);
    await screen.findByText("Helena Costa");

    fireEvent.change(screen.getByRole("searchbox", { name: "Buscar cliente" }), { target: { value: " 52998224725 " } });
    await waitFor(() => expect(bodyOf(fetchMock.mock.calls.at(-1)!).q).toBe("52998224725"));
    expect(nav.replace).toHaveBeenCalledWith("/admin/clients?since=7d", { scroll: false });
    expect(sessionStorage.getItem(CLIENT_SEARCH_KEY)).toBe("52998224725");
    expect(fetchMock.mock.calls.every(([url]) => url === "/api/admin/clients/search")).toBe(true);
  });

  it("keeps the search when it opens again, and clears it when nobody is found", async () => {
    sessionStorage.setItem(CLIENT_SEARCH_KEY, "Joaquim");
    const fetchMock = stubFetch(pageOf([]));
    render(<ClientsPage />);

    await screen.findByText("Ninguém encontrado para “Joaquim”");
    expect(screen.getByRole<HTMLInputElement>("searchbox").value).toBe("Joaquim");
    const [, clear] = screen.getAllByRole("button", { name: "Limpar busca" });
    fireEvent.click(clear);
    await screen.findByText("Nenhum cliente ainda");
    expect(bodyOf(fetchMock.mock.calls.at(-1)!)).toEqual({ page: 0, size: 20 });
  });

  it("applies the draft of the panel only on Aplicar filtros", async () => {
    stubFetch(pageOf([helena]));
    render(<ClientsPage />);
    await screen.findByText("Helena Costa");

    const open = () => fireEvent.click(screen.getByRole("button", { name: "Filtrar" }));
    const mark = (name: string) => fireEvent.click(screen.getByRole("option", { name }));
    open();
    fireEvent.click(screen.getByRole("button", { name: "Contrato Todos" }));
    mark("Em assinatura");
    fireEvent.click(screen.getByRole("button", { name: "Fechar filtros" }));
    expect(nav.push).not.toHaveBeenCalled();

    open();
    fireEvent.click(screen.getByRole("button", { name: "Contrato Todos" }));
    mark("Em assinatura");
    mark("Com contrato");
    fireEvent.click(screen.getByRole("button", { name: "Aplicar filtros" }));
    expect(nav.push).toHaveBeenCalledWith("/admin/clients?contract=CONTRACTED&contract=SIGNING", { scroll: false });
  });

  it("shows the applied filters and removes one or all", async () => {
    nav.query = "contract=CONTRACTED&contract=SIGNING&since=30d";
    stubFetch(pageOf([]));
    render(<ClientsPage />);

    await screen.findByText("Nenhum cliente com esses filtros");
    expect(screen.getByRole("list", { name: "Filtros aplicados" }).textContent).toContain("Com contrato +1");
    fireEvent.click(screen.getByRole("button", { name: "Remover filtro Contrato" }));
    expect(nav.push).toHaveBeenLastCalledWith("/admin/clients?since=30d", { scroll: false });
    fireEvent.click(screen.getAllByRole("button", { name: "Limpar filtros" })[0]);
    expect(nav.push).toHaveBeenLastCalledWith("/admin/clients", { scroll: false });
  });

  it("goes to the last page when the asked one no longer exists", async () => {
    nav.query = "page=9";
    stubFetch(pageOf([], { number: 9, totalPages: 3, totalElements: 41 }));
    render(<ClientsPage />);
    await waitFor(() => expect(nav.replace).toHaveBeenCalledWith("/admin/clients?page=2", { scroll: false }));
  });

  it("offers a retry when the list fails", async () => {
    let respond: () => Response = () => new Response(null, { status: 503 });
    stubFetch(() => respond());
    render(<ClientsPage />);

    await screen.findByText("Não foi possível carregar os clientes.");
    respond = pageOf([helena]);
    fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));
    await screen.findByText("Helena Costa");
  });
});
