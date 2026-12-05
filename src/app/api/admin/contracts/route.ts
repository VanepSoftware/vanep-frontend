import type { NextRequest } from "next/server";

import { proxyApiRequest } from "@/lib/server/api";

/** Os filtros que a API conhece (VAN-125); o `situation` pode vir mais de uma vez. */
const FORWARDED = [
  "documentStatus",
  "situation",
  "needsAction",
  "q",
  "driver",
  "updatedFrom",
  "page",
  "size",
  "sort",
] as const;

/** Lista de contratos: repassa só os filtros conhecidos, na ordem acima. */
export async function GET(req: NextRequest) {
  const query = new URLSearchParams();
  for (const name of FORWARDED) {
    for (const value of req.nextUrl.searchParams.getAll(name)) {
      if (value) query.append(name, value);
    }
  }
  const suffix = query.size > 0 ? `?${query}` : "";
  return proxyApiRequest(req, `/api/contracts${suffix}`);
}
