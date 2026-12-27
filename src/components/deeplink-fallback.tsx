import Link from "next/link";

import { StoreBadges } from "@/components/store-badges";
import { Wordmark } from "@/components/wordmark";
import type { DeeplinkTarget } from "@/lib/deeplink";
import { t } from "@/lib/l10n";

const messages = t("deeplink");

export function DeeplinkFallback({ target }: { target: DeeplinkTarget }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background-deep px-6 py-16">
      <div className="w-full max-w-md text-center">
        <Link href="/" className="inline-block">
          <Wordmark className="text-2xl text-foreground" withTrail={false} />
        </Link>

        <span className="mt-10 block text-xs font-semibold uppercase tracking-[0.25em] text-brand">
          {messages.eyebrow}
        </span>
        <h1 className="mt-4 text-balance text-3xl font-bold leading-tight tracking-tight text-foreground">
          {messages.title}
        </h1>
        <p className="mt-4 text-pretty text-base leading-7 text-muted-foreground">
          {messages.descriptions[target.kind]}
        </p>

        {target.code && (
          <div className="mt-8 rounded-2xl border border-border bg-background px-6 py-5">
            <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
              {messages.codeLabel}
            </p>
            <p className="mt-2 font-mono text-2xl font-bold tracking-[0.2em] text-foreground">
              {target.code}
            </p>
            <p className="mt-2 text-sm text-muted-foreground">{messages.codeHint}</p>
          </div>
        )}

        <p className="mt-8 text-pretty text-sm leading-6 text-muted-foreground">
          {messages.openHint}
        </p>

        <p className="mt-10 text-xs font-semibold uppercase tracking-widest text-brand">
          {messages.storesSoon}
        </p>
        <StoreBadges className="mt-4 justify-center" />

        <Link
          href="/"
          className="mt-10 inline-block text-sm font-medium text-foreground underline underline-offset-4"
        >
          {messages.backHome}
        </Link>
      </div>
    </main>
  );
}
