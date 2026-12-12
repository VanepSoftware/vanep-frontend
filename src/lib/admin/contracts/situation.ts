import type { ChipTone } from "@/lib/admin/driver-compliance/tone";
import { t } from "@/lib/l10n";

import type { Contract, ContractSituation } from "./types";

const labels = t("admin").contracts.situations;

export type SituationGroup = "inProgress" | "signed" | "closed";

/** Os grupos do painel de filtros, na ordem do canvas (design D3). */
export const SITUATION_GROUPS: ReadonlyArray<{ group: SituationGroup; situations: readonly ContractSituation[] }> = [
  {
    group: "inProgress",
    situations: [
      "GENERATING_DOCUMENT",
      "DOCUMENT_FAILED",
      "AWAITING_SEND",
      "SEND_FAILED",
      "AWAITING_CLIENT",
      "AWAITING_DRIVER",
      "FINISHING",
      "AWAITING_SIGNATURES",
    ],
  },
  { group: "signed", situations: ["SIGNED", "ACTIVE", "SUSPENDED"] },
  { group: "closed", situations: ["ENDED", "TERMINATED", "CANCELLED", "SUPERSEDED"] },
];

/** Todos os status, na ordem do painel. */
export const SITUATIONS: readonly ContractSituation[] = SITUATION_GROUPS.flatMap((group) => group.situations);

const KNOWN = new Set<string>(SITUATIONS);

export function isContractSituation(value: unknown): value is ContractSituation {
  return typeof value === "string" && KNOWN.has(value);
}

/**
 * O status pela regra do design D3, a mesma do `ContractSituation.deriveFrom`
 * do back. Só vale quando a API manda um `situation` que o front não conhece.
 */
export function computeSituation(contract: Contract): ContractSituation {
  if (contract.status !== "AWAITING_SIGNATURES") return contract.status;

  const { document, signature } = contract;
  if (!document) return "AWAITING_SIGNATURES";
  if (document.status === "PENDING") return "GENERATING_DOCUMENT";
  if (document.status === "FAILED") return "DOCUMENT_FAILED";

  switch (signature?.status ?? "NOT_SENT") {
    case "NOT_SENT":
      return "AWAITING_SEND";
    case "SEND_FAILED":
      return "SEND_FAILED";
    case "AWAITING_CLIENT":
      return "AWAITING_CLIENT";
    case "AWAITING_DRIVER":
      return "AWAITING_DRIVER";
    case "FINISHING":
    // `SIGNED` com o contrato ainda aguardando: as duas partes assinaram e falta finalizar.
    case "SIGNED":
      return "FINISHING";
    // O back só manda `CANCELLED` com o contrato cancelado (`SignatureStatus.deriveFrom`).
    case "CANCELLED":
      return "AWAITING_SIGNATURES";
  }
}

/** O status de uma linha: o da API, ou o calculado se o front não conhece o valor. */
export function situationOf(contract: Contract): ContractSituation {
  return isContractSituation(contract.situation) ? contract.situation : computeSituation(contract);
}

export function situationLabel(situation: ContractSituation): string {
  return labels[situation];
}

/** Uma cor por momento do contrato: os status do mesmo momento repetem a cor. */
export function situationTone(situation: ContractSituation): ChipTone {
  switch (situation) {
    case "DOCUMENT_FAILED":
    case "SEND_FAILED":
      return "danger";
    case "GENERATING_DOCUMENT":
    case "AWAITING_SEND":
      return "info";
    case "AWAITING_SIGNATURES":
    case "AWAITING_CLIENT":
    case "AWAITING_DRIVER":
    case "FINISHING":
      return "brand";
    case "SIGNED":
    case "ACTIVE":
      return "success";
    case "SUSPENDED":
      return "warning";
    case "ENDED":
    case "TERMINATED":
    case "CANCELLED":
    case "SUPERSEDED":
      return "neutral";
  }
}

/** Aguardando uma das partes assinar. */
export function isAwaitingParty(situation: ContractSituation): boolean {
  return situation === "AWAITING_CLIENT" || situation === "AWAITING_DRIVER";
}

/**
 * "Precisam de ação" (design D4). Quem filtra a lista é o back; esta regra
 * serve à faixa da página e aos testes.
 */
export function needsAction(contract: Contract): boolean {
  const situation = situationOf(contract);
  if (situation === "DOCUMENT_FAILED" || situation === "SEND_FAILED") return true;
  if (!isAwaitingParty(situation)) return false;
  return Boolean(contract.signature?.deliveryFailedAt || contract.signature?.documentMissingAt);
}
