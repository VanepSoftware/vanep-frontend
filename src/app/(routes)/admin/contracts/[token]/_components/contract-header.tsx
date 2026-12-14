"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { Chip } from "@/components/ui/chip";
import { contractOrigin, contractTitle } from "@/lib/admin/contracts/details";
import { situationLabel, situationOf, situationTone } from "@/lib/admin/contracts/situation";
import type { Contract } from "@/lib/admin/contracts/types";
import { CONTRACTS_PAGE_HREF } from "@/lib/admin/contracts/urls";
import { interpolate, t } from "@/lib/l10n";

const page = t("admin").contracts.page;

const COPIED_FOR_MS = 2_000;

/** `Contratos / {responsável} e {motorista}`. */
export function ContractBreadcrumb({ title }: { title: string }) {
  return (
    <nav aria-label={page.breadcrumb} className="mb-4 flex min-w-0 items-center gap-2 text-sm">
      <Link href={CONTRACTS_PAGE_HREF} className="shrink-0 text-brand hover:text-brand-strong">
        {page.breadcrumb}
      </Link>
      <span aria-hidden="true" className="text-border-strong">
        /
      </span>
      <span aria-current="page" className="truncate text-muted-foreground">
        {title}
      </span>
    </nav>
  );
}

type ContractHeaderProps = {
  contract: Contract;
  /** "Mais ações" (fase 5). */
  actions?: React.ReactNode;
};

/** As partes, o status, o nº com "Copiar" e de onde o contrato veio. */
export function ContractHeader({ contract, actions }: ContractHeaderProps) {
  const situation = situationOf(contract);
  return (
    <section className="mb-6 flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-border bg-background p-6">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-display text-2xl font-bold text-foreground">{contractTitle(contract)}</h1>
          <Chip tone={situationTone(situation)}>{situationLabel(situation)}</Chip>
        </div>
        <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
          <span className="font-mono text-[13px] text-foreground">
            {interpolate(page.number, { number: contract.token })}
          </span>
          <CopyNumber token={contract.token} />
          <span aria-hidden="true">·</span>
          <span>{contractOrigin(contract)}</span>
        </p>
      </div>
      {actions}
    </section>
  );
}

function CopyNumber({ token }: { token: string }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), COPIED_FOR_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard.writeText(token).then(() => setCopied(true));
      }}
      className="rounded-md px-1.5 py-0.5 text-[13px] font-semibold text-brand hover:bg-brand-soft"
    >
      <span aria-live="polite">{copied ? page.copied : page.copyNumber}</span>
    </button>
  );
}
