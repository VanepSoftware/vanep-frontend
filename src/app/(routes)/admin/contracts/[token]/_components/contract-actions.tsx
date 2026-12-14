"use client";

import { useState } from "react";

import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  type ConfirmedAction,
  type ContractAction,
  actionFailure,
  actionRequest,
  confirmationFor,
} from "@/lib/admin/contracts/actions";
import { storeDeletedContract } from "@/lib/admin/contracts/deleted-handoff";
import type { Contract } from "@/lib/admin/contracts/types";
import { ApiProblemError, fetchJson } from "@/lib/admin/fetch-json";
import { t } from "@/lib/l10n";

const contracts = t("admin").contracts;
const texts = contracts.actions;

export type ActionDone = {
  /** O aviso curto dos 202 ("Gerando o documento novamente…"). */
  notice?: string;
  /** A página acompanha o contrato até o status mudar (design D8). */
  follow?: boolean;
};

type ContractActionsCallbacks = {
  /** Deu certo, ou o contrato mudou desde a leitura: a página lê de novo o contrato e o contador. */
  onDone: (done: ActionDone) => void;
  /** O 409 `contract.signature.disabled` (design D16). */
  onSigningDisabled: () => void;
  /** O 204 da exclusão; o aviso com "Desfazer" já foi guardado para a lista. */
  onDeleted: () => void;
};

type DialogState = {
  action: ConfirmedAction;
  error: string | null;
  /** `closeOnly` depois do `already_signed`; `retry` depois do `provider_unavailable`. */
  mode: "confirm" | "closeOnly" | "retry";
};

/**
 * As ações do contrato (design D12): confirma, chama a API e traduz a resposta.
 * Devolve `open` para o menu e a faixa, o diálogo e o erro de "Gerar documento de novo".
 */
export function useContractActions(contract: Contract, callbacks: ContractActionsCallbacks) {
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(action: ContractAction) {
    const { url, init } = actionRequest(action, contract.token);
    setBusy(true);
    setError(null);
    try {
      await fetchJson(url, init);
      setDialog(null);
      if (action === "delete") {
        storeDeletedContract(sessionStorage, contract);
        callbacks.onDeleted();
      } else if (action === "retryDocument") {
        callbacks.onDone({ notice: texts.notices.retryDocument, follow: true });
      } else if (action === "sendForSignature") {
        callbacks.onDone({ notice: texts.notices.sendForSignature, follow: true });
      } else {
        callbacks.onDone({});
      }
    } catch (caught) {
      const failure =
        caught instanceof ApiProblemError
          ? actionFailure(caught.problem)
          : { kind: "message" as const, message: contracts.errors.generic, reload: false };
      switch (failure.kind) {
        case "signingDisabled":
          setDialog(null);
          callbacks.onSigningDisabled();
          break;
        case "alreadySigned":
          setDialog((current) => current && { ...current, mode: "closeOnly", error: failure.message });
          callbacks.onDone({ follow: true });
          break;
        case "providerUnavailable":
          setDialog((current) => current && { ...current, mode: "retry", error: failure.message });
          break;
        case "message":
          if (action === "retryDocument") setError(failure.message);
          else setDialog((current) => current && { ...current, error: failure.message });
          if (failure.reload) callbacks.onDone({});
          break;
      }
    } finally {
      setBusy(false);
    }
  }

  function open(action: ContractAction) {
    setError(null);
    if (action === "retryDocument") void run(action);
    else setDialog({ action, error: null, mode: "confirm" });
  }

  const confirmation = dialog ? confirmationFor(dialog.action, contract) : null;
  const element =
    dialog && confirmation ? (
      <ConfirmDialog
        open
        title={confirmation.title}
        description={confirmation.body}
        tone={confirmation.tone}
        warning={confirmation.warning}
        confirmLabel={dialog.mode === "retry" ? texts.confirm.retry : confirmation.confirmLabel}
        cancelLabel={dialog.mode === "closeOnly" ? texts.confirm.close : texts.confirm.back}
        confirmHidden={dialog.mode === "closeOnly"}
        busy={busy}
        error={dialog.error}
        onConfirm={() => void run(dialog.action)}
        onCancel={() => setDialog(null)}
      />
    ) : null;

  return { open, busy, element, error, clearError: () => setError(null) };
}
