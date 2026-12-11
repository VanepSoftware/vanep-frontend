// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { useContractActions } from "@/app/(routes)/admin/contracts/[token]/_components/contract-actions";
import { ContractMenu } from "@/app/(routes)/admin/contracts/[token]/_components/contract-menu";
import type { ContractAction } from "@/lib/admin/contracts/actions";
import { DELETED_CONTRACT_KEY } from "@/lib/admin/contracts/deleted-handoff";
import type { Contract } from "@/lib/admin/contracts/types";

import { contract, contractSignature, signedContract } from "./fixtures/contracts";

beforeAll(() => {
  // O `<dialog>` do happy-dom não abre sozinho.
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
    this.removeAttribute("open");
  };
});

function respond(status: number, body?: unknown) {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function Harness({ value, action, callbacks }: { value: Contract; action: ContractAction; callbacks: Callbacks }) {
  const actions = useContractActions(value, callbacks);
  return (
    <div>
      <button type="button" onClick={() => actions.open(action)}>
        abrir
      </button>
      {actions.error && <p role="status">{actions.error}</p>}
      {actions.element}
    </div>
  );
}

type Callbacks = Parameters<typeof useContractActions>[1];

function setup(action: ContractAction, value: Contract = contract(), response: Response = respond(200, {})) {
  const fetchMock = vi.fn(async () => response);
  vi.stubGlobal("fetch", fetchMock);
  const callbacks = { onDone: vi.fn(), onSigningDisabled: vi.fn(), onDeleted: vi.fn() };
  render(<Harness value={value} action={action} callbacks={callbacks} />);
  fireEvent.click(screen.getByRole("button", { name: "abrir" }));
  return { fetchMock, callbacks };
}

async function confirm(label: string) {
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: label }));
  });
}

describe("contract actions", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    sessionStorage.clear();
  });

  it("asks before suspending and reads the contract again after", async () => {
    const { fetchMock, callbacks } = setup("suspend", signedContract({ status: "ACTIVE" }));
    expect(screen.getByText("Suspender este contrato?")).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
    await confirm("Suspender");
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/admin/contracts/6937879e-2b1f-4c5a-9d3e-7f8a1b2c3d4e",
      expect.objectContaining({ method: "PATCH", body: '{"status":"SUSPENDED"}' }),
    );
    expect(callbacks.onDone).toHaveBeenCalledWith({});
    expect(screen.queryByText("Suspender este contrato?")).toBeNull();
  });

  it("warns that putting in force is provisional", () => {
    setup("activate", signedContract());
    expect(screen.getByText("O contrato passa a valer e entra na rota a partir de 01/02/2027.")).toBeTruthy();
    expect(screen.getByText("Ação provisória")).toBeTruthy();
    expect(screen.getByText(/Esta ação vai deixar de existir/)).toBeTruthy();
  });

  it("shows no warning in the other confirmations", () => {
    setup("suspend", signedContract({ status: "ACTIVE" }));
    expect(screen.queryByText("Ação provisória")).toBeNull();
  });

  it("leaves only Fechar when both parties already signed", async () => {
    const { callbacks } = setup(
      "cancel",
      contract(),
      respond(409, { status: 409, code: "contract.signature.already_signed" }),
    );
    await confirm("Cancelar contrato");
    expect(screen.getByRole("alert").textContent).toContain("as duas partes já assinaram");
    expect(screen.queryByRole("button", { name: "Cancelar contrato" })).toBeNull();
    expect(screen.getByRole("button", { name: "Fechar" })).toBeTruthy();
    expect(callbacks.onDone).toHaveBeenCalledWith({ follow: true });
  });

  it("offers to try again when Autentique is down", async () => {
    setup("cancel", contract(), respond(503, { status: 503, code: "contract.signature.provider_unavailable" }));
    await confirm("Cancelar contrato");
    expect(screen.getByRole("alert").textContent).toContain("Nenhuma alteração foi feita");
    expect(screen.getByRole("button", { name: "Tentar de novo" })).toBeTruthy();
  });

  it("closes the dialog and switches the banner when signing is disabled", async () => {
    const notSent = contract({ signature: contractSignature({ status: "NOT_SENT", sentAt: null }) });
    const { callbacks } = setup(
      "sendForSignature",
      notSent,
      respond(409, { status: 409, code: "contract.signature.disabled" }),
    );
    await confirm("Enviar para assinatura");
    expect(callbacks.onSigningDisabled).toHaveBeenCalled();
    expect(screen.queryByText("Enviar para assinatura?")).toBeNull();
  });

  it("follows the contract after the send is accepted", async () => {
    const { callbacks } = setup("sendForSignature", contract(), respond(202, {}));
    await confirm("Enviar para assinatura");
    expect(callbacks.onDone).toHaveBeenCalledWith({
      notice: "Enviando para assinatura. Isso leva alguns segundos.",
      follow: true,
    });
  });

  it("generates the document again without asking", async () => {
    const fetchMock = vi.fn(async () => respond(409, { status: 409, code: "contract.document.render_in_progress" }));
    vi.stubGlobal("fetch", fetchMock);
    const callbacks = { onDone: vi.fn(), onSigningDisabled: vi.fn(), onDeleted: vi.fn() };
    render(<Harness value={contract()} action="retryDocument" callbacks={callbacks} />);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "abrir" }));
    });
    expect(fetchMock).toHaveBeenCalledWith("/api/admin/contracts/6937879e-2b1f-4c5a-9d3e-7f8a1b2c3d4e/document/retry", expect.anything());
    expect(screen.getByRole("status").textContent).toBe("O documento já está sendo gerado.");
    expect(callbacks.onDone).toHaveBeenCalledWith({});
  });

  it("keeps an unknown error inside the dialog", async () => {
    setup("end", signedContract({ status: "ACTIVE" }), respond(403, { status: 403, code: "auth.forbidden" }));
    await confirm("Encerrar");
    expect(screen.getByRole("alert").textContent).toBe("Você não tem permissão para realizar esta ação.");
    expect(screen.getByText("Encerrar este contrato?")).toBeTruthy();
  });

  it("hands the deleted contract to the list", async () => {
    const cancelled = signedContract({ status: "CANCELLED", token: "c1" });
    const { callbacks } = setup("delete", cancelled, respond(204));
    await confirm("Excluir contrato");
    expect(callbacks.onDeleted).toHaveBeenCalled();
    expect(JSON.parse(sessionStorage.getItem(DELETED_CONTRACT_KEY)!)).toEqual({
      token: "c1",
      clientName: "Camila Duarte",
      driverName: "Fernanda Dias",
    });
  });
});

describe("ContractMenu", () => {
  afterEach(() => cleanup());

  it("lists the actions of the status and disables the blocked ones", async () => {
    const onAction = vi.fn();
    const onCopy = vi.fn();
    render(<ContractMenu contract={contract()} onAction={onAction} onCopy={onCopy} />);
    const trigger = screen.getByRole("button", { name: "Mais ações" });
    fireEvent.keyDown(trigger, { key: "ArrowDown" });

    const items = await screen.findAllByRole("menuitem");
    expect(items.map((item) => item.textContent)).toEqual([
      "Copiar nº do contrato",
      "Cancelar contratoAvisa as partes e bloqueia a assinatura",
      "Excluir contratoCancele antes: ele já foi enviado para assinatura",
    ]);
    expect(items[2].getAttribute("aria-disabled")).toBe("true");

    fireEvent.click(items[1]);
    expect(onAction).toHaveBeenCalledWith("cancel");
  });
});
