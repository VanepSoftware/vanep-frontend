import { BadgeAlertIcon, BadgeCheckIcon, ChevronRightIcon } from "lucide-react";
import Link from "next/link";
import { useId } from "react";

import { Chip } from "@/components/ui/chip";
import { Tooltip } from "@/components/ui/tooltip";
import { contractStateLabel, contractStateTone } from "@/lib/admin/clients/contract-state";
import {
  addressLines,
  driverOrigin,
  driverStatus,
  formatBirthDate,
  genderLabel,
  isClientMissing,
  isDependentMissing,
  schoolAddress,
  schoolWeek,
} from "@/lib/admin/clients/details";
import type { ClientContract, ClientDependent, ClientDetails, ClientDriver } from "@/lib/admin/clients/types";
import { formatPeriod, joinList, shortContractNumber } from "@/lib/admin/contracts/format";
import { situationLabel, situationTone } from "@/lib/admin/contracts/situation";
import { contractPageHref, driverPageHref } from "@/lib/admin/contracts/urls";
import { formatCpf, formatPhone, maskCpf, maskPhone } from "@/lib/admin/driver-compliance/driver-page";
import { formatDateTime } from "@/lib/admin/driver-compliance/format";
import { interpolate, t } from "@/lib/l10n";

import { Initials } from "./client-header";
import { EmptyValue, Field, LinesField, SensitiveField, TextField } from "./fields";

const page = t("admin").clients.page;
const fields = page.fields;

const FIVE_COLUMNS = "grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2 xl:grid-cols-5";
const THREE_COLUMNS =
  "mt-4 grid grid-cols-1 gap-x-6 gap-y-4 border-t border-border/60 pt-4 md:grid-cols-2 xl:grid-cols-3";

type CardProps = { title: string; count?: number; empty?: string; flush?: boolean; children?: React.ReactNode };

function Card({ title, count, empty, flush = false, children }: CardProps) {
  const id = useId();
  return (
    <section
      aria-labelledby={id}
      className={`overflow-hidden rounded-2xl border border-border bg-background pt-6 ${flush ? "" : "px-6 pb-6"}`}
    >
      <h2 id={id} className={`font-display text-base font-bold text-foreground ${flush ? "px-6" : ""}`}>
        {title}
        {count ? <span className="font-medium text-muted-foreground"> ({count})</span> : null}
      </h2>
      {empty ? <p className="mt-3 text-sm text-muted-foreground">{empty}</p> : children}
    </section>
  );
}

export function ClientData({ client, today }: { client: ClientDetails; today: string }) {
  return (
    <Card title={page.client.title}>
      <dl className={`mt-4 ${FIVE_COLUMNS}`}>
        <TextField label={fields.email} value={client.email} icon={<EmailStatus verified={client.emailVerified} />} />
        <SensitiveField
          owner={client}
          label={fields.phone}
          value={client.phone}
          format={formatPhone}
          mask={maskPhone}
          missing={isClientMissing(client, "PHONE")}
        />
        <SensitiveField
          owner={client}
          label={fields.document}
          value={client.document}
          format={formatCpf}
          mask={maskCpf}
          missing={isClientMissing(client, "DOCUMENT")}
        />
        <TextField label={fields.birthDate} value={client.birthDate && formatBirthDate(client.birthDate, today)} />
        <TextField label={fields.gender} value={genderLabel(client.gender)} />
      </dl>
      <dl className={THREE_COLUMNS}>
        <LinesField
          label={fields.address}
          lines={client.address ? addressLines(client.address) : []}
          missing={isClientMissing(client, "ADDRESS")}
        />
        <TextField
          label={fields.lastLogin}
          value={client.lastLoginAt ? formatDateTime(client.lastLoginAt) : page.neverLoggedIn}
        />
        <TextField label={fields.terms} value={client.termsAcceptedAt && formatDateTime(client.termsAcceptedAt)} />
      </dl>
    </Card>
  );
}

function EmailStatus({ verified }: { verified: boolean }) {
  return (
    <Tooltip text={verified ? page.emailVerified : page.emailNotVerified}>
      {verified ? (
        <BadgeCheckIcon className="size-4 text-success" aria-hidden="true" />
      ) : (
        <BadgeAlertIcon className="size-4 text-warning" aria-hidden="true" />
      )}
    </Tooltip>
  );
}

export function DependentsSection({ client, today }: { client: ClientDetails; today: string }) {
  const { dependents } = client;
  return (
    <Card
      title={page.dependents.title}
      count={dependents.length}
      empty={dependents.length === 0 ? page.dependents.empty : undefined}
    >
      <ul className="divide-y divide-border">
        {dependents.map((dependent) => (
          <li key={dependent.token} className="py-5 last:pb-0">
            <DependentCard client={client} dependent={dependent} today={today} />
          </li>
        ))}
      </ul>
    </Card>
  );
}

type DependentCardProps = { client: ClientDetails; dependent: ClientDependent; today: string };

