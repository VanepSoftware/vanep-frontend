// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useParams: () => ({ token: "c1" }) }));

import ClientPage from "@/app/(routes)/admin/clients/[token]/page";
import type { ClientDetails } from "@/lib/admin/clients/types";

import { clientDetails, dependent } from "./fixtures/client-details";

function stubFetch(respond: () => Response) {
  const fetchMock = vi.fn<typeof fetch>(async () => respond());
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

async function renderClient(client: ClientDetails) {
  const fetchMock = stubFetch(() => new Response(JSON.stringify(client), { status: 200 }));
  render(<ClientPage />);
  await screen.findByRole("heading", { level: 1, name: client.name });
  return fetchMock;
}

const section = (name: RegExp | string) => within(screen.getByRole("region", { name }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("ClientPage", () => {
  it("shows the sections in order, with the links to contract and driver", async () => {
    const fetchMock = await renderClient(clientDetails());

    expect(fetchMock.mock.calls[0][0]).toBe("/api/admin/clients/c1/details");
    expect(screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent)).toEqual([
      "Dados do responsável",
      "Dependentes (1)",
      "Contratos (1)",
      "Motoristas",
    ]);
    expect(screen.getByRole("link", { name: "Ver contrato nº ee6f02c5" }).getAttribute("href")).toBe(
      "/admin/contracts/ee6f02c5-1111-2222-3333-444455556666",
    );
    expect(screen.getByRole("link", { name: "Fernanda Dias" }).getAttribute("href")).toBe("/admin/drivers/m1");
    expect(section(/^Dependentes/).getByText("Integral")).toBeTruthy();
    expect(screen.getByRole("button", { name: "E-mail verificado" })).toBeTruthy();
    expect(screen.queryByText(/fechar um contrato/)).toBeNull();
  });

  it("reveals one masked value at a time", async () => {
    await renderClient(clientDetails());
    expect(screen.queryByText("529.982.247-25")).toBeNull();
    expect(screen.queryByText("(61) 90000-4821")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Mostrar CPF de Helena Costa" }));
    expect(screen.getByText("529.982.247-25")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Mostrar CPF de Pedro Costa" }));
    expect(screen.getByText("111.444.777-35")).toBeTruthy();
    expect(screen.queryByText("529.982.247-25")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Esconder CPF de Pedro Costa" }));
    expect(screen.queryByText("111.444.777-35")).toBeNull();
  });

  it("points only at what blocks a contract", async () => {
    await renderClient(
      clientDetails({
        phone: null,
        gender: null,
        emailVerified: false,
        lastLoginAt: null,
        dependents: [dependent({ school: null, schoolDays: [], isSelf: true })],
        missing: [
          { subject: "CLIENT", field: "PHONE" },
          { subject: "DEPENDENT", dependentToken: "d1", field: "SCHOOL" },
          { subject: "DEPENDENT", dependentToken: "d1", field: "SCHOOL_DAYS" },
        ],
      }),
    );
    expect(screen.getByRole("region", { name: "Faltam 3 dados para fechar um contrato" })).toBeTruthy();
    const data = section("Dados do responsável");
    expect(data.getAllByText("Falta informar")).toHaveLength(1);
    expect(data.getAllByText("Não informado")).toHaveLength(1);
    expect(data.getByText("Ainda não entrou")).toBeTruthy();
    expect(data.getByRole("button", { name: "E-mail não verificado" })).toBeTruthy();
    const dependents = section(/^Dependentes/);
    expect(dependents.getAllByText("Falta informar")).toHaveLength(2);
    expect(dependents.getByText("O próprio responsável")).toBeTruthy();
  });

  it("explains the empty sections", async () => {
    await renderClient(clientDetails({ dependents: [], contracts: [], drivers: [] }));
    expect(section("Dependentes").getByText(/^Nenhum dependente cadastrado/)).toBeTruthy();
    expect(section("Contratos").getByText("Nenhum contrato ainda.")).toBeTruthy();
    expect(section("Motoristas").getByText("Nenhum motorista vinculado.")).toBeTruthy();
  });

  it("only warns on Suspender, without calling the API", async () => {
    const fetchMock = await renderClient(clientDetails());
    fireEvent.click(screen.getByRole("button", { name: "Suspender" }));
    const dialog = screen.getByRole("dialog", { name: "Suspender ainda não está disponível" });
    expect(dialog.textContent).toContain("nada muda para Helena Costa");
    fireEvent.click(within(dialog).getByRole("button", { name: "Entendi" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("says when the client does not exist", async () => {
    stubFetch(() => new Response(JSON.stringify({ status: 404, code: "client.profile.not_found" }), { status: 404 }));
    render(<ClientPage />);
    const back = await screen.findByRole("link", { name: "Voltar para clientes" });
    expect(back.getAttribute("href")).toBe("/admin/clients");
  });

  it("offers a retry when it fails", async () => {
    let respond = () => new Response(null, { status: 503 });
    stubFetch(() => respond());
    render(<ClientPage />);
    fireEvent.click(await screen.findByRole("button", { name: "Tentar novamente" }));
    respond = () => new Response(JSON.stringify(clientDetails()), { status: 200 });
    fireEvent.click(await screen.findByRole("button", { name: "Tentar novamente" }));
    await screen.findByRole("heading", { level: 1, name: "Helena Costa" });
  });
});
