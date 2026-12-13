import { afterEach, describe, expect, it } from "vitest";

import { emptyApiProblem } from "@/lib/admin/api-problem";
import {
  FOLLOW_FOR_MS,
  actionFailure,
  actionRequest,
  confirmationFor,
  contractMenu,
  followExpired,
  isFollowing,
  restoreRequest,
  startFollowing,
} from "@/lib/admin/contracts/actions";
import {
  DELETED_CONTRACT_KEY,
  DELETED_NOTICE_MS,
  deletedContractSnapshot,
  dismissDeletedContract,
  storeDeletedContract,
  subscribeDeletedContract,
  takeDeletedContract,
} from "@/lib/admin/contracts/deleted-handoff";
import type { Contract } from "@/lib/admin/contracts/types";

import { contract, contractDocument, contractSignature, signedContract } from "./fixtures/contracts";

/** O menu como o canvas mostra: rótulo, descrição e se está bloqueado. */
function menuOf(value: Contract) {
  return contractMenu(value).map(({ label, description, disabled }) => [label, description, disabled]);
}

const notSent = contractSignature({ status: "NOT_SENT", sentAt: null, deadlineAt: null });

describe("contractMenu", () => {
  it("blocks deleting a contract already sent for signature", () => {
    expect(menuOf(contract())).toEqual([
      ["Cancelar contrato", "Avisa as partes e bloqueia a assinatura", false],
      ["Excluir contrato", "Cancele antes: ele já foi enviado para assinatura", true],
    ]);
  });

  it("lets delete only a contract whose send was never asked for, like the 409 cancel_first", () => {
    expect(menuOf(contract({ signature: notSent }))).toEqual([
      ["Cancelar contrato", "Avisa as partes", false],
      ["Excluir contrato", "Sai das listas e da busca; dá para desfazer logo em seguida", false],
    ]);
    expect(contractMenu(contract({ signature: null, document: contractDocument({ status: "FAILED" }) }))[1].disabled).toBe(
      false,
    );
    const requested = ["Excluir contrato", "Cancele antes: o envio para assinatura já foi pedido", true];
    expect(menuOf(contract({ signature: { ...notSent, sendRequested: true } }))[1]).toEqual(requested);
    const failed = contractSignature({ status: "SEND_FAILED", sentAt: null });
    expect(menuOf(contract({ signature: failed }))).toEqual([
      ["Cancelar contrato", "Avisa as partes e bloqueia a assinatura", false],
      requested,
    ]);
  });

  it("offers marking as signed only for a contract made by the team", () => {
    expect(contractMenu(contract({ document: null, signature: null })).map((item) => item.action)).toEqual([
      "markSigned",
      "cancel",
      "delete",
    ]);
  });

  it("offers activating or cancelling a signed contract", () => {
    expect(menuOf(signedContract())).toEqual([
      ["Colocar em vigor", "Libera o contrato para a rota a partir do início", false],
      ["Cancelar contrato", "Avisa as partes", false],
      ["Excluir contrato", "Cancele antes", true],
    ]);
  });

  it("offers suspending, ending and terminating an active contract", () => {
    expect(menuOf(signedContract({ status: "ACTIVE" }))).toEqual([
      ["Suspender contrato", "Pausa o contrato até ser reativado", false],
      ["Encerrar contrato", "Fim combinado do período", false],
      ["Rescindir contrato", "Fim antes do período", false],
      ["Excluir contrato", "Encerre ou rescinda antes", true],
    ]);
    expect(contractMenu(signedContract({ status: "SUSPENDED" })).map((item) => item.action)).toEqual([
      "reactivate",
      "end",
      "terminate",
      "delete",
    ]);
  });

  it.each(["CANCELLED", "ENDED", "TERMINATED", "SUPERSEDED"] as const)("only deletes a %s contract", (status) => {
    expect(menuOf(signedContract({ status }))).toEqual([
      ["Excluir contrato", "Sai das listas e da busca; dá para desfazer logo em seguida", false],
    ]);
  });
});

describe("confirmations and requests", () => {
  it("confirms each action with its own text and tone", () => {
    expect(confirmationFor("cancel", contract())).toMatchObject({
      title: "Cancelar este contrato?",
      confirmLabel: "Cancelar contrato",
      tone: "danger",
    });
    expect(confirmationFor("cancel", contract()).body).toContain("Autentique");
    expect(confirmationFor("cancel", signedContract()).body).not.toContain("Autentique");
    expect(confirmationFor("sendForSignature", contract())).toMatchObject({
      title: "Enviar para assinatura?",
      tone: "brand",
    });
    expect(confirmationFor("suspend", contract()).tone).toBe("danger");
    expect(confirmationFor("reactivate", contract()).confirmLabel).toBe("Reativar");
    expect(confirmationFor("activate", signedContract()).body).toBe(
      "O contrato passa a valer e entra na rota a partir de 01/02/2027.",
    );
    expect(confirmationFor("activate", signedContract()).warning).toMatchObject({ title: "Ação provisória" });
    expect(confirmationFor("activate", signedContract()).warning?.body).toContain("vai deixar de existir");
    expect(confirmationFor("suspend", contract()).warning).toBeNull();
  });

  it("calls the right route for each action", () => {
    expect(actionRequest("suspend", "c 1")).toEqual({
      url: "/api/admin/contracts/c%201",
      init: { method: "PATCH", body: '{"status":"SUSPENDED"}' },
    });
    expect(actionRequest("reactivate", "c1").init.body).toBe('{"status":"ACTIVE"}');
    expect(actionRequest("cancel", "c1").init.body).toBe('{"status":"CANCELLED"}');
    expect(actionRequest("markSigned", "c1").init.body).toBe('{"status":"SIGNED"}');
    expect(actionRequest("delete", "c1")).toEqual({ url: "/api/admin/contracts/c1", init: { method: "DELETE" } });
    expect(actionRequest("sendForSignature", "c1").url).toBe("/api/admin/contracts/c1/signature/retry");
    expect(actionRequest("retryDocument", "c1")).toEqual({
      url: "/api/admin/contracts/c1/document/retry",
      init: { method: "POST" },
    });
    expect(restoreRequest("c1")).toEqual({ url: "/api/admin/contracts/c1/restore", init: { method: "POST" } });
  });
});

