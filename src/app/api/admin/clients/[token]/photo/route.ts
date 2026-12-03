import type { NextRequest } from "next/server";

import { ApiErrorCodes } from "@/lib/admin/api-problem";
import { t } from "@/lib/l10n";
import { problemResponse, proxyBinaryDownload, proxyMultipartUpload } from "@/lib/server/api";

type RouteContext = { params: Promise<{ token: string }> };

export async function GET(req: NextRequest, { params }: RouteContext) {
  const { token } = await params;
  return proxyBinaryDownload(req, `/api/clients/${encodeURIComponent(token)}/photo`);
}

export async function POST(req: NextRequest, { params }: RouteContext) {
  const { token } = await params;
  const formData = await req.formData();
  const file = formData.get("file");
  if (!(file instanceof File)) {
    return problemResponse(
      400,
      ApiErrorCodes.MEDIA_FILE_REQUIRED,
      t("admin").clients.photoRequired,
    );
  }

  const upstream = new FormData();
  upstream.set("file", file, file.name);
  return proxyMultipartUpload(req, `/api/clients/${encodeURIComponent(token)}/photo`, upstream);
}
