import { isStagingSite } from "@/lib/site-env";

export const dynamic = "force-static";

/** Produção segue sem robots.txt; staging libera só os arquivos de app link. */
export function GET(): Response {
  if (!isStagingSite()) return new Response(null, { status: 404 });
  return new Response("User-agent: *\nAllow: /.well-known/\nDisallow: /\n", {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}
