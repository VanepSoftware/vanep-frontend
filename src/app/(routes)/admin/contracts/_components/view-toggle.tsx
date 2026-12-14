import { t } from "@/lib/l10n";

const view = t("admin").contracts.list.view;

type ViewToggleProps = {
  needsAction: boolean;
  count: number | null;
  onChange: (needsAction: boolean) => void;
};

export function ViewToggle({ needsAction, count, onChange }: ViewToggleProps) {
  return (
    <div role="group" aria-label={view.label} className="flex h-10 gap-1 rounded-[10px] border border-border bg-background p-1">
      <Segment selected={!needsAction} onSelect={() => onChange(false)}>
        {view.all}
      </Segment>
      <Segment selected={needsAction} onSelect={() => onChange(true)}>
        {view.needsAction}
        {count !== null && count > 0 && (
          <span
            className={`inline-flex h-5 min-w-5.5 items-center justify-center rounded-full px-1.5 text-xs font-semibold ${
              needsAction ? "bg-brand text-brand-foreground" : "bg-brand-soft text-brand-strong"
            }`}
          >
            {count}
          </span>
        )}
      </Segment>
    </div>
  );
}

function Segment({ selected, onSelect, children }: { selected: boolean; onSelect: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={() => {
        if (!selected) onSelect();
      }}
      className={`flex items-center gap-2 rounded-md px-3 text-sm font-medium transition-colors duration-150 ${
        selected ? "bg-brand-soft text-brand-strong" : "text-muted-foreground hover:bg-muted hover:text-foreground"
      }`}
    >
      {children}
    </button>
  );
}
