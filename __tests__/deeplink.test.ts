import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

import { GET } from "@/app/.well-known/apple-app-site-association/route";
import {
  appleAppSiteAssociation,
  appleTeamIdFromEnv,
  deeplinkTargetOf,
} from "@/lib/deeplink";

describe("deeplinkTargetOf", () => {
  it("shows the code of a family invite", () => {
    expect(deeplinkTargetOf(["convite", "ABCD2345EFGH"])).toEqual({
      kind: "familyInvite",
      code: "ABCD2345EFGH",
    });
  });

  it("hides a family invite code that is not a real code", () => {
    for (const code of ["ABC123", "abcd2345efgh", "ABCD2345EFG1", "ABCD2345EFGHJ", "<script>"]) {
      expect(deeplinkTargetOf(["convite", code])).toEqual({ kind: "familyInvite" });
    }
  });

  it("never shows a code on the assistant invite", () => {
    expect(deeplinkTargetOf(["convite-assistente"])).toEqual({ kind: "assistantInvite" });
    expect(deeplinkTargetOf(["convite-assistente", "invite-token-1"])).toEqual({
      kind: "assistantInvite",
    });
  });

  it("never exposes the token of other routes", () => {
    expect(deeplinkTargetOf(["conversas", "conv-1"])).toEqual({ kind: "conversation" });
    expect(deeplinkTargetOf(["solicitacoes", "req-1"])).toEqual({ kind: "serviceRequest" });
    expect(deeplinkTargetOf(["propostas", "prop-1"])).toEqual({ kind: "proposal" });
    expect(deeplinkTargetOf(["contratos", "contract-1"])).toEqual({ kind: "contract" });
  });

  it("reads the driver routes", () => {
    expect(deeplinkTargetOf(["motorista", "cadastro"])).toEqual({ kind: "driverStatus" });
    expect(deeplinkTargetOf(["motorista", "documentos"])).toEqual({ kind: "driverDocuments" });
  });

  it("falls back to home on unknown, incomplete or longer paths", () => {
    expect(deeplinkTargetOf([])).toEqual({ kind: "home" });
    expect(deeplinkTargetOf(["home"])).toEqual({ kind: "home" });
    expect(deeplinkTargetOf(["propostas"])).toEqual({ kind: "home" });
    expect(deeplinkTargetOf(["propostas", "prop-1", "extra"])).toEqual({ kind: "home" });
    expect(deeplinkTargetOf(["motorista", "outra"])).toEqual({ kind: "home" });
    expect(deeplinkTargetOf(["motorista", "cadastro", "extra"])).toEqual({ kind: "home" });
    expect(deeplinkTargetOf(["convite-assistente", "x", "extra"])).toEqual({ kind: "home" });
  });

  it("ignores keys of the object prototype", () => {
    expect(deeplinkTargetOf(["constructor", "x"])).toEqual({ kind: "home" });
    expect(deeplinkTargetOf(["__proto__", "x"])).toEqual({ kind: "home" });
    expect(deeplinkTargetOf(["toString", "x"])).toEqual({ kind: "home" });
  });
});

describe("apple-app-site-association", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("reads a trimmed team id and treats blank as missing", () => {
    expect(appleTeamIdFromEnv({ APPLE_TEAM_ID: " ABCDE12345 " })).toBe("ABCDE12345");
    expect(appleTeamIdFromEnv({ APPLE_TEAM_ID: "  " })).toBeNull();
    expect(appleTeamIdFromEnv({})).toBeNull();
  });

  it("declares the iOS app for the deeplink and legacy invite paths", () => {
    expect(appleAppSiteAssociation("ABCDE12345")).toEqual({
      applinks: {
        details: [
          {
            appIDs: ["ABCDE12345.com.vanep.vanepMobile"],
            components: [{ "/": "/deeplink/*" }, { "/": "/convite/*" }],
          },
        ],
      },
    });
  });

  it("answers 404 while the team id is not configured", () => {
    vi.stubEnv("APPLE_TEAM_ID", "");

    expect(GET().status).toBe(404);
  });

  it("serves JSON when the team id is configured", async () => {
    vi.stubEnv("APPLE_TEAM_ID", "ABCDE12345");

    const response = GET();

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("application/json");
    expect(await response.json()).toEqual(appleAppSiteAssociation("ABCDE12345"));
  });
});

describe("public/.well-known/assetlinks.json", () => {
  const statements = JSON.parse(
    readFileSync(path.join(process.cwd(), "public", ".well-known", "assetlinks.json"), "utf8"),
  ) as Array<{
    relation: string[];
    target: { namespace: string; package_name: string; sha256_cert_fingerprints: string[] };
  }>;

  it("delegates every URL handled by the manifest to the Android app", () => {
    expect(statements).toHaveLength(1);
    expect(statements[0].relation).toEqual(["delegate_permission/common.handle_all_urls"]);
    expect(statements[0].target.namespace).toBe("android_app");
    expect(statements[0].target.package_name).toBe("com.vanep.vanep_mobile");
  });

  it("lists only well-formed SHA-256 fingerprints, without duplicates", () => {
    const fingerprints = statements[0].target.sha256_cert_fingerprints;

    expect(fingerprints.length).toBeGreaterThan(0);
    expect(new Set(fingerprints).size).toBe(fingerprints.length);
    for (const fingerprint of fingerprints) {
      expect(fingerprint).toMatch(/^([0-9A-F]{2}:){31}[0-9A-F]{2}$/);
    }
  });
});
