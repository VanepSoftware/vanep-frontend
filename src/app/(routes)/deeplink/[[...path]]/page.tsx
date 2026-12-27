import type { Metadata } from "next";

import { DeeplinkFallback } from "@/components/deeplink-fallback";
import { deeplinkTargetOf } from "@/lib/deeplink";
import { t } from "@/lib/l10n";

export const metadata: Metadata = {
  title: t("deeplink").metaTitle,
  robots: { index: false, follow: false },
};

type Props = { params: Promise<{ path?: string[] }> };

export default async function DeeplinkPage({ params }: Props) {
  const { path = [] } = await params;
  return <DeeplinkFallback target={deeplinkTargetOf(path)} />;
}
