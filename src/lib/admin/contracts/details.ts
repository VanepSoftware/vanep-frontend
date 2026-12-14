import { formatInstantDate } from "@/lib/admin/driver-compliance/format";
import { interpolate, plural, t } from "@/lib/l10n";

import { formatEventDateTime } from "./format";
import { situationOf } from "./situation";
import type { Contract } from "./types";
import { contractPdfUrl, contractSignedPdfUrl } from "./urls";

const page = t("admin").contracts.page;
const docs = page.documents;

/** "Helena Costa e Fernanda Dias". */
export function contractTitle(contract: Contract): string {
  return interpolate(page.title, { client: contract.clientName, driver: contract.driverName });
}

/** "gerado no aceite da proposta em 02/12/2026", ou "criado pela equipe em …" sem documento. */
export function contractOrigin(contract: Contract): string {
  return contract.document
    ? interpolate(page.generatedOnAcceptance, { date: formatInstantDate(contract.document.generatedAt) })
    : interpolate(page.createdByTeam, { date: formatInstantDate(contract.createdAt) });
}

export function itemsSummary(contract: Contract): string {
  return plural(page.items.count, contract.items.length);
}

export type DocumentEntry = {
  key: "contract" | "signed";
  name: string;
  /** O porquê, quando não há arquivo. */
  detail: string;
  /** `null` quando o arquivo não existe. */
  href: string | null;
};

function contractPdf(contract: Contract, now: Date): DocumentEntry {
  const entry = { key: "contract" as const, name: docs.contract, href: null };
  const document = contract.document;
  if (!document) return { ...entry, detail: docs.none };
  switch (document.status) {
    case "PENDING":
      return { ...entry, detail: docs.generating };
    case "FAILED":
      return { ...entry, detail: docs.failed };
    case "READY":
      return {
        ...entry,
        detail: interpolate(docs.ready, {
          version: document.templateVersion,
          date: formatEventDateTime(document.generatedAt, now),
        }),
        href: contractPdfUrl(contract.token, document.pdfSha256),
      };
  }
}

function signedPdf(contract: Contract, now: Date): DocumentEntry {
  const entry = { key: "signed" as const, name: docs.signed, href: null };
  const signature = contract.signature;
  if (!contract.document) return { ...entry, detail: docs.none };
  if (contract.status === "CANCELLED") {
    const signedBeforeCancel = Boolean(signature?.clientSignedAt && signature?.driverSignedAt);
    return {
      ...entry,
      detail: signedBeforeCancel ? docs.signedCancelledAfterSigning : docs.signedCancelled,
    };
  }
  if (signature?.signedPdfSha256) {
    return {
      ...entry,
      detail: signature.finishedAt
        ? `${docs.signedReady} · ${formatEventDateTime(signature.finishedAt, now)}`
        : docs.signedReady,
      href: contractSignedPdfUrl(contract.token, signature.signedPdfSha256),
    };
  }
  if (situationOf(contract) === "FINISHING") return { ...entry, detail: docs.signedFinishing };
  return { ...entry, detail: docs.signedPending };
}

/** Os dois PDFs, com o link quando existem e o porquê quando não. */
export function contractDocuments(contract: Contract, now: Date): DocumentEntry[] {
  return [contractPdf(contract, now), signedPdf(contract, now)];
}

/**
 * Enquanto o contrato muda sem a equipe, a página lê de novo sozinha (design D8):
 * documento sendo gerado, envio na fila e finalização.
 */
export function changesOnItsOwn(contract: Contract): boolean {
  const situation = situationOf(contract);
  if (situation === "GENERATING_DOCUMENT" || situation === "FINISHING") return true;
  return situation === "AWAITING_SEND" && contract.signature?.sendRequested === true;
}
