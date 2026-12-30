import type { NextRequest } from "next/server";

import { proxyApiRequest } from "@/lib/server/api";

type RouteContext = { params: Promise<{ name: string }> };

export async function PUT(req: NextRequest, { params }: RouteContext) {
  const { name } = await params;
  const body = await req.text();
  return proxyApiRequest(req, `/api/feature-flags/settings/${encodeURIComponent(name)}`, {
    method: "PUT",
    body,
  });
}
