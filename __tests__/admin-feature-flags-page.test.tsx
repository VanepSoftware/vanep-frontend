// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import FeatureFlagsPage from "@/app/(routes)/admin/feature-flags/page";
import type { FeatureFlagRequest, FeatureFlagSetting } from "@/lib/admin/feature-flags/types";

const FLAGS: FeatureFlagSetting[] = [
  { name: "DRIVER_CHAT", enabled: true, percentage: 25, userTokens: [] },
  { name: "CONTRACT_RENEWAL", enabled: true, percentage: null, userTokens: ["ana", "gone"] },
  { name: "ABSENCE_NOTICE", enabled: false, percentage: null, userTokens: [] },
];

const ANA = { token: "ana", name: "Ana Souza", email: "ana@exemplo.com", type: "CLIENT" };
const BRUNO = { token: "bruno", name: "Bruno Teixeira", email: "bruno@exemplo.com", type: "DRIVER" };

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
const problem = (status: number, code: string) => json({ status, code }, status);

/** Uma API em memória; `failures` força a resposta de uma rota ("PUT /api/admin/..."). */
function stubApi(flags = FLAGS, failures: Record<string, () => Response | Promise<Response>> = {}) {
  const puts: { url: string; body: FeatureFlagRequest }[] = [];
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    const method = init?.method ?? "GET";
    const failure = failures[`${method} ${url}`];
    if (method === "PUT") puts.push({ url, body: JSON.parse(String(init?.body)) });
    if (failure) return failure();
    if (method === "PUT") {
      const { enabled, percentage = null, userTokens = [] } = puts[puts.length - 1].body;
      return json({ name: url.split("/").pop(), enabled, percentage, userTokens });
    }
    if (url === "/api/admin/feature-flags") return json(flags);
    if (url === "/api/admin/users/search") return json({ content: [ANA, BRUNO] });
    if (url === "/api/admin/users/ana") return json(ANA);
    return problem(404, "user.account.not_found");
  });
  vi.stubGlobal("fetch", fetchMock);
  return { puts, fetchMock };
}

// A lista existe duas vezes no HTML (tabela e cartões do celular); os testes usam a tabela.
const table = async () => within(await screen.findByRole("table"));
const flagSwitch = async (name: string) => (await table()).getByRole("switch", { name: `${name} ligada` });
const openPanel = async (name: string) => {
  fireEvent.click((await table()).getByRole("button", { name: `Editar ${name}` }));
  return within(await screen.findByRole("dialog", { name: "Editar feature flag" }));
};

