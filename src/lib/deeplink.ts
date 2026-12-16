export const IOS_BUNDLE_ID = "com.vanep.vanepMobile";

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

export function appleTeamIdFromEnv(env: Record<string, string | undefined>): string | null {
  const teamId = env.APPLE_TEAM_ID?.trim();
  return teamId ? teamId : null;
}

export function appleAppSiteAssociation(teamId: string) {
  return {
    applinks: {
      details: [
        {
          appIDs: [`${teamId}.${IOS_BUNDLE_ID}`],
          components: APP_LINK_PATHS.map((path) => ({ "/": path })),
        },
      ],
    },
  };
}
