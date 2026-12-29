import { ApiErrorCodes, type ApiProblem } from "@/lib/admin/api-problem";
import { formatDate } from "@/lib/admin/driver-compliance/format";
import type { Permission } from "@/lib/admin/permissions";
import { interpolate, t } from "@/lib/l10n";

import { contractProblemMessage } from "./messages";
import { situationOf } from "./situation";
import type { Contract, ContractSituation, ContractStatusChange } from "./types";
import {
  contractDocumentRetryUrl,
  contractRestoreUrl,
  contractSignatureRetryUrl,
  contractUrl,
} from "./urls";

const texts = t("admin").contracts.actions;

/** As mudanças de status pelo `PATCH` (`ContractTransitionPolicy`). */
export type StatusAction = "cancel" | "activate" | "suspend" | "reactivate" | "end" | "terminate";

/** O que aparece em "Mais ações", além de "Copiar nº do contrato". */
export type MenuAction = StatusAction | "delete";

/** Toda ação que muda o contrato; só "Gerar documento de novo" não confirma (design D12). */
export type ContractAction = MenuAction | "sendForSignature" | "retryDocument";

export type ConfirmedAction = Exclude<ContractAction, "retryDocument">;

export const STATUS_TARGET: Record<StatusAction, ContractStatusChange> = {
  cancel: "CANCELLED",
  activate: "ACTIVE",
  suspend: "SUSPENDED",
  reactivate: "ACTIVE",
  end: "ENDED",
  terminate: "TERMINATED",
};

/** A permissão que a API exige em cada ação. */
export function actionPermission(action: ContractAction): Permission {
  return action === "delete" ? "delete_contract" : "update_contract";
}

export type MenuItem = {
  action: MenuAction;
  label: string;
  /** Com o item bloqueado, o motivo. */
  description: string;
  disabled: boolean;
};

function item(action: MenuAction, description: string, disabled = false): MenuItem {
  return { action, label: texts.items[action], description, disabled };
}

/** Já foi para a Autentique: tem `sentAt` ou uma parte na vez. */
function sentForSignature(contract: Contract): boolean {
  const signature = contract.signature;
  if (!signature) return false;
  if (signature.sentAt) return true;
  return signature.status !== "NOT_SENT" && signature.status !== "SEND_FAILED";
}

/**
 * O envio foi pedido: na fila, enviado ou com falha (o back mantém o
 * `sendRequested` depois de `SEND_FAILED`). É a regra do 409 `cancel_first`
 * no `DELETE`.
 */
function sendRequested(contract: Contract): boolean {
  return sentForSignature(contract) || contract.signature?.sendRequested === true;
}

function deleteItem(contract: Contract): MenuItem {
  const descriptions = texts.descriptions;
  switch (contract.status) {
    case "AWAITING_SIGNATURES":
      if (sentForSignature(contract)) return item("delete", descriptions.deleteAfterSend, true);
      if (sendRequested(contract)) return item("delete", descriptions.deleteAfterSendRequest, true);
      return item("delete", descriptions.delete);
    case "SIGNED":
      return item("delete", descriptions.deleteSigned, true);
    case "ACTIVE":
    case "SUSPENDED":
      return item("delete", descriptions.deleteActive, true);
    default:
      return item("delete", descriptions.delete);
  }
}

/** Os itens de "Mais ações" para o status do contrato (design D12). */
export function contractMenu(contract: Contract): MenuItem[] {
  const descriptions = texts.descriptions;
  switch (contract.status) {
    case "AWAITING_SIGNATURES": {
      const cancel = item("cancel", sendRequested(contract) ? descriptions.cancelSigning : descriptions.cancel);
      return [cancel, deleteItem(contract)];
    }
    case "SIGNED":
      return [item("activate", descriptions.activate), item("cancel", descriptions.cancel), deleteItem(contract)];
    case "ACTIVE":
      return [
        item("suspend", descriptions.suspend),
        item("end", descriptions.end),
        item("terminate", descriptions.terminate),
        deleteItem(contract),
      ];
    case "SUSPENDED":
      return [
        item("reactivate", descriptions.reactivate),
        item("end", descriptions.end),
        item("terminate", descriptions.terminate),
        deleteItem(contract),
      ];
    default:
      return [deleteItem(contract)];
  }
}

export type Confirmation = {
  title: string;
  body: string;
  confirmLabel: string;
  tone: "danger" | "brand";
  /** O aviso amarelo do diálogo; `null` sem aviso. */
  warning: { title: string; body: string } | null;
};

const DANGER = new Set<ConfirmedAction>(["cancel", "delete", "suspend", "end", "terminate"]);

