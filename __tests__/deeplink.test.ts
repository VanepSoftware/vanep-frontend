import { existsSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

import { GET } from "@/app/.well-known/apple-app-site-association/route";
import { GET as getAssetLinks } from "@/app/.well-known/assetlinks.json/route";
import {
  appleAppSiteAssociation,
  appleTeamIdFromEnv,
  deeplinkTargetOf,
  iosBundleIdFromEnv,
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

  it("keeps the production bundle id and never lends it to staging", () => {
    expect(iosBundleIdFromEnv({})).toBe("com.vanep.vanepMobile");
    expect(iosBundleIdFromEnv({ VANEP_SITE_ENV: "staging" })).toBeNull();
    expect(
      iosBundleIdFromEnv({ VANEP_SITE_ENV: "staging", VANEP_IOS_BUNDLE_ID: " com.example.app " }),
    ).toBe("com.example.app");
  });

  it("declares the iOS app for the deeplink and legacy invite paths", () => {
    expect(appleAppSiteAssociation("ABCDE12345", "com.vanep.vanepMobile")).toEqual({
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
    expect(await response.json()).toEqual(
      appleAppSiteAssociation("ABCDE12345", "com.vanep.vanepMobile"),
    );
  });

  it("answers 404 in staging while the staging bundle id is not configured", () => {
    vi.stubEnv("APPLE_TEAM_ID", "ABCDE12345");
    vi.stubEnv("VANEP_SITE_ENV", "staging");

    expect(GET().status).toBe(404);
  });
});

describe("assetlinks.json", () => {
  const fingerprintA = Array(32).fill("AB").join(":");
  const fingerprintB = Array(32).fill("0C").join(":");

  const officialFingerprints = [
    "89:9B:A7:C1:0C:23:40:5F:EC:4B:CD:19:5E:A9:B4:BC:C0:36:11:CF:49:D2:78:9B:8E:14:28:35:C4:84:09:56",
    "28:12:34:C0:C9:08:27:58:1B:72:A6:A8:A0:A6:A7:05:3E:95:1B:52:65:66:4F:18:33:79:6D:3B:62:D9:07:1C",
  ];
  const statementFor = (packageName: string, fingerprints: string[]) => ({
    relation: ["delegate_permission/common.handle_all_urls"],
    target: {
      namespace: "android_app",
      package_name: packageName,
      sha256_cert_fingerprints: fingerprints,
    },
  });
  const officialStatement = statementFor("com.vanep.vanep_mobile", officialFingerprints);

  afterEach(() => vi.unstubAllEnvs());

  it("answers production with the published app and its two fingerprints", async () => {
    const response = getAssetLinks();

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("application/json");
    expect(await response.json()).toEqual([officialStatement]);
  });

  it("ignores staging fingerprints in production", async () => {
    vi.stubEnv("VANEP_SITE_ENV", "production");
    vi.stubEnv("VANEP_ANDROID_SHA256_FINGERPRINTS", fingerprintA);

    expect(await getAssetLinks().json()).toEqual([officialStatement]);
  });

  it("adds the staging app to the official one when staging has its fingerprints", async () => {
    vi.stubEnv("VANEP_SITE_ENV", "staging");
    vi.stubEnv(
      "VANEP_ANDROID_SHA256_FINGERPRINTS",
      ` ${fingerprintA.toLowerCase()}, ${fingerprintB},,${fingerprintA}`,
    );

    const response = getAssetLinks();

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual([
      officialStatement,
      statementFor("com.vanep.vanep_mobile.staging", [fingerprintA, fingerprintB]),
    ]);
  });

  it("keeps the official app in staging while there are no staging fingerprints", async () => {
    vi.stubEnv("VANEP_SITE_ENV", "staging");
    vi.stubEnv("VANEP_ANDROID_SHA256_FINGERPRINTS", " ");

    const response = getAssetLinks();

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("application/json");
    expect(await response.json()).toEqual([officialStatement]);
  });

  it("fails on a malformed fingerprint", () => {
    vi.stubEnv("VANEP_SITE_ENV", "staging");
    vi.stubEnv("VANEP_ANDROID_SHA256_FINGERPRINTS", "AB:CD");

    expect(() => getAssetLinks()).toThrow("VANEP_ANDROID_SHA256_FINGERPRINTS");
  });

  it("is no longer a static file, which would be the same in every environment", () => {
    expect(existsSync(path.join(process.cwd(), "public", ".well-known", "assetlinks.json"))).toBe(
      false,
    );
  });
});
