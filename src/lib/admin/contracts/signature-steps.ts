import { formatDate } from "@/lib/admin/driver-compliance/format";
import { interpolate, t } from "@/lib/l10n";

import { type Party, deliveryFailedOnTurn } from "./banner";
import { formatEventDateTime, formatTimeLeft, joinList } from "./format";
import { type RichText, richText } from "./rich-text";
import { situationOf } from "./situation";
import type { Contract, ContractDocument, ContractSignature, ContractSituation, IsoDateTime } from "./types";

const contracts = t("admin").contracts;
const steps = contracts.steps;
const reasons = contracts.reasons;
const signatureTexts = contracts.page.signature;

export type StepState = "done" | "current" | "failed" | "missed" | "pending";

export type StepKey = "document" | "send" | "client" | "driver" | "signed";

export type SignatureStep = {
  key: StepKey;
  state: StepState;
  title: string;
  detail: RichText;
  /** Uma nota dentro do passo: o e-mail não entregue (âmbar) ou um registro (cinza). */
  note?: { tone: "warning" | "neutral"; text: string };
  /** A nota do "Outro" na recusa, que só a equipe vê. */
  quote?: { label: string; text: string };
};

type Context = {
  contract: Contract;
  document: ContractDocument;
  signature: ContractSignature | null;
  situation: ContractSituation;
  now: Date;
};

/** Os estados que vêm depois da assinatura das duas partes. */
const AFTER_SIGNATURE = new Set<ContractSituation>(["SIGNED", "ACTIVE", "SUSPENDED", "ENDED", "TERMINATED", "SUPERSEDED"]);

function plain(text: string): RichText {
  return [{ text }];
}

function at(instant: IsoDateTime, now: Date): string {
  return formatEventDateTime(instant, now);
}

function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name;
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** "{quando} · {texto}", ou só o texto (com maiúscula) sem a hora. */
function withDate(instant: IsoDateTime | null | undefined, text: string, now: Date): string {
  return instant ? interpolate(steps.withDate, { date: at(instant, now), text }) : capitalize(text);
}

function documentStep({ document, situation, now }: Context): SignatureStep {
  const texts = steps.document;
  if (situation === "GENERATING_DOCUMENT") {
    return { key: "document", state: "current", title: texts.generating, detail: plain(texts.generatingDetail) };
  }
  if (situation === "DOCUMENT_FAILED" || document.status === "FAILED") {
    const parts = [
      document.failedAt ? interpolate(texts.failedAt, { date: at(document.failedAt, now) }) : null,
      document.failureCode
        ? interpolate(texts.failureReason, {
            reason: reasons.documentFailure[document.failureCode],
            code: document.failureCode,
          })
        : null,
    ].filter((part): part is string => part !== null);
    return {
      key: "document",
      state: "failed",
      title: texts.failed,
      detail: plain(parts.length > 0 ? parts.join(" · ") : texts.failedNoDetail),
    };
  }
  return {
    key: "document",
    state: "done",
    title: texts.done,
    detail: plain(
      interpolate(texts.doneDetail, { version: document.templateVersion, date: at(document.generatedAt, now) }),
    ),
  };
}

function sendStep({ contract, document, signature, situation, now }: Context): SignatureStep {
  const texts = steps.send;
  if (signature?.sentAt) {
    return {
      key: "send",
      state: "done",
      title: texts.done,
      detail: plain(interpolate(texts.doneDetail, { date: at(signature.sentAt, now) })),
    };
  }
  if (contract.status === "CANCELLED") {
    return { key: "send", state: "missed", title: texts.notSent, detail: plain(texts.cancelledDetail) };
  }
  if (document.status !== "READY") {
    return { key: "send", state: "pending", title: texts.pending, detail: plain(texts.pendingDetail) };
  }
  if (situation === "SEND_FAILED") {
    const code = signature?.sendFailureCode ?? "UNKNOWN";
    return {
      key: "send",
      state: "failed",
      title: texts.failed,
      detail: plain(interpolate(texts.failedDetail, { reason: reasons.sendFailure[code], code })),
    };
  }
  if (signature?.sendRequested) {
    return { key: "send", state: "current", title: texts.sending, detail: plain(texts.sendingDetail) };
  }
  return { key: "send", state: "missed", title: texts.notSent, detail: plain(texts.notSentDetail) };
}

function refusalStep(key: Party, title: string, name: string, context: Context): SignatureStep {
  const { signature, now } = context;
  const reason = reasons.refusal[signature?.refusalReason ?? "OTHER"];
  const cancelledAt = signature?.cancelledAt;
  const detail = cancelledAt
    ? interpolate(steps.party.refusedAtDetail, { name, date: at(cancelledAt, now), reason })
    : interpolate(steps.party.refusedDetail, { name, reason });
  const note = signature?.refusalNote?.trim();
  return {
    key,
    state: "failed",
    title,
    detail: plain(detail),
    ...(note
      ? { quote: { label: interpolate(steps.party.refusalNote, { name: firstName(name) }), text: `“${note}”` } }
      : {}),
  };
}

function waitingStep(key: Party, title: string, template: string, name: string, context: Context): SignatureStep {
  const { contract, signature, now } = context;
  const deadline = signature?.deadlineAt;
  const detail = deadline
    ? richText(template, { name, deadline: at(deadline, now), left: formatTimeLeft(deadline, now) }, ["deadline"])
    : plain(interpolate(steps.party.waitingNoDeadline, { name }));
  const deliveryFailedAt = signature?.deliveryFailedAt;
  return {
    key,
    state: "current",
    title,
    detail,
    ...(deliveryFailedAt && deliveryFailedOnTurn(contract) === key
      ? {
          note: {
            tone: "warning" as const,
            text: interpolate(steps.party.deliveryFailed, { name: firstName(name), date: at(deliveryFailedAt, now) }),
          },
        }
      : {}),
  };
}