describe("actionFailure", () => {
  const problem = (code: string | null, status = 409) => ({ ...emptyApiProblem(status), code });

  it("tells the cancel that arrived too late apart", () => {
    expect(actionFailure(problem("contract.signature.already_signed"))).toEqual({
      kind: "alreadySigned",
      message:
        "O contrato não foi cancelado porque as duas partes já assinaram. Ele será finalizado em até 1 minuto, e a página será atualizada automaticamente.",
    });
  });

  it("keeps the dialog for a retry when Autentique is down", () => {
    expect(actionFailure(problem("contract.signature.provider_unavailable", 503)).kind).toBe("providerUnavailable");
  });

  it("switches the banner when signing is disabled", () => {
    expect(actionFailure(problem("contract.signature.disabled"))).toEqual({ kind: "signingDisabled" });
  });

  it("reads the contract again when it changed since the page loaded", () => {
    expect(actionFailure(problem("contract.document.render_in_progress"))).toEqual({
      kind: "message",
      message: "O documento já está sendo gerado.",
      reload: true,
    });
    expect(actionFailure(problem("auth.forbidden", 403))).toEqual({
      kind: "message",
      message: "Você não tem permissão para realizar esta ação.",
      reload: false,
    });
    expect(actionFailure(problem(null, 500))).toMatchObject({ kind: "message", reload: false });
  });
});

describe("following the contract", () => {
  it("follows while the status stays the same, for 2 minutes", () => {
    const awaiting = contract();
    const follow = startFollowing(awaiting, 1_000);
    expect(follow).toEqual({ situation: "AWAITING_CLIENT", until: 1_000 + FOLLOW_FOR_MS });
    expect(isFollowing(follow, awaiting)).toBe(true);
    expect(isFollowing(follow, contract({ signature: contractSignature({ status: "FINISHING" }) }))).toBe(false);
    expect(isFollowing(null, awaiting)).toBe(false);
    expect(followExpired(follow, 1_000 + FOLLOW_FOR_MS - 1)).toBe(false);
    expect(followExpired(follow, 1_000 + FOLLOW_FOR_MS)).toBe(true);
  });
});

describe("deleted contract handoff", () => {
  const memory = () => {
    const values = new Map<string, string>();
    return {
      values,
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => void values.set(key, value),
      removeItem: (key: string) => void values.delete(key),
    };
  };

  afterEach(() => dismissDeletedContract());

  it("hands the deleted contract to the list once", () => {
    const storage = memory();
    const listener = { calls: 0 };
    const unsubscribe = subscribeDeletedContract(() => listener.calls++);

    storeDeletedContract(storage, contract({ token: "c1" }));
    expect(listener.calls).toBe(1);
    const expected = {
      token: "c1",
      clientName: "Camila Duarte",
      driverName: "Fernanda Dias",
      dismissAt: 1_000 + DELETED_NOTICE_MS,
    };
    expect(deletedContractSnapshot(storage, 1_000)).toEqual(expected);
    expect(storage.values.has(DELETED_CONTRACT_KEY)).toBe(false);
    // Outra renderização vê o mesmo aviso, sem voltar ao storage.
    expect(deletedContractSnapshot(storage, 2_000)).toBe(deletedContractSnapshot(storage, 3_000));

    dismissDeletedContract();
    expect(listener.calls).toBe(2);
    expect(deletedContractSnapshot(storage)).toBeNull();
    unsubscribe();
  });

  it("drops the notice 10 s after the list first reads it, even if the list comes back", () => {
    const storage = memory();
    storeDeletedContract(storage, contract({ token: "c1" }));

    expect(deletedContractSnapshot(storage, 1_000)?.token).toBe("c1");
    // A lista saiu e voltou antes dos 10 s: o prazo é o mesmo.
    expect(deletedContractSnapshot(storage, 6_000)?.dismissAt).toBe(1_000 + DELETED_NOTICE_MS);
    expect(deletedContractSnapshot(storage, 1_000 + DELETED_NOTICE_MS)).toBeNull();
  });

  it("discards a broken value", () => {
    const storage = memory();
    storage.setItem(DELETED_CONTRACT_KEY, "{not json");
    expect(takeDeletedContract(storage)).toBeNull();
    storage.setItem(DELETED_CONTRACT_KEY, JSON.stringify({ token: 1 }));
    expect(takeDeletedContract(storage)).toBeNull();
    expect(takeDeletedContract(storage)).toBeNull();
  });
});