/** O diálogo de cada ação (design D12). Cancelar um assinado não fala da Autentique. */
export function confirmationFor(action: ConfirmedAction, contract: Contract): Confirmation {
  const key = action === "cancel" && contract.status === "SIGNED" ? "cancelSigned" : action;
  const text = texts.confirm[key];
  const body = interpolate(text.body, { startsOn: formatDate(contract.startsOn) });
  return {
    title: text.title,
    body,
    confirmLabel: text.confirm,
    tone: DANGER.has(action) ? "danger" : "brand",
    // Colocar em vigor é provisório: existe até o job de ativação na data de início (fase 8 do back).
    warning: action === "activate" ? texts.confirm.activateWarning : null,
  };
}

export type ActionRequest = { url: string; init: RequestInit };

function isStatusAction(action: ContractAction): action is StatusAction {
  return action in STATUS_TARGET;
}

/** A chamada de cada ação pelos proxies do painel. */
export function actionRequest(action: ContractAction, token: string): ActionRequest {
  if (isStatusAction(action)) {
    return {
      url: contractUrl(token),
      init: { method: "PATCH", body: JSON.stringify({ status: STATUS_TARGET[action] }) },
    };
  }
  switch (action) {
    case "delete":
      return { url: contractUrl(token), init: { method: "DELETE" } };
    case "sendForSignature":
      return { url: contractSignatureRetryUrl(token), init: { method: "POST" } };
    case "retryDocument":
      return { url: contractDocumentRetryUrl(token), init: { method: "POST" } };
  }
}

/** "Desfazer" depois de excluir. */
export function restoreRequest(token: string): ActionRequest {
  return { url: contractRestoreUrl(token), init: { method: "POST" } };
}

/**
 * O que um erro da API quer dizer para a tela:
 * - `alreadySigned`: o cancelar chegou tarde; o diálogo fica só com "Fechar" e a página acompanha;
 * - `providerUnavailable`: nada mudou; o botão vira "Tentar de novo";
 * - `signingDisabled`: o diálogo fecha e a faixa troca (design D16);
 * - `message`: o texto do `code`; `reload` quando o contrato mudou desde a leitura.
 */
export type ActionFailure =
  | { kind: "alreadySigned"; message: string }
  | { kind: "providerUnavailable"; message: string }
  | { kind: "signingDisabled" }
  | { kind: "message"; message: string; reload: boolean };

/** Os 409 que dizem que o contrato já não está como a tela mostra. */
const STALE = new Set<string>([
  ApiErrorCodes.CONTRACT_DOCUMENT_ALREADY_READY,
  ApiErrorCodes.CONTRACT_DOCUMENT_RENDER_IN_PROGRESS,
  ApiErrorCodes.CONTRACT_SIGNATURE_ALREADY_SENT,
  ApiErrorCodes.CONTRACT_SIGNATURE_SEND_IN_PROGRESS,
  ApiErrorCodes.CONTRACT_SIGNATURE_NOT_AWAITING,
  ApiErrorCodes.CONTRACT_SIGNATURE_CANCEL_FIRST,
  ApiErrorCodes.CONTRACT_STATUS_INVALID_TRANSITION,
  ApiErrorCodes.CONTRACT_DOCUMENT_NOT_READY,
]);

export function actionFailure(problem: ApiProblem): ActionFailure {
  switch (problem.code) {
    case ApiErrorCodes.CONTRACT_SIGNATURE_ALREADY_SIGNED:
      return { kind: "alreadySigned", message: contractProblemMessage(problem) };
    case ApiErrorCodes.CONTRACT_SIGNATURE_PROVIDER_UNAVAILABLE:
      return { kind: "providerUnavailable", message: contractProblemMessage(problem) };
    case ApiErrorCodes.CONTRACT_SIGNATURE_DISABLED:
      return { kind: "signingDisabled" };
    default:
      return {
        kind: "message",
        message: contractProblemMessage(problem),
        reload: problem.code !== null && STALE.has(problem.code),
      };
  }
}

/** Quanto tempo a página acompanha depois de um 202 ou do `already_signed` (design D8). */
export const FOLLOW_FOR_MS = 2 * 60 * 1000;

/** A página acompanha um contrato até o status mudar ou o tempo acabar. */
export type Follow = { situation: ContractSituation; until: number };

export function startFollowing(contract: Contract, nowMs: number): Follow {
  return { situation: situationOf(contract), until: nowMs + FOLLOW_FOR_MS };
}

/** Ainda no mesmo status de quando a ação respondeu: a página segue acompanhando. */
export function isFollowing(follow: Follow | null, contract: Contract): follow is Follow {
  return follow !== null && situationOf(contract) === follow.situation;
}

/** Passaram os 2 minutos: a página para de acompanhar. */
export function followExpired(follow: Follow, nowMs: number): boolean {
  return nowMs >= follow.until;
}