function documentMissingStep(key: Party, missingAt: IsoDateTime, now: Date): SignatureStep {
  return {
    key,
    state: "failed",
    title: steps.party.documentMissing,
    detail: plain(interpolate(steps.party.documentMissingDetail, { date: at(missingAt, now) })),
  };
}

function clientStep(context: Context): SignatureStep {
  const { contract, signature, situation, now } = context;
  const texts = steps.client;
  const name = contract.clientName;
  if (signature?.clientSignedAt) {
    return {
      key: "client",
      state: "done",
      title: texts.done,
      detail: plain(interpolate(steps.party.signedDetail, { name, date: at(signature.clientSignedAt, now) })),
    };
  }
  if (signature?.cancelReason === "CLIENT_REFUSED") return refusalStep("client", texts.refused, name, context);
  if (situation === "AWAITING_CLIENT") {
    if (signature?.documentMissingAt) return documentMissingStep("client", signature.documentMissingAt, now);
    return waitingStep("client", texts.waiting, texts.waitingDetail, name, context);
  }
  if (contract.status === "CANCELLED") {
    return signature?.cancelReason === "SIGNATURE_EXPIRED" && signature.sentAt
      ? { key: "client", state: "missed", title: texts.expired, detail: plain(steps.party.expiredDetail) }
      : { key: "client", state: "missed", title: texts.cancelled, detail: plain(texts.cancelledDetail) };
  }
  return { key: "client", state: "pending", title: texts.pending, detail: plain(texts.pendingDetail) };
}

function driverStep(context: Context): SignatureStep {
  const { contract, signature, situation, now } = context;
  const texts = steps.driver;
  const name = contract.driverName;
  if (signature?.driverSignedAt) {
    return {
      key: "driver",
      state: "done",
      title: texts.done,
      detail: plain(interpolate(steps.party.signedDetail, { name, date: at(signature.driverSignedAt, now) })),
    };
  }
  if (signature?.cancelReason === "DRIVER_REFUSED") return refusalStep("driver", texts.refused, name, context);
  if (situation === "AWAITING_DRIVER") {
    if (signature?.documentMissingAt) return documentMissingStep("driver", signature.documentMissingAt, now);
    return waitingStep("driver", texts.waiting, texts.waitingDetail, name, context);
  }
  if (contract.status === "CANCELLED") {
    return signature?.cancelReason === "SIGNATURE_EXPIRED" && signature.clientSignedAt
      ? { key: "driver", state: "missed", title: texts.expired, detail: plain(steps.party.expiredDetail) }
      : { key: "driver", state: "missed", title: texts.cancelled, detail: plain(texts.cancelledDetail) };
  }
  return { key: "driver", state: "pending", title: texts.pending, detail: plain(texts.pendingDetail) };
}

function cancellationText(signature: ContractSignature | null): string {
  switch (signature?.cancelReason) {
    case "CLIENT_REFUSED":
    case "DRIVER_REFUSED":
      return steps.signed.cancelledRefused;
    case "SIGNATURE_EXPIRED":
      return steps.signed.cancelledExpired;
    default:
      return steps.signed.cancelledByTeam;
  }
}

function signedStep({ contract, signature, situation, now }: Context): SignatureStep {
  const texts = steps.signed;
  if (situation === "FINISHING") {
    return { key: "signed", state: "current", title: texts.finishing, detail: plain(texts.finishingDetail) };
  }
  if (AFTER_SIGNATURE.has(situation)) {
    return {
      key: "signed",
      state: "done",
      title: texts.done,
      detail: plain(
        signature?.finishedAt ? `${texts.doneDetail} · ${at(signature.finishedAt, now)}` : texts.doneDetail,
      ),
    };
  }
  if (contract.status === "CANCELLED" && signature?.cancelReason === "SLOT_TAKEN") {
    const students = joinList(contract.items.map((item) => item.dependentName));
    return {
      key: "signed",
      state: "failed",
      title: texts.slotTaken,
      detail: plain(withDate(signature.cancelledAt, interpolate(texts.slotTakenDetail, { students }), now)),
      note: { tone: "neutral", text: texts.slotTakenNote },
    };
  }
  if (contract.status === "CANCELLED") {
    return {
      key: "signed",
      state: "failed",
      title: texts.cancelled,
      detail: plain(withDate(signature?.cancelledAt, cancellationText(signature), now)),
    };
  }
  return { key: "signed", state: "pending", title: texts.pending, detail: plain(texts.pendingDetail) };
}

/**
 * Os 5 passos da assinatura (design D10). `null` no contrato criado pela
 * equipe, sem documento: ele não passa pela assinatura eletrônica.
 */
export function signatureSteps(contract: Contract, now: Date): SignatureStep[] | null {
  if (!contract.document) return null;
  const context: Context = {
    contract,
    document: contract.document,
    signature: contract.signature,
    situation: situationOf(contract),
    now,
  };
  return [documentStep(context), sendStep(context), clientStep(context), driverStep(context), signedStep(context)];
}

/** À direita do título "Assinatura": o começo do assinado e o fim do em vigor. */
export function signatureAside(contract: Contract): string | null {
  switch (contract.status) {
    case "SIGNED":
      return interpolate(signatureTexts.startsOn, { date: formatDate(contract.startsOn) });
    case "ACTIVE":
    case "SUSPENDED":
      return interpolate(signatureTexts.endsOn, { date: formatDate(contract.endsOn) });
    default:
      return null;
  }
}
