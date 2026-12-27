import { isStagingSite } from "./site-env";

type Env = Record<string, string | undefined>;

const PRODUCTION_IOS_BUNDLE_ID = "com.vanep.vanepMobile";

const PRODUCTION_ANDROID_APP = {
  packageName: "com.vanep.vanep_mobile",
  sha256Fingerprints: [
    "89:9B:A7:C1:0C:23:40:5F:EC:4B:CD:19:5E:A9:B4:BC:C0:36:11:CF:49:D2:78:9B:8E:14:28:35:C4:84:09:56",
    "28:12:34:C0:C9:08:27:58:1B:72:A6:A8:A0:A6:A7:05:3E:95:1B:52:65:66:4F:18:33:79:6D:3B:62:D9:07:1C",
  ],
};

const STAGING_ANDROID_PACKAGE = "com.vanep.vanep_mobile.staging";

const SHA256_FINGERPRINT = /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/;

export type AndroidApp = { packageName: string; sha256Fingerprints: string[] };

export const APP_LINK_PATHS = ["/deeplink/*", "/convite/*"] as const;

export type DeeplinkKind =
  | "familyInvite"
  | "assistantInvite"
  | "conversation"
  | "serviceRequest"
  | "proposal"
  | "contract"
  | "driverStatus"
  | "driverDocuments"
  | "home";

export type DeeplinkTarget = { kind: DeeplinkKind; code?: string };

const kindsWithToken: ReadonlyMap<string, DeeplinkKind> = new Map([
  ["convite", "familyInvite"],
  ["conversas", "conversation"],
  ["solicitacoes", "serviceRequest"],
  ["propostas", "proposal"],
  ["contratos", "contract"],
]);

/** Mesmo alfabeto do `FamilyInviteCodeGenerator` da API: 12 caracteres, sem I, L, O, 0 e 1. */
const FAMILY_INVITE_CODE = /^[A-HJKMNP-Z2-9]{12}$/;

/**
 * Lê o caminho depois de `/deeplink`. Só o convite da família mostra o código, e só quando ele tem o
 * formato de um código de verdade; os demais tokens nunca aparecem na página. O convite de assistente
 * não leva código: o assistente aceita pelo app, com a própria conta.
 */
export function deeplinkTargetOf(segments: readonly string[]): DeeplinkTarget {
  const [first, second, ...rest] = segments;
  if (first === "convite-assistente" && rest.length === 0) return { kind: "assistantInvite" };
  if (first === "motorista" && rest.length === 0) {
    if (second === "cadastro") return { kind: "driverStatus" };
    if (second === "documentos") return { kind: "driverDocuments" };
  }
  const kind = first ? kindsWithToken.get(first) : undefined;
  if (!kind || !second || rest.length > 0) return { kind: "home" };
  if (kind === "familyInvite" && FAMILY_INVITE_CODE.test(second)) return { kind, code: second };
  return { kind };
}

export function appleTeamIdFromEnv(env: Env): string | null {
  const teamId = env.APPLE_TEAM_ID?.trim();
  return teamId ? teamId : null;
}

/** Em staging não há padrão: o bundle de produção não pode abrir os links de staging. */
export function iosBundleIdFromEnv(env: Env): string | null {
  const bundleId = env.VANEP_IOS_BUNDLE_ID?.trim();
  if (bundleId) return bundleId;
  return isStagingSite(env) ? null : PRODUCTION_IOS_BUNDLE_ID;
}

export function appleAppSiteAssociation(teamId: string, bundleId: string) {
  return {
    applinks: {
      details: [
        {
          appIDs: [`${teamId}.${bundleId}`],
          components: APP_LINK_PATHS.map((path) => ({ "/": path })),
        },
      ],
    },
  };
}

function fingerprintsFromEnv(env: Env): string[] {
  const fingerprints = (env.VANEP_ANDROID_SHA256_FINGERPRINTS ?? "")
    .split(",")
    .map((fingerprint) => fingerprint.trim().toUpperCase())
    .filter(Boolean);
  if (fingerprints.some((fingerprint) => !SHA256_FINGERPRINT.test(fingerprint))) {
    throw new Error(
      "VANEP_ANDROID_SHA256_FINGERPRINTS inválida: use SHA-256 no formato AA:BB:..., separados por vírgula.",
    );
  }
  return [...new Set(fingerprints)];
}

/**
 * O app oficial fica em staging enquanto a branch `staging` publica esse pacote no Play;
 * ele sai de staging quando a produção existir.
 */
export function androidAppsFromEnv(env: Env): AndroidApp[] {
  if (!isStagingSite(env)) return [PRODUCTION_ANDROID_APP];
  const sha256Fingerprints = fingerprintsFromEnv(env);
  if (sha256Fingerprints.length === 0) return [PRODUCTION_ANDROID_APP];
  return [PRODUCTION_ANDROID_APP, { packageName: STAGING_ANDROID_PACKAGE, sha256Fingerprints }];
}

export function assetLinks(apps: readonly AndroidApp[]) {
  return apps.map((app) => ({
    relation: ["delegate_permission/common.handle_all_urls"],
    target: {
      namespace: "android_app",
      package_name: app.packageName,
      sha256_cert_fingerprints: app.sha256Fingerprints,
    },
  }));
}
