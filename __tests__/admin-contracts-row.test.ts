import { describe, expect, it } from "vitest";

import { driverOptions, driverSearchTerm } from "@/lib/admin/contracts/driver-search";
import { contractRow } from "@/lib/admin/contracts/row";
import { DRIVER_SEARCH_SIZE, NEEDS_ACTION_COUNT_URL, driverSearchUrl } from "@/lib/admin/contracts/urls";

import { NOW, contract, contractDocument } from "./fixtures/contracts";

describe("contractRow", () => {
  it("shows what a list row needs", () => {
    const row = contractRow(
      contract({
        token: "2f9c7a10-1111-2222-3333-444455556666",
        clientName: "Aline Prado",
        driverName: "Juliana Rocha",
        totalAmount: 3360,
        installmentAmount: 280,
        lastInstallmentAmount: 280,
        updatedAt: "2026-12-04T17:19:40Z",
      }),
      NOW,
    );
    expect(row).toEqual({
      token: "2f9c7a10-1111-2222-3333-444455556666",
      clientName: "Aline Prado",
      number: "nº 2f9c7a10",
      driverName: "Juliana Rocha",
      amount: "R$ 3.360",
      installments: "12x de R$ 280",
      status: { label: "Aguardando responsável", tone: "brand" },
      updated: { relative: "agora", exact: "04/12 · 14:19" },
    });
  });

  it("uses the API status when it comes", () => {
    const row = contractRow(contract({ situation: "DOCUMENT_FAILED", document: contractDocument() }), NOW);
    expect(row.status).toEqual({ label: "Falha no documento", tone: "danger" });
  });
});

describe("driver search", () => {
  it("starts at 2 letters", () => {
    expect(driverSearchTerm(" f ")).toBeNull();
    expect(driverSearchTerm(" fe ")).toBe("fe");
  });

  it("asks all drivers by name, 8 at a time", () => {
    expect(DRIVER_SEARCH_SIZE).toBe(8);
    expect(driverSearchUrl("ana maria")).toBe("/api/admin/drivers/compliance?view=ALL&q=ana+maria&size=8");
    expect(NEEDS_ACTION_COUNT_URL).toBe("/api/admin/contracts?needsAction=true&size=1");
  });

  it("maps the rows to options", () => {
    const data = {
      content: [
        { token: "d1", name: "Fernanda Dias", email: "fernanda@exemplo.com", city: "São Paulo" },
        { token: "d2", name: null, email: null, city: "Campinas" },
        { token: "d3", name: "Sem contato", email: null, city: null },
      ],
      number: 0,
      totalPages: 1,
      totalElements: 3,
    };
    expect(driverOptions(data)).toEqual([
      { token: "d1", name: "Fernanda Dias", detail: "fernanda@exemplo.com" },
      { token: "d2", name: "Sem nome", detail: "Campinas" },
      { token: "d3", name: "Sem contato", detail: null },
    ]);
  });
});
