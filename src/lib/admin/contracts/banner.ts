import { interpolate, t } from "@/lib/l10n";

import { situationOf } from "./situation";
import type { Contract, ContractSignature } from "./types";

const texts = t("admin").contracts.banner;

export type BannerKind =
  | "documentFailed"
  | "sendFailed"
  | "signingDisabled"
  | "notSent"
  | "documentMissing"
  | "deliveryFailed";

export type BannerAction = "retryDocument" | "sendForSignature" | "cancel" | "viewDriver" | "viewClient";

export type Banner = {
  kind: BannerKind;
  tone: "danger" | "warning" | "neutral";
  /** `alert` quando algo quebrou; `status` quando é só um aviso. */
  role: "alert" | "status";
  title: string;
  body: string;
  /** Na ordem da tela; a primeira com `primary` é o botão cheio. */
  actions: ReadonlyArray<{ action: BannerAction; primary?: boolean }>;
};

export type Party = "client" | "driver";

/**
 * De quem é o e-mail não entregue (design D9): a coluna é uma só. A Autentique
 * manda ao responsável no envio e ao motorista depois da assinatura do responsável.
 */
export function deliveryFailedParty(signature: ContractSignature): Party | null {
  const { deliveryFailedAt, clientSignedAt } = signature;
  if (!deliveryFailedAt) return null;
  if (!clientSignedAt || new Date(deliveryFailedAt) < new Date(clientSignedAt)) return "client";
  return "driver";
}

/** A parte da vez, enquanto o contrato aguarda uma assinatura. */
export function partyOnTurn(contract: Contract): Party | null {
  switch (situationOf(contract)) {
    case "AWAITING_CLIENT":
      return "client";
    case "AWAITING_DRIVER":
      return "driver";
    default:
      return null;
  }
}

/** O e-mail não entregue de quem está na vez; um e-mail de quem já assinou não pede nada. */
export function deliveryFailedOnTurn(contract: Contract): Party | null {
  const party = contract.signature ? deliveryFailedParty(contract.signature) : null;
  return party && party === partyOnTurn(contract) ? party : null;
}

type BannerOptions = {
  /** O 409 `contract.signature.disabled` já apareceu nesta página (design D16). */
  signingDisabled: boolean;
};

/**
 * O texto e as ações da falha no envio (design D9). O back diz de quem é o
 * e-mail recusado; a faixa leva ao perfil de quem precisa corrigi-lo.
 */
function sendFailure(contract: Contract): Pick<Banner, "body" | "actions"> {
  const send = { action: "sendForSignature", primary: true } as const;
  switch (contract.signature?.sendFailureCode) {
    case "INVALID_CLIENT_EMAIL":
      return {
        body: interpolate(texts.sendFailed.invalidClientEmail, { name: contract.clientName }),
        actions: [send, { action: "viewClient" }],
      };
    case "INVALID_DRIVER_EMAIL":
      return {
        body: interpolate(texts.sendFailed.invalidDriverEmail, { name: contract.driverName }),
        actions: [send, { action: "viewDriver" }],
      };
    case "INVALID_SIGNER_EMAIL":
      return { body: texts.sendFailed.invalidEmail, actions: [send, { action: "viewClient" }, { action: "viewDriver" }] };
    default:
      return { body: texts.sendFailed.other, actions: [send] };
  }
}

/** A faixa do topo: no máximo uma, a primeira que valer na ordem do design D9. */
export function contractBanner(contract: Contract, { signingDisabled }: BannerOptions): Banner | null {
  const situation = situationOf(contract);
  const signature = contract.signature;

  if (situation === "DOCUMENT_FAILED") {
    return {
      kind: "documentFailed",
      tone: "danger",
      role: "alert",
      title: texts.documentFailed.title,
      body: texts.documentFailed.body,
      actions: [{ action: "retryDocument", primary: true }],
    };
  }
  if (situation === "SEND_FAILED") {
    return {
      kind: "sendFailed",
      tone: "danger",
      role: "alert",
      title: texts.sendFailed.title,
      ...sendFailure(contract),
    };
  }
  if (situation === "AWAITING_SEND" && !signature?.sendRequested && signingDisabled) {
    return {
      kind: "signingDisabled",
      tone: "neutral",
      role: "status",
      title: texts.signingDisabled.title,
      body: texts.signingDisabled.body,
      actions: [{ action: "sendForSignature", primary: true }],
    };
  }
  if (situation === "AWAITING_SEND" && !signature?.sendRequested) {
    return {
      kind: "notSent",
      tone: "warning",
      role: "status",
      title: texts.notSent.title,
      body: texts.notSent.body,
      actions: [{ action: "sendForSignature", primary: true }, { action: "cancel" }],
    };
  }
  if (partyOnTurn(contract) && signature?.documentMissingAt) {
    return {
      kind: "documentMissing",
      tone: "danger",
      role: "alert",
      title: texts.documentMissing.title,
      body: texts.documentMissing.body,
      actions: [{ action: "cancel" }],
    };
  }
  const party = deliveryFailedOnTurn(contract);
  if (party) {
    return {
      kind: "deliveryFailed",
      tone: "warning",
      role: "status",
      title: texts.deliveryFailed.title,
      body: interpolate(texts.deliveryFailed.body, {
        name: party === "client" ? contract.clientName : contract.driverName,
      }),
      actions: [{ action: party === "client" ? "viewClient" : "viewDriver" }],
    };
  }
  return null;
}
