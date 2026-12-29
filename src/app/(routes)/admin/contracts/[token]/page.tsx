"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";

import { useCan } from "@/components/admin/admin-permissions";
import { useContractActionCount } from "@/components/admin/contract-action-count";
import { LoadError } from "@/components/admin/load-error";
import { Notice } from "@/components/admin/notice";
import { ApiErrorCodes } from "@/lib/admin/api-problem";
import { type Follow, actionPermission, followExpired, isFollowing, startFollowing } from "@/lib/admin/contracts/actions";
import { type BannerAction, contractBanner } from "@/lib/admin/contracts/banner";
import { changesOnItsOwn, contractTitle } from "@/lib/admin/contracts/details";
import { EMPTY_FILTERS, filtersHref } from "@/lib/admin/contracts/filters";
import { contractProblemMessage } from "@/lib/admin/contracts/messages";
import type { Contract } from "@/lib/admin/contracts/types";
import { CONTRACTS_PAGE_HREF, contractUrl } from "@/lib/admin/contracts/urls";
import { ApiProblemError } from "@/lib/admin/fetch-json";
import { useJsonResource } from "@/lib/admin/use-json-resource";
import { usePolling } from "@/lib/admin/use-polling";
import { t } from "@/lib/l10n";

import { type ActionDone, useContractActions } from "./_components/contract-actions";
import { BANNER_BUTTON, ContractBanner } from "./_components/contract-banner";
import { ContractBreadcrumb, ContractHeader } from "./_components/contract-header";
import { ContractMenu } from "./_components/contract-menu";
import { DocumentsSection, ItemsSection, PartiesSection, SummarySection } from "./_components/contract-sections";
import { SignatureSection } from "./_components/signature-section";

const contracts = t("admin").contracts;
const page = contracts.page;
const actionTexts = contracts.actions;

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

  if (!contract) {
    if (state.status === "error" && isNotFound(state.error)) return <NotFound />;
    if (state.status === "error") return <LoadError message={errorMessage(state.error)} onRetry={reload} />;
    return <Loading />;
  }

  return (
    <ContractView
      // O estado da página (aviso, acompanhar, assinatura desligada) é de um contrato só.
      key={contract.token}
      contract={contract}
      loadError={state.status === "error" ? errorMessage(state.error) : null}
      reload={reload}
    />
  );
}

type PageNotice = { tone: "success" | "danger"; text: string };

function ContractView({
  contract,
  loadError,
  reload,
}: {
  contract: Contract;
  loadError: string | null;
  reload: () => void;
}) {
  const router = useRouter();
  const can = useCan();
  const { refresh: refreshCount } = useContractActionCount();
  const [notice, setNotice] = useState<PageNotice | null>(null);
  const [follow, setFollow] = useState<Follow | null>(null);
  // Vale até a página ser recarregada (design D16).
  const [signingDisabled, setSigningDisabled] = useState(false);

  const actions = useContractActions(contract, {
    onDone: ({ notice: text, follow: shouldFollow }: ActionDone) => {
      reload();
      refreshCount();
      if (text) setNotice({ tone: "success", text });
      if (shouldFollow) setFollow(startFollowing(contract, Date.now()));
    },
    onSigningDisabled: () => setSigningDisabled(true),
    onDeleted: () => {
      refreshCount();
      router.push(filtersHref(EMPTY_FILTERS));
    },
  });

  const following = isFollowing(follow, contract);
  usePolling(changesOnItsOwn(contract) || following, () => {
    if (follow && followExpired(follow, Date.now())) setFollow(null);
    else reload();
  }, POLL_INTERVAL_MS);

  const now = new Date();
  const banner = contractBanner(contract, { signingDisabled });

  const copyNumber = () => {
    void navigator.clipboard.writeText(contract.token).then(() =>
      setNotice({ tone: "success", text: actionTexts.copied }),
    );
  };

  const renderBannerAction = (action: BannerAction, { primary }: { primary: boolean }) => {
    if (action !== "retryDocument" && action !== "sendForSignature" && action !== "cancel") return null;
    if (!can(actionPermission(action))) return null;
    const label =
      action === "sendForSignature" && banner?.kind === "sendFailed"
        ? actionTexts.banner.sendAgain
        : actionTexts.banner[action];
    return (
      <button
        type="button"
        disabled={actions.busy}
        onClick={() => actions.open(action)}
        className={primary ? BANNER_BUTTON.primary : BANNER_BUTTON.secondary}
      >
        {label}
      </button>
    );
  };

  const shownNotice: PageNotice | null = actions.error ? { tone: "danger", text: actions.error } : notice;

  return (
    <div>
      <ContractBreadcrumb title={contractTitle(contract)} />
      {loadError && <LoadError message={loadError} onRetry={reload} />}
      {shownNotice && (
        <Notice
          tone={shownNotice.tone}
          dismissLabel={actionTexts.notices.dismiss}
          onDismiss={() => {
            setNotice(null);
            actions.clearError();
          }}
        >
          {shownNotice.text}
        </Notice>
      )}
      {banner && <ContractBanner banner={banner} contract={contract} renderAction={renderBannerAction} />}
      <ContractHeader
        contract={contract}
        actions={<ContractMenu contract={contract} onAction={actions.open} onCopy={copyNumber} />}
      />
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          <SignatureSection contract={contract} now={now} />
          <ItemsSection contract={contract} />
        </div>
        <div className="space-y-6">
          <DocumentsSection contract={contract} now={now} />
          <PartiesSection contract={contract} />
          <SummarySection contract={contract} />
        </div>
      </div>
      {actions.element}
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
