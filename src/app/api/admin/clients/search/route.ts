import type { NextRequest } from "next/server";

import { proxyApiRequest } from "@/lib/server/api";

export async function POST(req: NextRequest) {
  const body = await req.text();
  return proxyApiRequest(req, "/api/clients/search", { method: "POST", body });
}
