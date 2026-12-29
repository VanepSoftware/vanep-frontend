import { EmptyCard } from "@/components/admin/empty-card";
import type { ListEmptyState } from "@/lib/admin/contracts/filters";
import { interpolate, t } from "@/lib/l10n";

const empty = t("admin").contracts.list.empty;

type ListEmptyProps = {
  state: ListEmptyState;
  q: string;
  /** "Ver todos os contratos", "Limpar busca" ou "Limpar filtros". */
  onAction: () => void;
};

/** A lista sem nenhum contrato para mostrar, com o porquê e a saída. */
export function ListEmpty({ state, q, onAction }: ListEmptyProps) {
  switch (state) {
    case "none":
      return <EmptyCard title={empty.none.title} body={empty.none.body} />;
    case "needsAction":
      return (
        <EmptyCard title={empty.needsAction.title} body={empty.needsAction.body}>
          <ActionButton label={empty.needsAction.action} onClick={onAction} />
        </EmptyCard>
      );
    case "search":
      return (
        <EmptyCard title={empty.search.title} body={interpolate(empty.search.body, { q })}>
          <ActionButton label={empty.search.action} onClick={onAction} />
        </EmptyCard>
      );
    case "filters":
      return (
        <EmptyCard title={empty.filters.title} body={empty.filters.body}>
          <ActionButton label={empty.filters.action} onClick={onAction} />
        </EmptyCard>
      );
  }
}

function ActionButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="h-10 rounded-[10px] border border-border bg-background px-4 text-sm font-semibold text-foreground transition-colors duration-150 hover:border-border-strong hover:bg-muted"
    >
      {label}
    </button>
  );
}
