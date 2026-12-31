import { EmptyCard } from "@/components/admin/empty-card";
import type { ListEmptyState } from "@/lib/admin/clients/filters";
import { interpolate, t } from "@/lib/l10n";

const empty = t("admin").clients.list.empty;

type ListEmptyProps = { state: ListEmptyState; q: string; onAction: () => void };

export function ListEmpty({ state, q, onAction }: ListEmptyProps) {
  if (state === "none") return <EmptyCard title={empty.none.title} body={empty.none.body} />;

  const { title, body, action } = empty[state];
  return (
    <EmptyCard title={interpolate(title, { q })} body={body}>
      <button
        type="button"
        onClick={onAction}
        className="h-10 rounded-[10px] border border-border bg-background px-4 text-sm font-semibold text-foreground transition-colors duration-150 hover:border-border-strong hover:bg-muted"
      >
        {action}
      </button>
    </EmptyCard>
  );
}
