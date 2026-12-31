import Link from "next/link";

import { contractDocuments, itemsSummary } from "@/lib/admin/contracts/details";
import {
  formatDueDay,
  formatInstallments,
  formatMoney,
  formatPeriod,
  formatPickupAddress,
  formatSchoolAndShifts,
  scheduleRows,
} from "@/lib/admin/contracts/format";
import type { Contract, ScheduleSlot } from "@/lib/admin/contracts/types";
import { clientPageHref } from "@/lib/admin/clients/urls";
import { driverPageHref } from "@/lib/admin/contracts/urls";
import { interpolate, t } from "@/lib/l10n";

const page = t("admin").contracts.page;
const schedule = t("admin").contracts.schedule;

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

/** "Alunos e trajetos": a foto dos dados do aceite. */
export function ItemsSection({ contract }: { contract: Contract }) {
  return (
    <Card id="items-title" title={page.items.title}>
      <p className="mt-1 text-sm text-muted-foreground">{itemsSummary(contract)}</p>
      <ul className="mt-4 divide-y divide-border/60 border-t border-border/60">
        {contract.items.map((item) => (
          <li
            key={item.token}
            className="grid gap-4 py-4 last:pb-0 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_auto]"
          >
            <div>
              <p className="text-sm font-semibold text-foreground">{item.dependentName}</p>
              <p className="text-[13px] text-muted-foreground">{formatSchoolAndShifts(item)}</p>
            </div>
            <div>
              <p className="text-[13px] text-muted-foreground">{page.items.pickup}</p>
              <p className="mt-0.5 text-sm text-foreground">{formatPickupAddress(item)}</p>
            </div>
            <div>
              <p className="text-[13px] text-muted-foreground">{page.items.schedule}</p>
              <ScheduleTable slots={item.slots} label={`${page.items.schedule}: ${item.dependentName}`} />
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function ScheduleTable({ slots, label }: { slots: readonly ScheduleSlot[]; label: string }) {
  const rows = scheduleRows(slots);
  if (rows.length === 0) return null;
  const head = "pr-3 pt-1.5 text-left font-normal text-muted-foreground last:pr-0";
  const cell = "whitespace-nowrap pr-3 pt-1 last:pr-0";
  const hour = (value: string | null) => value ?? <span className="text-muted-foreground">{schedule.none}</span>;
  return (
    <table aria-label={label} className="text-[13px] tabular-nums text-foreground">
      <thead>
        <tr>
          <th scope="col" className={head}>
            {schedule.columns.day}
          </th>
          <th scope="col" className={head}>
            {schedule.columns.outbound}
          </th>
          <th scope="col" className={head}>
            {schedule.columns.return}
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.weekday}>
            <th scope="row" className={`${cell} text-left font-normal`}>
              {row.day}
            </th>
            <td className={cell}>{hour(row.outbound)}</td>
            <td className={cell}>{hour(row.return)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function SummaryRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4 py-2.5 text-sm last:pb-0">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium tabular-nums text-foreground">{children}</dd>
    </div>
  );
}

export function SummarySection({ contract }: { contract: Contract }) {
  return (
    <Card id="summary-title" title={page.summary.title}>
      <dl className="mt-2 divide-y divide-border/60">
        <SummaryRow label={page.summary.total}>{formatMoney(contract.totalAmount)}</SummaryRow>
        <SummaryRow label={page.summary.installments}>{formatInstallments(contract)}</SummaryRow>
        <SummaryRow label={page.summary.dueDay}>{formatDueDay(contract.dueDay)}</SummaryRow>
        <SummaryRow label={page.summary.period}>{formatPeriod(contract)}</SummaryRow>
      </dl>
    </Card>
  );
}

function Party({ label, name, href, linkText }: { label: string; name: string; href: string; linkText: string }) {
  return (
    <li className="flex items-center justify-between gap-3 py-2.5 last:pb-0">
      <div className="min-w-0">
        <p className="text-[13px] text-muted-foreground">{label}</p>
        <p className="text-sm font-semibold text-foreground">{name}</p>
      </div>
      <Link href={href} className="flex-none text-[13px] font-semibold text-brand hover:text-brand-strong">
        {linkText}
      </Link>
    </li>
  );
}

export function PartiesSection({ contract }: { contract: Contract }) {
  return (
    <Card id="parties-title" title={page.parties.title}>
      <ul className="mt-2 divide-y divide-border/60">
        <Party
          label={page.parties.client}
          name={contract.clientName}
          href={clientPageHref(contract.clientToken)}
          linkText={page.parties.viewClient}
        />
        <Party
          label={page.parties.driver}
          name={contract.driverName}
          href={driverPageHref(contract.driverToken)}
          linkText={page.parties.viewDriver}
        />
      </ul>
    </Card>
  );
}

export function DocumentsSection({ contract, now }: { contract: Contract; now: Date }) {
  return (
    <Card id="documents-title" title={page.documents.title}>
      <ul className="mt-2 divide-y divide-border/60">
        {contractDocuments(contract, now).map((entry) => (
          <li key={entry.key} className="flex items-center justify-between gap-3 py-3 last:pb-0">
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
