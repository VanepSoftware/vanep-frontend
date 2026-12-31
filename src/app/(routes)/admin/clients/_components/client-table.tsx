import { ChevronRightIcon } from "lucide-react";
import Link from "next/link";

import { CopyButton } from "@/components/admin/copy-button";
import { Chip } from "@/components/ui/chip";
import { TruncatedText } from "@/components/ui/tooltip";
import type { ClientRow } from "@/lib/admin/clients/row";
import { clientPageHref } from "@/lib/admin/clients/urls";
import { interpolate, t } from "@/lib/l10n";

const list = t("admin").clients.list;

const ROW_GRID =
  "grid grid-cols-[minmax(0,1.2fr)_minmax(0,1.5fr)_minmax(0,1.1fr)_minmax(0,0.9fr)_130px_24px] items-center gap-4 px-5";
const SKELETON_ROWS = 8;

export function ClientTable({ rows }: { rows: ClientRow[] | null }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-border bg-background">
      <div className="min-w-220" aria-busy={rows == null}>
        <div className={`${ROW_GRID} border-b border-border py-3 text-[13px] font-medium text-muted-foreground`}>
          <span>{list.columns.name}</span>
          <span>{list.columns.email}</span>
          <span>{list.columns.dependents}</span>
          <span>{list.columns.city}</span>
          <span>{list.columns.contract}</span>
          <span />
        </div>
        {rows == null ? (
          <SkeletonRows />
        ) : (
          <ul aria-label={list.tableLabel}>
            {rows.map((row) => (
              <Row key={row.token} row={row} />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function Row({ row }: { row: ClientRow }) {
  const href = clientPageHref(row.token);

  return (
    <li
      className={`${ROW_GRID} relative min-h-14 border-b border-border/60 py-2 text-sm text-foreground transition-colors duration-150 last:border-b-0 hover:bg-background-deep`}
    >
      <Link
        href={href}
        className="min-w-0 font-semibold outline-none after:absolute after:inset-0 focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-brand"
      >
        <TruncatedText text={row.name} className="relative z-10" />
      </Link>
      <span className="flex min-w-0 items-center gap-1.5">
        <CellLink href={href} text={row.email} className="text-foreground/80" />
        <CopyButton
          value={row.email}
          label={interpolate(list.copyEmail, { name: row.name })}
          copiedLabel={list.copiedEmail}
          className="relative z-10"
        />
      </span>
      <OptionalText href={href} value={row.dependents} />
      <OptionalText href={href} value={row.city} />
      <span>
        <Chip tone={row.contract.tone}>{row.contract.label}</Chip>
      </span>
      <ChevronRightIcon className="size-4.5 text-border-strong" aria-hidden="true" />
    </li>
  );
}

function CellLink({ href, text, className = "" }: { href: string; text: string; className?: string }) {
  return (
    <Link href={href} tabIndex={-1} className={`relative z-10 min-w-0 ${className}`}>
      <TruncatedText text={text} />
    </Link>
  );
}

function OptionalText({ href, value }: { href: string; value: string | null }) {
  return value ? (
    <CellLink href={href} text={value} />
  ) : (
    <span className="truncate text-muted-foreground">{list.noValue}</span>
  );
}

function SkeletonRows() {
  return (
    <div>
      <p className="sr-only">{list.loading}</p>
      {Array.from({ length: SKELETON_ROWS }, (_, index) => (
        <div key={index} aria-hidden="true" className={`${ROW_GRID} h-14 border-b border-border/60 last:border-b-0`}>
          {[0.7, 0.75, 0.5, 0.6, 0.7].map((width, cell) => (
            <span key={cell} className="h-3.5 animate-pulse rounded bg-muted" style={{ width: `${width * 100}%` }} />
          ))}
          <span />
        </div>
      ))}
    </div>
  );
}
