import type { NextRequest } from "next/server";

import { proxyApiRequest } from "@/lib/server/api";

type RouteContext = { params: Promise<{ token: string }> };

/** Gera o documento de novo (202, com o bloco `document`). */
export async function POST(req: NextRequest, { params }: RouteContext) {
  const { token } = await params;
  return proxyApiRequest(req, `/api/contracts/${encodeURIComponent(token)}/document/retry`, {
    method: "POST",
  });
}
