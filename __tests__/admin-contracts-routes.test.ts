import { NextRequest, NextResponse } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/server/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/server/api")>();
  return {
    withMediaVersion: actual.withMediaVersion,
    proxyApiRequest: vi.fn(async () => NextResponse.json({ ok: true })),
    proxyBinaryDownload: vi.fn(async () => new NextResponse(null, { status: 200 })),
  };
});

import { GET as listContracts } from "@/app/api/admin/contracts/route";
import {
  DELETE as deleteContract,
  GET as getContract,
  PATCH as patchContract,
} from "@/app/api/admin/contracts/[token]/route";
import { POST as restoreContract } from "@/app/api/admin/contracts/[token]/restore/route";
import { GET as contractPdf } from "@/app/api/admin/contracts/[token]/document/route";
import { GET as signedPdf } from "@/app/api/admin/contracts/[token]/document/signed/route";
import { POST as retryDocument } from "@/app/api/admin/contracts/[token]/document/retry/route";
import { POST as retrySignature } from "@/app/api/admin/contracts/[token]/signature/retry/route";
import { proxyApiRequest, proxyBinaryDownload } from "@/lib/server/api";

const proxyMock = vi.mocked(proxyApiRequest);
const binaryMock = vi.mocked(proxyBinaryDownload);

const BASE = "http://localhost:3000/api/admin/contracts";
const ctx = (token: string) => ({ params: Promise.resolve({ token }) });

describe("admin contracts routes", () => {
  beforeEach(() => {
    proxyMock.mockClear();
    binaryMock.mockClear();
  });

  describe("list", () => {
    it("forwards every known filter, keeping repeated situations", async () => {
      const req = new NextRequest(
        `${BASE}?situation=AWAITING_CLIENT&situation=SIGNED&needsAction=true&q=helena&driver=drv-1` +
          `&updatedFrom=2026-12-01T03%3A00%3A00Z&documentStatus=FAILED&page=1&size=20&sort=updatedAt%2Casc`,
      );
      await listContracts(req);
      expect(proxyMock).toHaveBeenCalledWith(
        req,
        "/api/contracts?documentStatus=FAILED&situation=AWAITING_CLIENT&situation=SIGNED&needsAction=true" +
          "&q=helena&driver=drv-1&updatedFrom=2026-12-01T03%3A00%3A00Z&page=1&size=20&sort=updatedAt%2Casc",
      );
    });

    it("drops empty values and unknown parameters", async () => {
      const req = new NextRequest(`${BASE}?q=&driver=&foo=bar`);
      await listContracts(req);
      expect(proxyMock).toHaveBeenCalledWith(req, "/api/contracts");
    });

    it("encodes the search", async () => {
      const req = new NextRequest(`${BASE}?q=${encodeURIComponent("ana & cia")}`);
      await listContracts(req);
      expect(proxyMock).toHaveBeenCalledWith(req, "/api/contracts?q=ana+%26+cia");
    });
  });

  describe("contract", () => {
    it("reads the contract with the encoded token", async () => {
      const req = new NextRequest(`${BASE}/tok%201`);
      await getContract(req, ctx("tok 1"));
      expect(proxyMock).toHaveBeenCalledWith(req, "/api/contracts/tok%201");
    });

    it("changes the status with PATCH and the body as sent", async () => {
      const req = new NextRequest(`${BASE}/tok`, {
        method: "PATCH",
        body: JSON.stringify({ status: "SUSPENDED" }),
      });
      await patchContract(req, ctx("tok"));
      expect(proxyMock).toHaveBeenCalledWith(req, "/api/contracts/tok", {
        method: "PATCH",
        body: '{"status":"SUSPENDED"}',
      });
    });

    it("deletes with DELETE", async () => {
      const req = new NextRequest(`${BASE}/tok`, { method: "DELETE" });
      await deleteContract(req, ctx("tok"));
      expect(proxyMock).toHaveBeenCalledWith(req, "/api/contracts/tok", { method: "DELETE" });
    });

    it.each([
      ["restore", restoreContract, "/api/contracts/tok/restore"],
      ["document retry", retryDocument, "/api/contracts/tok/document/retry"],
      ["signature retry", retrySignature, "/api/contracts/tok/signature/retry"],
    ] as const)("posts the %s with no body", async (_name, handler, path) => {
      const req = new NextRequest(`${BASE}/tok/x`, { method: "POST" });
      await handler(req, ctx("tok"));
      expect(proxyMock).toHaveBeenCalledWith(req, path, { method: "POST" });
    });
  });

  describe("documents", () => {
    it.each([
      ["contract PDF", contractPdf, "/api/contracts/tok/document"],
      ["signed PDF", signedPdf, "/api/contracts/tok/document/signed"],
    ] as const)("downloads the %s keeping the version", async (_name, handler, path) => {
      const req = new NextRequest(`${BASE}/tok/document?v=sha-1`);
      await handler(req, ctx("tok"));
      expect(binaryMock).toHaveBeenCalledWith(req, `${path}?v=sha-1`);
    });

    it("downloads without a version when none was sent", async () => {
      const req = new NextRequest(`${BASE}/tok/document`);
      await contractPdf(req, ctx("tok"));
      expect(binaryMock).toHaveBeenCalledWith(req, "/api/contracts/tok/document");
    });
  });
});
