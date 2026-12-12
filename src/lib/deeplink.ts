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

const kindsWithToken: Record<string, DeeplinkKind> = {
  convite: "familyInvite",
  "convite-assistente": "assistantInvite",
  conversas: "conversation",
  solicitacoes: "serviceRequest",
  propostas: "proposal",
  contratos: "contract",
};

const invites: ReadonlySet<DeeplinkKind> = new Set(["familyInvite", "assistantInvite"]);

/** Lê o caminho depois de `/deeplink`. Só convites mostram o código; os demais tokens nunca aparecem na página. */
export function deeplinkTargetOf(segments: readonly string[]): DeeplinkTarget {
  const [first, second, ...rest] = segments;
  if (first === "motorista" && rest.length === 0) {
    if (second === "cadastro") return { kind: "driverStatus" };
    if (second === "documentos") return { kind: "driverDocuments" };
  }
  const kind = first ? kindsWithToken[first] : undefined;
  if (!kind || !second || rest.length > 0) return { kind: "home" };
  return invites.has(kind) ? { kind, code: second } : { kind };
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
