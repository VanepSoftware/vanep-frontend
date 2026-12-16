import { describe, expect, it } from "vitest";

import {
  contractDocumentRetryUrl,
  contractPageHref,
  contractPdfUrl,
  contractRestoreUrl,
  contractSignatureRetryUrl,
  contractSignedPdfUrl,
  contractUrl,
  contractsUrl,
} from "@/lib/admin/contracts/urls";
import { parseSpringPage } from "@/lib/admin/spring-page";

describe("contract urls", () => {
  it("builds the list with or without a query", () => {
    expect(contractsUrl(new URLSearchParams())).toBe("/api/admin/contracts");
    expect(contractsUrl(new URLSearchParams([["situation", "SIGNED"], ["situation", "ACTIVE"]]))).toBe(
      "/api/admin/contracts?situation=SIGNED&situation=ACTIVE",
    );
  });

  it("encodes the token in every route", () => {
    expect(contractUrl("a/b")).toBe("/api/admin/contracts/a%2Fb");
    expect(contractRestoreUrl("a/b")).toBe("/api/admin/contracts/a%2Fb/restore");
    expect(contractDocumentRetryUrl("a/b")).toBe("/api/admin/contracts/a%2Fb/document/retry");
    expect(contractSignatureRetryUrl("a/b")).toBe("/api/admin/contracts/a%2Fb/signature/retry");
    expect(contractPageHref("a/b")).toBe("/admin/contracts/a%2Fb");
  });

  it("adds the file hash as the version of each PDF", () => {
    expect(contractPdfUrl("tok", "sha 1")).toBe("/api/admin/contracts/tok/document?v=sha%201");
    expect(contractPdfUrl("tok", null)).toBe("/api/admin/contracts/tok/document");
    expect(contractSignedPdfUrl("tok", "sha2")).toBe("/api/admin/contracts/tok/document/signed?v=sha2");
    expect(contractSignedPdfUrl("tok", null)).toBe("/api/admin/contracts/tok/document/signed");
  });
});

describe("parseSpringPage", () => {
  const content = [{ token: "c1" }];

  it("reads the Page serialized directly", () => {
    expect(parseSpringPage({ content, number: 3, totalPages: 4, totalElements: 70 })).toEqual({
      content,
      page: 3,
      totalPages: 4,
      totalElements: 70,
    });
  });

  it("reads the Page as a DTO", () => {
    expect(parseSpringPage({ content, page: { number: 0, totalPages: 1, totalElements: 1 } })).toEqual({
      content,
      page: 0,
      totalPages: 1,
      totalElements: 1,
    });
  });

  it("returns an empty page for a missing body", () => {
    expect(parseSpringPage(undefined)).toEqual({ content: [], page: 0, totalPages: 0, totalElements: 0 });
  });
});
