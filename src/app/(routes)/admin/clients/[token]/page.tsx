"use client";

import Link from "next/link";
import { useParams } from "next/navigation";

import { Breadcrumb } from "@/components/admin/breadcrumb";
import { EmptyCard } from "@/components/admin/empty-card";
import { LoadError } from "@/components/admin/load-error";
import { ApiErrorCodes, problemMessage } from "@/lib/admin/api-problem";
import { missingNotice } from "@/lib/admin/clients/details";
import type { ClientDetails } from "@/lib/admin/clients/types";
import { CLIENTS_PAGE_HREF, clientDetailsUrl } from "@/lib/admin/clients/urls";
import { todayInSaoPaulo } from "@/lib/admin/driver-compliance/format";
import { ApiProblemError } from "@/lib/admin/fetch-json";
import { useJsonResource } from "@/lib/admin/use-json-resource";
import { t } from "@/lib/l10n";

import { ClientHeader, MissingBanner } from "./_components/client-header";
import { ClientData, ContractsSection, DependentsSection, DriversSection } from "./_components/client-sections";
import { RevealOneAtATime } from "./_components/fields";

const page = t("admin").clients.page;
const PARENT = { href: CLIENTS_PAGE_HREF, label: page.breadcrumb };

export default function ClientPage() {
  const { token } = useParams<{ token: string }>();
  const { state, reload } = useJsonResource<ClientDetails>(clientDetailsUrl(token));

  if (state.status === "loading") return <Loading />;
  if (state.status === "ready") return <ClientView key={state.data.token} client={state.data} />;

  const problem = state.error instanceof ApiProblemError ? state.error.problem : null;
  if (problem?.code === ApiErrorCodes.CLIENT_PROFILE_NOT_FOUND) return <NotFound />;
  return (
    <div>
      <Breadcrumb parent={PARENT} title={page.loadError} />
      <LoadError message={problem ? problemMessage(problem, undefined, page.loadError) : page.loadError} onRetry={reload} />
    </div>
  );
}

function ClientView({ client }: { client: ClientDetails }) {
  const today = todayInSaoPaulo();
  const notice = missingNotice(client);
  return (
    <RevealOneAtATime>
      <Breadcrumb parent={PARENT} title={client.name} />
      <div className="space-y-5">
        <ClientHeader client={client} />
        {notice && <MissingBanner notice={notice} />}
        <ClientData client={client} today={today} />
        <DependentsSection client={client} today={today} />
        <ContractsSection contracts={client.contracts} />
        <DriversSection drivers={client.drivers} />
      </div>
    </RevealOneAtATime>
  );
}

function Loading() {
  return (
    <div aria-busy="true">
      <p className="sr-only">{page.loading}</p>
      <div aria-hidden="true" className="space-y-5">
        <div className="h-5 w-40 animate-pulse rounded bg-muted" />
        <div className="h-27 animate-pulse rounded-2xl bg-muted" />
        <div className="h-53 animate-pulse rounded-2xl bg-muted" />
        <div className="h-72 animate-pulse rounded-2xl bg-muted" />
      </div>
    </div>
  );
}

function NotFound() {
  return (
    <div>
      <Breadcrumb parent={PARENT} title={page.notFound.title} />
      <EmptyCard title={page.notFound.title} body={page.notFound.body}>
        <Link
          href={CLIENTS_PAGE_HREF}
          className="inline-flex h-10 items-center rounded-[10px] border border-border bg-background px-4 text-sm font-semibold text-foreground hover:border-border-strong hover:bg-muted"
        >
          {page.notFound.back}
        </Link>
      </EmptyCard>
    </div>
  );
}
