import { describe, expect, it } from "vitest";

import {
  FILTER_SITUATIONS,
  SITUATION_GROUPS,
  computeSituation,
  isContractSituation,
  isFilterSituation,
  needsAction,
  situationLabel,
  situationOf,
  situationTone,
} from "@/lib/admin/contracts/situation";
import type { ContractSituation, SignatureStatus } from "@/lib/admin/contracts/types";

import { contract, contractDocument, contractSignature, signedContract } from "./fixtures/contracts";

describe("computeSituation", () => {
  it.each(["CANCELLED", "SUPERSEDED", "ENDED", "TERMINATED", "SUSPENDED", "ACTIVE", "SIGNED"] as const)(
    "keeps the contract status %s",
    (status) => {
      expect(computeSituation(signedContract({ status }))).toBe(status);
    },
  );

  it("is awaiting signatures for a contract made by the team, with no document", () => {
    expect(computeSituation(contract({ document: null, signature: null }))).toBe("AWAITING_SIGNATURES");
  });

  it("follows the document before the signature", () => {
    const pending = contract({ document: contractDocument({ status: "PENDING", pdfSha256: null }) });
    const failed = contract({ document: contractDocument({ status: "FAILED", pdfSha256: null }) });
    expect(computeSituation(pending)).toBe("GENERATING_DOCUMENT");
    expect(computeSituation(failed)).toBe("DOCUMENT_FAILED");
  });

  it("is awaiting send without a signature block", () => {
    expect(computeSituation(contract({ signature: null }))).toBe("AWAITING_SEND");
  });

  it.each<[SignatureStatus, ContractSituation]>([
    ["NOT_SENT", "AWAITING_SEND"],
    ["SEND_FAILED", "SEND_FAILED"],
    ["AWAITING_CLIENT", "AWAITING_CLIENT"],
    ["AWAITING_DRIVER", "AWAITING_DRIVER"],
    ["FINISHING", "FINISHING"],
    ["SIGNED", "FINISHING"],
    ["CANCELLED", "AWAITING_SIGNATURES"],
  ])("maps the signature %s to %s", (status, expected) => {
    expect(computeSituation(contract({ signature: contractSignature({ status }) }))).toBe(expected);
  });

  it("does not turn an undelivered e-mail into a status", () => {
    const awaitingDriver = contract({
      signature: contractSignature({ status: "AWAITING_DRIVER", deliveryFailedAt: "2026-12-04T10:00:00Z" }),
    });
    expect(computeSituation(awaitingDriver)).toBe("AWAITING_DRIVER");
  });
});

describe("situationOf", () => {
  it("uses the API value", () => {
    expect(situationOf(contract({ situation: "SEND_FAILED" }))).toBe("SEND_FAILED");
  });

  it("computes it only when the API sends a value the front does not know", () => {
    const unknown = contract({ situation: "SOMETHING_NEW" as ContractSituation });
    expect(situationOf(unknown)).toBe("AWAITING_CLIENT");
  });
});

describe("situation labels and tones", () => {
  it("offers in the filter only the statuses a contract stays in", () => {
    expect(SITUATION_GROUPS.map((group) => group.group)).toEqual(["inProgress", "signed", "closed"]);
    expect(FILTER_SITUATIONS).toEqual([
      "AWAITING_SEND",
      "AWAITING_CLIENT",
      "AWAITING_DRIVER",
      "SIGNED",
      "ACTIVE",
      "SUSPENDED",
      "ENDED",
      "TERMINATED",
      "CANCELLED",
    ]);
  });

  it("still knows the statuses left out of the filter", () => {
    expect(isContractSituation("GENERATING_DOCUMENT")).toBe(true);
    expect(isFilterSituation("GENERATING_DOCUMENT")).toBe(false);
    expect(isFilterSituation("ACTIVE")).toBe(true);
    expect(isFilterSituation(null)).toBe(false);
  });

  it("knows only the listed statuses", () => {
    expect(isContractSituation("ACTIVE")).toBe(true);
    expect(isContractSituation("active")).toBe(false);
    expect(isContractSituation(null)).toBe(false);
  });

  it("labels each status", () => {
    expect(situationLabel("AWAITING_CLIENT")).toBe("Aguardando responsável");
    expect(situationLabel("ACTIVE")).toBe("Em vigor");
    expect(FILTER_SITUATIONS.every((situation) => situationLabel(situation).length > 0)).toBe(true);
  });

  it.each<[ContractSituation, string]>([
    ["DOCUMENT_FAILED", "danger"],
    ["SEND_FAILED", "danger"],
    ["GENERATING_DOCUMENT", "info"],
    ["AWAITING_SEND", "info"],
    ["AWAITING_SIGNATURES", "brand"],
    ["AWAITING_CLIENT", "brand"],
    ["AWAITING_DRIVER", "brand"],
    ["FINISHING", "brand"],
    ["SIGNED", "success"],
    ["ACTIVE", "success"],
    ["SUSPENDED", "warning"],
    ["ENDED", "neutral"],
    ["TERMINATED", "neutral"],
    ["CANCELLED", "neutral"],
    ["SUPERSEDED", "neutral"],
  ])("paints %s as %s", (situation, tone) => {
    expect(situationTone(situation)).toBe(tone);
  });
});

describe("needsAction", () => {
  it("is true for a failed document or send", () => {
    expect(needsAction(contract({ document: contractDocument({ status: "FAILED" }) }))).toBe(true);
    expect(needsAction(contract({ signature: contractSignature({ status: "SEND_FAILED" }) }))).toBe(true);
  });

  it("is true while awaiting a party with an undelivered e-mail or a missing document", () => {
    const delivery = contractSignature({ deliveryFailedAt: "2026-12-04T10:00:00Z" });
    const missing = contractSignature({ status: "AWAITING_DRIVER", documentMissingAt: "2026-12-04T10:00:00Z" });
    expect(needsAction(contract({ signature: delivery }))).toBe(true);
    expect(needsAction(contract({ signature: missing }))).toBe(true);
  });

  it("is false otherwise", () => {
    expect(needsAction(contract())).toBe(false);
    expect(needsAction(contract({ signature: contractSignature({ status: "NOT_SENT" }) }))).toBe(false);
    const finishing = contractSignature({ status: "FINISHING", deliveryFailedAt: "2026-12-04T10:00:00Z" });
    expect(needsAction(contract({ signature: finishing }))).toBe(false);
  });
});