describe("FeatureFlagsPage", () => {
  beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }));

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("lists who sees each flag, and the kept rule of the ones that are off", async () => {
    stubApi();
    render(<FeatureFlagsPage />);
    const rows = await table();
    expect(rows.getByText("25% dos usuários")).toBeTruthy();
    expect(rows.getByText("2 usuários escolhidos")).toBeTruthy();
    expect(rows.getByText("Ao ligar: todos os usuários")).toBeTruthy();
    expect(screen.getByText("3 feature flags, 2 ligadas")).toBeTruthy();
  });

  it("says when there are no flags yet", async () => {
    stubApi([]);
    render(<FeatureFlagsPage />);
    expect(await screen.findByText("Nenhuma feature flag criada")).toBeTruthy();
  });

  it("explains a missing permission, without a retry", async () => {
    stubApi(FLAGS, { "GET /api/admin/feature-flags": () => problem(403, "auth.forbidden") });
    render(<FeatureFlagsPage />);
    expect(await screen.findByText("Você não tem acesso às feature flags")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Tentar novamente" })).toBeNull();
  });

  it("offers a retry when the list fails", async () => {
    let failing = true;
    stubApi(FLAGS, { "GET /api/admin/feature-flags": () => (failing ? problem(500, "internal.error") : json(FLAGS)) });
    render(<FeatureFlagsPage />);
    const retry = await screen.findByRole("button", { name: "Tentar novamente" });
    failing = false;
    fireEvent.click(retry);
    expect(await flagSwitch("DRIVER_CHAT")).toBeTruthy();
  });

  it("turns off at once, keeping the rule, and undoes it", async () => {
    const { puts } = stubApi();
    render(<FeatureFlagsPage />);
    fireEvent.click(await flagSwitch("DRIVER_CHAT"));
    fireEvent.click(await screen.findByRole("button", { name: "Desfazer" }));
    await waitFor(() => expect(screen.queryByRole("button", { name: "Desfazer" })).toBeNull());
    expect(puts).toEqual([
      { url: "/api/admin/feature-flags/DRIVER_CHAT", body: { enabled: false, percentage: 25 } },
      { url: "/api/admin/feature-flags/DRIVER_CHAT", body: { enabled: true, percentage: 25 } },
    ]);
    expect((await flagSwitch("DRIVER_CHAT")).getAttribute("aria-checked")).toBe("true");
  });

  it("blocks the list while a change is being saved", async () => {
    let answer: (response: Response) => void = () => {};
    const { puts } = stubApi(FLAGS, {
      "PUT /api/admin/feature-flags/DRIVER_CHAT": () => new Promise<Response>((resolve) => (answer = resolve)),
    });
    render(<FeatureFlagsPage />);
    fireEvent.click(await flagSwitch("DRIVER_CHAT"));

    const edit = (await table()).getByRole("button", { name: "Editar DRIVER_CHAT" }) as HTMLButtonElement;
    await waitFor(() => expect(puts).toHaveLength(1));
    expect(edit.disabled).toBe(true);
    expect(((await flagSwitch("ABSENCE_NOTICE")) as HTMLButtonElement).disabled).toBe(true);

    await act(async () => answer(json({ ...FLAGS[0], enabled: false })));
    expect(edit.disabled).toBe(false);
    expect((await flagSwitch("DRIVER_CHAT")).getAttribute("aria-checked")).toBe("false");
  });

  it("keeps the flag as it was when turning off fails", async () => {
    stubApi(FLAGS, { "PUT /api/admin/feature-flags/DRIVER_CHAT": () => problem(403, "auth.forbidden") });
    render(<FeatureFlagsPage />);
    fireEvent.click(await flagSwitch("DRIVER_CHAT"));
    expect(await screen.findByText("Você não tem permissão para alterar feature flags.")).toBeTruthy();
    expect((await flagSwitch("DRIVER_CHAT")).getAttribute("aria-checked")).toBe("true");
  });

  it("confirms before turning on", async () => {
    const { puts } = stubApi();
    render(<FeatureFlagsPage />);
    fireEvent.click(await flagSwitch("ABSENCE_NOTICE"));
    expect(await screen.findByText("Vale para todos de uma vez")).toBeTruthy();
    expect(puts).toHaveLength(0);
    fireEvent.click(await screen.findByRole("button", { name: "Ligar" }));
    expect(await screen.findByText(/^ABSENCE_NOTICE ligada\./)).toBeTruthy();
    expect(puts[0].body).toEqual({ enabled: true });
  });

  it("changes the percentage in the panel", async () => {
    const { puts } = stubApi();
    render(<FeatureFlagsPage />);
    const panel = await openPanel("DRIVER_CHAT");
    const field = panel.getByRole("textbox", { name: /Percentual, de 1 a 100/ });

    fireEvent.change(field, { target: { value: "0" } });
    fireEvent.click(panel.getByRole("button", { name: "Salvar" }));
    expect(panel.getByRole("alert").textContent).toBe("O percentual de liberação deve ser de 1 a 100.");
    expect(puts).toHaveLength(0);

    fireEvent.change(field, { target: { value: "50" } });
    fireEvent.click(panel.getByRole("button", { name: "Salvar" }));
    expect(await screen.findByText(/^DRIVER_CHAT salva\./)).toBeTruthy();
    expect(puts[0].body).toEqual({ enabled: true, percentage: 50 });
    expect(screen.queryByRole("dialog", { name: "Editar feature flag" })).toBeNull();
    expect((await table()).getByText("50% dos usuários")).toBeTruthy();
  });

  it("confirms before the panel releases a flag to everyone", async () => {
    const { puts } = stubApi();
    render(<FeatureFlagsPage />);
    const panel = await openPanel("DRIVER_CHAT");
    fireEvent.click(panel.getByRole("radio", { name: "Todos os usuários" }));
    fireEvent.click(panel.getByRole("button", { name: "Salvar" }));
    const confirmation = () => screen.queryByRole("dialog", { name: "Liberar DRIVER_CHAT para todos?" });
    expect(confirmation()).toBeTruthy();

    // O Esc fecha só a confirmação: o painel continua aberto, com o rascunho.
    fireEvent.keyDown(document, { key: "Escape" });
    expect(confirmation()).toBeNull();
    expect((panel.getByRole("radio", { name: "Todos os usuários" }) as HTMLInputElement).checked).toBe(true);
    expect(puts).toHaveLength(0);

    fireEvent.click(panel.getByRole("button", { name: "Salvar" }));
    fireEvent.click(await screen.findByRole("button", { name: "Liberar para todos" }));
    expect(await screen.findByText(/^DRIVER_CHAT salva\./)).toBeTruthy();
    expect(puts.map(({ body }) => body)).toEqual([{ enabled: true }]);
  });

  describe("when another admin changed the flag after the page loaded", () => {
    async function openStalePage(change: Partial<FeatureFlagSetting>, name: string) {
      let flags = FLAGS;
      const api = stubApi(FLAGS, { "GET /api/admin/feature-flags": () => json(flags) });
      render(<FeatureFlagsPage />);
      await table();
      flags = FLAGS.map((flag) => (flag.name === name ? { ...flag, ...change } : flag));
      return api;
    }

    it("confirms turning on with the current rule", async () => {
      const { puts } = await openStalePage({ userTokens: ["ana", "bruno"] }, "ABSENCE_NOTICE");
      fireEvent.click(await flagSwitch("ABSENCE_NOTICE"));
      expect(await screen.findByText("A funcionalidade vai aparecer para 2 usuários escolhidos.")).toBeTruthy();
      expect(screen.queryByText("Vale para todos de uma vez")).toBeNull();
      fireEvent.click(await screen.findByRole("button", { name: "Ligar" }));
      await waitFor(() => expect(puts[0]?.body).toEqual({ enabled: true, userTokens: ["ana", "bruno"] }));
    });

    it("turns off keeping the current rule", async () => {
      const { puts } = await openStalePage({ percentage: 5 }, "DRIVER_CHAT");
      fireEvent.click(await flagSwitch("DRIVER_CHAT"));
      await waitFor(() => expect(puts[0]?.body).toEqual({ enabled: false, percentage: 5 }));
      expect(await screen.findByRole("button", { name: "Desfazer" })).toBeTruthy();
    });

    it("opens the panel with the current rule", async () => {
      await openStalePage({ percentage: 5 }, "DRIVER_CHAT");
      const panel = await openPanel("DRIVER_CHAT");
      expect((panel.getByRole("textbox", { name: /Percentual, de 1 a 100/ }) as HTMLInputElement).value).toBe("5");
    });

    it("only refreshes the list when the flag is already as asked", async () => {
      const { puts } = await openStalePage({ enabled: true }, "ABSENCE_NOTICE");
      fireEvent.click(await flagSwitch("ABSENCE_NOTICE"));
      expect(await screen.findByText(/^ABSENCE_NOTICE já tinha mudado/)).toBeTruthy();
      expect((await flagSwitch("ABSENCE_NOTICE")).getAttribute("aria-checked")).toBe("true");
      expect(puts).toHaveLength(0);
    });
  });

  it("changes nothing when the current rule cannot be read", async () => {
    let failing = false;
    const { puts } = stubApi(FLAGS, {
      "GET /api/admin/feature-flags": () => (failing ? problem(500, "internal.error") : json(FLAGS)),
    });
    render(<FeatureFlagsPage />);
    const turnedOff = await flagSwitch("ABSENCE_NOTICE");
    failing = true;
    fireEvent.click(turnedOff);
    expect(await screen.findByText("Não foi possível carregar as feature flags.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Ligar" })).toBeNull();
    expect(puts).toHaveLength(0);
  });

  it("closes without saving", async () => {
    const { puts } = stubApi();
    render(<FeatureFlagsPage />);
    const panel = await openPanel("DRIVER_CHAT");
    fireEvent.click(panel.getByRole("radio", { name: "Todos os usuários" }));
    fireEvent.click(panel.getByRole("button", { name: "Cancelar" }));
    expect(screen.queryByRole("dialog", { name: "Editar feature flag" })).toBeNull();
    expect(puts).toHaveLength(0);
  });

  it("keeps the panel open with the error when saving fails", async () => {
    stubApi(FLAGS, { "PUT /api/admin/feature-flags/DRIVER_CHAT": () => problem(404, "feature_flag.not_found") });
    render(<FeatureFlagsPage />);
    const panel = await openPanel("DRIVER_CHAT");
    fireEvent.click(panel.getByRole("button", { name: "Salvar" }));
    expect((await panel.findByRole("alert")).textContent).toContain("não existe mais");
  });

  it("names the chosen users, adds one from the search and removes one that is gone", async () => {
    const { puts, fetchMock } = stubApi();
    render(<FeatureFlagsPage />);
    const panel = await openPanel("CONTRACT_RENEWAL");
    expect(await panel.findByText("Ana Souza")).toBeTruthy();
    expect(await panel.findByText("Usuário não encontrado")).toBeTruthy();
    expect(panel.getByText("Token gone")).toBeTruthy();

    fireEvent.change(panel.getByRole("textbox", { name: "Adicionar usuário" }), { target: { value: "br" } });
    await act(async () => vi.advanceTimersByTime(400));
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/admin/users/search",
      expect.objectContaining({ method: "POST", body: JSON.stringify({ page: 0, size: 8, q: "br" }) }),
    );
    // Ana já está na lista: só o Bruno aparece para adicionar.
    fireEvent.click(await panel.findByRole("button", { name: /Bruno Teixeira/ }));
    expect(panel.getByText("3 de 100 usuários")).toBeTruthy();

    fireEvent.click(panel.getByRole("button", { name: "Remover gone" }));
    fireEvent.click(panel.getByRole("button", { name: "Salvar" }));
    await waitFor(() => expect(puts[0]?.body).toEqual({ enabled: true, userTokens: ["ana", "bruno"] }));
  });

  it("does not save an empty list", async () => {
    const { puts } = stubApi();
    render(<FeatureFlagsPage />);
    const panel = await openPanel("ABSENCE_NOTICE");
    fireEvent.click(panel.getByRole("radio", { name: "Só os usuários escolhidos" }));
    fireEvent.click(panel.getByRole("button", { name: "Salvar" }));
    expect(panel.getByRole("alert").textContent).toContain("Escolha ao menos um usuário.");
    expect(puts).toHaveLength(0);
  });

  it("stops at 100 users", async () => {
    const userTokens = Array.from({ length: 100 }, (_, index) => `u${index}`);
    stubApi([{ name: "DRIVER_CHAT", enabled: true, percentage: null, userTokens }]);
    render(<FeatureFlagsPage />);
    const panel = await openPanel("DRIVER_CHAT");
    expect((panel.getByRole("textbox", { name: "Adicionar usuário" }) as HTMLInputElement).disabled).toBe(true);
    expect(panel.getByText(/O limite de 100 usuários foi atingido/)).toBeTruthy();
    expect(await panel.findAllByText("Usuário não encontrado")).toHaveLength(100);
  });
});
