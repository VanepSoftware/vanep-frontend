import type { NextRequest } from "next/server";

import { proxyApiRequest } from "@/lib/server/api";

type RouteContext = { params: Promise<{ token: string }> };

/** Envia para assinatura o contrato que nunca foi enviado ou cujo envio falhou (202). */
export async function POST(req: NextRequest, { params }: RouteContext) {
  const { token } = await params;
  return proxyApiRequest(req, `/api/contracts/${encodeURIComponent(token)}/signature/retry`, {
    method: "POST",
  });
}
