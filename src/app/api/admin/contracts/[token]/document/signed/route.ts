import type { NextRequest } from "next/server";

import { proxyBinaryDownload, withMediaVersion } from "@/lib/server/api";

type RouteContext = { params: Promise<{ token: string }> };

/** O PDF com as duas assinaturas e o registro de autenticidade (VAN-32). */
export async function GET(req: NextRequest, { params }: RouteContext) {
  const { token } = await params;
  return proxyBinaryDownload(
    req,
    withMediaVersion(req, `/api/contracts/${encodeURIComponent(token)}/document/signed`),
  );
}
