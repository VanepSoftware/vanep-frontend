// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { FilterPanel } from "@/app/(routes)/admin/contracts/_components/filter-panel";
import { type ContractFilters, EMPTY_FILTERS } from "@/lib/admin/contracts/filters";

function respond(body: unknown) {
  return new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } });
}

function renderPanel(applied: ContractFilters = EMPTY_FILTERS) {
  const onApply = vi.fn();
  const onOpenChange = vi.fn();
  render(
    <FilterPanel open onOpenChange={onOpenChange} applied={applied} needsActionCount={5} onApply={onApply} />,
  );
  return { onApply, onOpenChange };
}

const isChecked = (element: HTMLElement) => (element as HTMLInputElement).checked;
const valueOf = (element: HTMLElement) => (element as HTMLInputElement).value;

const apply = () => fireEvent.click(screen.getByRole("button", { name: "Aplicar filtros" }));

describe("FilterPanel", () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("opens with the applied filters and the shortcut count", () => {
    renderPanel({ ...EMPTY_FILTERS, needsAction: true, updated: "7d" });
    const dialog = screen.getByRole("dialog", { name: /Filtros/ });
    expect(isChecked(within(dialog).getByRole("checkbox", { name: /Precisam de ação/ }))).toBe(true);
    expect(within(dialog).getByText("5")).toBeTruthy();
    expect(isChecked(within(dialog).getByRole("radio", { name: "Últimos 7 dias" }))).toBe(true);
    expect(within(dialog).getByText("Em andamento")).toBeTruthy();
    expect(within(dialog).getAllByRole("checkbox")).toHaveLength(16);
  });

  it("applies the draft once, back on the first page", () => {
    const { onApply } = renderPanel({ ...EMPTY_FILTERS, q: "ana", page: 3 });
    fireEvent.click(screen.getByRole("checkbox", { name: "Assinado" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Aguardando responsável" }));
    fireEvent.click(screen.getByRole("radio", { name: "Hoje" }));
    expect(onApply).not.toHaveBeenCalled();
    apply();
    expect(onApply).toHaveBeenCalledTimes(1);
    expect(onApply).toHaveBeenCalledWith({
      ...EMPTY_FILTERS,
      q: "ana",
      situations: ["AWAITING_CLIENT", "SIGNED"],
      updated: "today",
      page: 0,
    });
  });

  it("clears the draft without applying", () => {
    const { onApply } = renderPanel({
      ...EMPTY_FILTERS,
      situations: ["ACTIVE"],
      driver: { token: "d1", name: "Fernanda Dias" },
    });
    expect(valueOf(screen.getByRole("combobox", { name: "Motorista" }))).toBe("Fernanda Dias");
    fireEvent.click(screen.getByRole("button", { name: "Limpar tudo" }));
    expect(isChecked(screen.getByRole("checkbox", { name: "Em vigor" }))).toBe(false);
    expect(valueOf(screen.getByRole("combobox", { name: "Motorista" }))).toBe("");
    expect(onApply).not.toHaveBeenCalled();
  });

  it("closes from the X without applying", () => {
    const { onApply, onOpenChange } = renderPanel();
    fireEvent.click(screen.getByRole("checkbox", { name: "Cancelado" }));
    fireEvent.click(screen.getByRole("button", { name: "Fechar filtros" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(onApply).not.toHaveBeenCalled();
  });

  it("searches drivers from 2 letters and keeps the chosen one", async () => {
    const fetchMock = vi.fn(async () =>
      respond({
        content: [{ token: "d1", name: "Fernanda Dias", email: "fernanda@exemplo.com", city: null }],
        number: 0,
        totalPages: 1,
        totalElements: 1,
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const { onApply } = renderPanel();

    const input = screen.getByRole("combobox", { name: "Motorista" });
    fireEvent.change(input, { target: { value: "f" } });
    await act(async () => vi.advanceTimersByTime(400));
    expect(fetchMock).not.toHaveBeenCalled();

    fireEvent.change(input, { target: { value: "fer" } });
    await act(async () => vi.advanceTimersByTime(400));
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/admin/drivers/compliance?view=ALL&q=fer&size=8",
      expect.anything(),
    );

    fireEvent.click(await screen.findByRole("option", { name: /Fernanda Dias/ }));
    expect(valueOf(input)).toBe("Fernanda Dias");
    apply();
    expect(onApply).toHaveBeenCalledWith({ ...EMPTY_FILTERS, driver: { token: "d1", name: "Fernanda Dias" } });
  });

  it("says when no driver matches", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => respond({ content: [], number: 0, totalPages: 0, totalElements: 0 })));
    renderPanel();
    fireEvent.change(screen.getByRole("combobox", { name: "Motorista" }), { target: { value: "zzz" } });
    await act(async () => vi.advanceTimersByTime(400));
    expect(await screen.findByText("Nenhum motorista com “zzz”.")).toBeTruthy();
  });
});
