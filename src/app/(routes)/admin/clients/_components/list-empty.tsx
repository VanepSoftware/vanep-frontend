import { EmptyCard } from "@/components/admin/empty-card";
import { Button } from "@/components/ui/button";
import type { ListEmptyState } from "@/lib/admin/clients/filters";
import { interpolate, t } from "@/lib/l10n";

const empty = t("admin").clients.list.empty;

type ListEmptyProps = { state: ListEmptyState; q: string; onAction: () => void };

export function ListEmpty({ state, q, onAction }: ListEmptyProps) {
  if (state === "none") return <EmptyCard title={empty.none.title} body={empty.none.body} />;

  const { title, body, action } = empty[state];
  return (
    <EmptyCard title={interpolate(title, { q })} body={body}>
      <Button type="button" variant="outline" onClick={onAction}>
        {action}
      </Button>
    </EmptyCard>
  );
}
