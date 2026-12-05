import Link from "next/link";

import { Chip } from "@/components/ui/chip";
import type { ContractRow } from "@/lib/admin/contracts/row";
import { contractPageHref } from "@/lib/admin/contracts/urls";
import { t } from "@/lib/l10n";

const list = t("admin").contracts.list;

const ROW_GRID =
  "grid grid-cols-[minmax(0,1.6fr)_minmax(0,1.3fr)_minmax(0,1fr)_190px_120px_24px] items-center gap-4 px-5";
const SKELETON_ROWS = 6;

type ContractTableProps = {
  /** `null` enquanto carrega. */
  rows: ContractRow[] | null;
  /** "Atualizado" ou "Desde". */
  dateColumn: string;
};

/** A tabela da lista; a linha inteira abre o contrato. */
export function ContractTable({ rows, dateColumn }: ContractTableProps) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-border bg-background">
      <div className="min-w-220" aria-busy={rows == null}>
        <div className={`${ROW_GRID} border-b border-border py-3 text-[13px] font-medium text-muted-foreground`}>
          <span>{list.columns.client}</span>
          <span>{list.columns.driver}</span>
          <span>{list.columns.amount}</span>
          <span>{list.columns.status}</span>
          <span>{dateColumn}</span>
          <span />
        </div>
        {rows == null ? (
          <SkeletonRows />
        ) : (
          <ul aria-label={list.tableLabel}>
            {rows.map((row) => (
              <li key={row.token}>
                <Row row={row} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function Row({ row }: { row: ContractRow }) {
  return (
    <Link
      href={contractPageHref(row.token)}
      className={`${ROW_GRID} border-b border-border/60 py-3.5 text-foreground transition-colors duration-150 hover:bg-background-deep`}
    >
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold">{row.clientName}</span>
        <span className="block text-[13px] text-muted-foreground">{row.number}</span>
      </span>
      <span className="truncate text-sm">
        {row.driverName}
      </span>
      <span className="text-sm">
        <span className="block font-medium">{row.amount}</span>
        <span className="block text-[13px] text-muted-foreground">{row.installments}</span>
      </span>
      <span>
        <Chip tone={row.status.tone}>{row.status.label}</Chip>
      </span>
      <span className="text-[13px] text-muted-foreground">
        <span className="block font-medium text-foreground">{row.updated.relative}</span>
        {row.updated.exact}
      </span>
      <ChevronIcon />
    </Link>
  );
}

function SkeletonRows() {
  return (
    <div>
      <p className="sr-only">{list.loading}</p>
      {Array.from({ length: SKELETON_ROWS }, (_, index) => (
        <div key={index} aria-hidden="true" className={`${ROW_GRID} border-b border-border/60 py-4`}>
          {[0.7, 0.6, 0.45, 0.55, 0.5].map((width, cell) => (
            <span key={cell} className="h-3.5 animate-pulse rounded bg-muted" style={{ width: `${width * 100}%` }} />
          ))}
          <span />
        </div>
      ))}
    </div>
  );
}

function ChevronIcon() {
  return (
    <svg className="h-4.5 w-4.5 text-border-strong" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m9 6 6 6-6 6" />
    </svg>
  );
}