function DependentCard({ client, dependent, today }: DependentCardProps) {
  const { school } = dependent;
  const schoolLine = school && schoolAddress(school.address);
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Initials name={dependent.name} className="mr-1 size-9 text-[13px]" />
        <h3 className="text-[15px] font-semibold text-foreground">{dependent.name}</h3>
        {dependent.isSelf && <Chip tone="brand">{page.dependents.self}</Chip>}
        <Chip tone={contractStateTone(dependent.contractState)}>{contractStateLabel(dependent.contractState)}</Chip>
      </div>
      <dl className={FIVE_COLUMNS}>
        <TextField
          label={fields.birthDate}
          value={dependent.birthDate && formatBirthDate(dependent.birthDate, today)}
          missing={isDependentMissing(client, dependent.token, "BIRTH_DATE")}
        />
        <TextField label={fields.gender} value={genderLabel(dependent.gender)} />
        <SensitiveField
          owner={dependent}
          label={fields.document}
          value={dependent.document}
          format={formatCpf}
          mask={maskCpf}
        />
        <SensitiveField
          owner={dependent}
          label={fields.phone}
          value={dependent.phone}
          format={formatPhone}
          mask={maskPhone}
        />
        <TextField label={fields.email} value={dependent.email} />
      </dl>
      <dl className={THREE_COLUMNS}>
        <Field label={fields.school}>
          {school ? (
            <>
              <span className="block">{school.name}</span>
              {schoolLine && <span className="block text-[13px] text-muted-foreground">{schoolLine}</span>}
            </>
          ) : (
            <EmptyValue missing={isDependentMissing(client, dependent.token, "SCHOOL")} />
          )}
        </Field>
        <LinesField
          label={fields.pickup}
          lines={dependent.address ? addressLines(dependent.address) : []}
          missing={isDependentMissing(client, dependent.token, "ADDRESS")}
        />
        <Field label={fields.schoolDays}>
          {dependent.schoolDays.length > 0 ? (
            <SchoolWeek schoolDays={dependent.schoolDays} />
          ) : (
            <EmptyValue missing={isDependentMissing(client, dependent.token, "SCHOOL_DAYS")} />
          )}
        </Field>
      </dl>
    </>
  );
}

function SchoolWeek({ schoolDays }: Pick<ClientDependent, "schoolDays">) {
  return (
    <ul className="mt-1 grid max-w-90 grid-cols-7 gap-1 text-center">
      {schoolWeek(schoolDays).map(({ weekday, shift }) => (
        <li
          key={weekday}
          className={`rounded-lg py-1.5 ${shift ? "bg-brand-soft text-brand-strong" : "bg-muted/60 text-muted-foreground"}`}
        >
          <span className="block text-xs font-semibold">{weekday}</span>
          <span className="block text-[11px]">{shift ?? "–"}</span>
        </li>
      ))}
    </ul>
  );
}

const CONTRACT_GRID =
  "grid grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1.1fr)_minmax(0,1fr)_120px] items-center gap-4 px-6";

export function ContractsSection({ contracts }: { contracts: ClientContract[] }) {
  const { title, columns, empty } = page.contracts;
  if (contracts.length === 0) return <Card title={title} empty={empty} />;
  return (
    <Card title={title} count={contracts.length} flush>
      <div className="mt-4 overflow-x-auto border-t border-border">
        <div className="min-w-190">
          <div className={`${CONTRACT_GRID} border-b border-border py-3 text-[13px] font-medium text-muted-foreground`}>
            <span>{columns.contract}</span>
            <span>{columns.driver}</span>
            <span>{columns.period}</span>
            <span>{columns.status}</span>
            <span />
          </div>
          <ul className="divide-y divide-border/60">
            {contracts.map((contract) => (
              <ContractItem key={contract.token} contract={contract} />
            ))}
          </ul>
        </div>
      </div>
    </Card>
  );
}

function ContractItem({ contract }: { contract: ClientContract }) {
  const number = shortContractNumber(contract.token);
  const dependents = joinList(contract.dependentNames);
  return (
    <li className={`${CONTRACT_GRID} py-3 text-sm text-foreground`}>
      <span className="min-w-0">
        <span className="block font-semibold">{interpolate(page.contracts.number, { number })}</span>
        <span className="block truncate text-[13px] text-muted-foreground" title={dependents}>
          {dependents}
        </span>
      </span>
      <span className="truncate">{contract.driverName}</span>
      <span className="tabular-nums">{formatPeriod(contract)}</span>
      <span>
        <Chip tone={situationTone(contract.situation)}>{situationLabel(contract.situation)}</Chip>
      </span>
      <Link
        href={contractPageHref(contract.token)}
        aria-label={interpolate(page.contracts.viewLabel, { number })}
        className="flex items-center justify-end gap-1 text-[13px] font-semibold text-brand hover:text-brand-strong"
      >
        {page.contracts.view}
        <ChevronRightIcon className="size-3.5" aria-hidden="true" />
      </Link>
    </li>
  );
}

export function DriversSection({ drivers }: { drivers: ClientDriver[] }) {
  return (
    <Card title={page.drivers.title} empty={drivers.length === 0 ? page.drivers.empty : undefined}>
      <ul className="mt-4 divide-y divide-border/60 border-t border-border/60">
        {drivers.map((driver) => {
          const status = driverStatus(driver);
          return (
            <li key={driver.driverToken} className="flex items-center justify-between gap-4 py-3 last:pb-0">
              <div className="min-w-0">
                <Link
                  href={driverPageHref(driver.driverToken)}
                  className="text-sm font-semibold text-brand hover:text-brand-strong"
                >
                  {driver.driverName}
                </Link>
                <p className="text-[13px] text-muted-foreground">{driverOrigin(driver)}</p>
              </div>
              <Chip tone={status.tone} className="flex-none">
                {status.label}
              </Chip>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
