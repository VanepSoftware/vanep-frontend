"use client";

import Link from "next/link";
import { useParams } from "next/navigation";

import { LoadError } from "@/components/admin/load-error";
import { ApiErrorCodes } from "@/lib/admin/api-problem";
import { contractBanner } from "@/lib/admin/contracts/banner";
import { changesOnItsOwn, contractTitle } from "@/lib/admin/contracts/details";
import { contractProblemMessage } from "@/lib/admin/contracts/messages";
import type { Contract } from "@/lib/admin/contracts/types";
import { CONTRACTS_PAGE_HREF, contractUrl } from "@/lib/admin/contracts/urls";
import { ApiProblemError } from "@/lib/admin/fetch-json";
import { useJsonResource } from "@/lib/admin/use-json-resource";
import { usePolling } from "@/lib/admin/use-polling";
import { t } from "@/lib/l10n";

import { ContractBanner } from "./_components/contract-banner";
import { ContractBreadcrumb, ContractHeader } from "./_components/contract-header";
import { DocumentsSection, ItemsSection, PartiesSection, SummarySection } from "./_components/contract-sections";
import { SignatureSection } from "./_components/signature-section";

const page = t("admin").contracts.page;

/** A cada quanto a página lê de novo enquanto o contrato muda sozinho (design D8). */
const POLL_INTERVAL_MS = 5_000;

function errorMessage(error: unknown): string {
  return error instanceof ApiProblemError ? contractProblemMessage(error.problem) : page.loadError;
}

function isNotFound(error: unknown): boolean {
  return error instanceof ApiProblemError && error.problem.code === ApiErrorCodes.CONTRACT_NOT_FOUND;
}

export default function ContractPage() {
  const { token } = useParams<{ token: string }>();
  const { state, latest, reload } = useJsonResource<Contract>(contractUrl(token));
  const contract = state.status === "ready" ? state.data : latest;

  usePolling(contract !== null && changesOnItsOwn(contract), reload, POLL_INTERVAL_MS);

  if (!contract) {
    if (state.status === "error" && isNotFound(state.error)) return <NotFound />;
    if (state.status === "error") return <LoadError message={errorMessage(state.error)} onRetry={reload} />;
    return <Loading />;
  }

  const now = new Date();
  const banner = contractBanner(contract, { signingDisabled: false });

  return (
    <div>
      <ContractBreadcrumb title={contractTitle(contract)} />
      {state.status === "error" && <LoadError message={errorMessage(state.error)} onRetry={reload} />}
      {banner && <ContractBanner banner={banner} contract={contract} />}
      <ContractHeader contract={contract} />
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          <SignatureSection contract={contract} now={now} />
          <ItemsSection contract={contract} />
        </div>
        <div className="space-y-6">
          <SummarySection contract={contract} />
          <PartiesSection contract={contract} />
          <DocumentsSection contract={contract} now={now} />
        </div>
      </div>
    </div>
  );
}

function Loading() {
  return (
    <div aria-busy="true">
      <p className="sr-only">{page.loading}</p>
      <div aria-hidden="true" className="space-y-6">
        <div className="h-4 w-40 animate-pulse rounded bg-muted" />
        <div className="h-28 animate-pulse rounded-2xl bg-muted" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="h-80 animate-pulse rounded-2xl bg-muted" />
          <div className="h-80 animate-pulse rounded-2xl bg-muted" />
        </div>
      </div>
    </div>
  );
}

function NotFound() {
  return (
    <div>
      <ContractBreadcrumb title={page.notFound.title} />
      <div className="flex flex-col items-center rounded-2xl border border-border bg-background px-6 py-14 text-center">
        <h1 className="font-display text-xl font-bold text-foreground">{page.notFound.title}</h1>
        <p className="mt-2 max-w-md text-sm text-muted-foreground">{page.notFound.body}</p>
        <Link
          href={CONTRACTS_PAGE_HREF}
          className="mt-5 inline-flex h-10 items-center rounded-[10px] border border-border bg-background px-4 text-sm font-semibold text-foreground hover:border-border-strong hover:bg-muted"
        >
          {page.notFound.back}
        </Link>
      </div>
    </div>
  );
}
