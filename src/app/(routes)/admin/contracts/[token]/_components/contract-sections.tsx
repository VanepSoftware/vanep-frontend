import Link from "next/link";

import { contractDocuments, itemsSummary } from "@/lib/admin/contracts/details";
import {
  formatDueDay,
  formatInstallments,
  formatMoney,
  formatPeriod,
  formatPickupAddress,
  formatSchedule,
  formatSchoolAndShifts,
} from "@/lib/admin/contracts/format";
import type { Contract } from "@/lib/admin/contracts/types";
import { CLIENTS_PAGE_HREF, driverPageHref } from "@/lib/admin/contracts/urls";
import { interpolate, t } from "@/lib/l10n";

const page = t("admin").contracts.page;

function Card({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="rounded-2xl border border-border bg-background p-6">
      <h2 id={id} className="font-display text-lg font-bold text-foreground">
        {title}
      </h2>
      {children}
    </section>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-[13px] text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-sm text-foreground">{children}</dd>
    </div>
  );
}

/** "Alunos e trajetos": a foto dos dados do aceite. */
export function ItemsSection({ contract }: { contract: Contract }) {
  return (
    <Card id="items-title" title={page.items.title}>
      <p className="mt-1 text-sm text-muted-foreground">{itemsSummary(contract)}</p>
      <ul className="mt-4 divide-y divide-border/60">
        {contract.items.map((item) => (
          <li key={item.token} className="py-4 first:pt-0 last:pb-0">
            <p className="text-sm font-semibold text-foreground">{item.dependentName}</p>
            <p className="text-[13px] text-muted-foreground">{formatSchoolAndShifts(item)}</p>
            <dl className="mt-3 grid gap-3 sm:grid-cols-2">
              <Field label={page.items.pickup}>{formatPickupAddress(item)}</Field>
              <Field label={page.items.schedule}>{formatSchedule(item.slots)}</Field>
            </dl>
          </li>
        ))}
      </ul>
    </Card>
  );
}

export function SummarySection({ contract }: { contract: Contract }) {
  return (
    <Card id="summary-title" title={page.summary.title}>
      <dl className="mt-4 space-y-3">
        <Field label={page.summary.total}>{formatMoney(contract.totalAmount)}</Field>
        <Field label={page.summary.installments}>{formatInstallments(contract)}</Field>
        <Field label={page.summary.dueDay}>{formatDueDay(contract.dueDay)}</Field>
        <Field label={page.summary.period}>{formatPeriod(contract)}</Field>
      </dl>
    </Card>
  );
}

export function PartiesSection({ contract }: { contract: Contract }) {
  const link = "text-[13px] font-semibold text-brand hover:text-brand-strong";
  return (
    <Card id="parties-title" title={page.parties.title}>
      <dl className="mt-4 space-y-3">
        <Field label={page.parties.client}>
          <span className="block">{contract.clientName}</span>
          <Link href={CLIENTS_PAGE_HREF} className={link}>
            {page.parties.viewClient}
          </Link>
        </Field>
        <Field label={page.parties.driver}>
          <span className="block">{contract.driverName}</span>
          <Link href={driverPageHref(contract.driverToken)} className={link}>
            {page.parties.viewDriver}
          </Link>
        </Field>
      </dl>
    </Card>
  );
}

export function DocumentsSection({ contract, now }: { contract: Contract; now: Date }) {
  return (
    <Card id="documents-title" title={page.documents.title}>
      <ul className="mt-4 space-y-4">
        {contractDocuments(contract, now).map((entry) => (
          <li key={entry.key} className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground">{entry.name}</p>
              <p className="text-[13px] text-muted-foreground">{entry.detail}</p>
            </div>
            {entry.href && (
              <a
                href={entry.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={interpolate(page.documents.openLabel, { name: entry.name })}
                className="flex-none rounded-lg border border-border px-3 py-1.5 text-[13px] font-semibold text-foreground hover:border-border-strong hover:bg-muted"
              >
                {page.documents.open}
              </a>
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}
