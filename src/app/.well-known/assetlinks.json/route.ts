import { androidAppsFromEnv, assetLinks } from "@/lib/deeplink";

/** Gerado no build, um por ambiente; trocar a env na Vercel exige novo deploy. */
export const dynamic = "force-static";

export function GET(): Response {
  return Response.json(assetLinks(androidAppsFromEnv(process.env)));
}
