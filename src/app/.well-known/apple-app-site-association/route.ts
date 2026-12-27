import { appleAppSiteAssociation, appleTeamIdFromEnv, iosBundleIdFromEnv } from "@/lib/deeplink";

export const dynamic = "force-dynamic";

/** Universal Links ficam desligados (404) até o APPLE_TEAM_ID existir (VAN-137). */
export function GET(): Response {
  const teamId = appleTeamIdFromEnv(process.env);
  const bundleId = iosBundleIdFromEnv(process.env);
  if (!teamId || !bundleId) return new Response(null, { status: 404 });
  return Response.json(appleAppSiteAssociation(teamId, bundleId));
}
