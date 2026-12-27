import type { Metadata } from "next";

import { DeeplinkFallback } from "@/components/deeplink-fallback";
import { deeplinkTargetOf } from "@/lib/deeplink";
import { t } from "@/lib/l10n";

export const metadata: Metadata = {
  title: t("deeplink").metaTitle,
  robots: { index: false, follow: false },
};

type Props = { params: Promise<{ code: string }> };

export default async function LegacyFamilyInvitePage({ params }: Props) {
  const { code } = await params;
  return <DeeplinkFallback target={deeplinkTargetOf(["convite", code])} />;
}
