import { androidAppFromEnv, assetLinks } from "@/lib/deeplink";

/** Gerado no build, um por ambiente; trocar a env na Vercel exige novo deploy. */
export const dynamic = "force-static";

export function GET(): Response {
  const app = androidAppFromEnv(process.env);
  if (!app) return new Response(null, { status: 404 });
  return Response.json(assetLinks(app));
}
