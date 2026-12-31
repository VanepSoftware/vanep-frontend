import { type PluralMessage, interpolate, plural } from "@/lib/l10n";

export type FilterBarLabels = {
  filter: string;
  filterWithCount: PluralMessage;
  clearFilters: string;
  appliedFilters: string;
  removeFilter: string;
};

export type AppliedFilter<K extends string> = { key: K; name: string; value: string };

type FilterButtonProps = {
  count: number;
  labels: FilterBarLabels;
  onOpen: () => void;
  onClear: () => void;
};

/** "Filtrar", com quantos filtros estão aplicados e o × que limpa todos. */
export function FilterButton({ count, labels, onOpen, onClear }: FilterButtonProps) {
  const base = "flex h-10 items-center gap-2 border text-sm font-medium transition-colors duration-150";

  if (count === 0) {
    return (
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={onOpen}
        className={`${base} rounded-[10px] border-border bg-background px-3.5 text-foreground hover:border-border-strong`}
      >
        <FilterIcon />
        {labels.filter}
      </button>
    );
  }

  return (
    <span className="flex">
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={plural(labels.filterWithCount, count)}
        onClick={onOpen}
        className={`${base} rounded-l-[10px] border-brand bg-brand-soft px-3.5 text-brand-strong`}
      >
        <FilterIcon />
        {labels.filter}
        <span className="inline-flex h-5 min-w-5.5 items-center justify-center rounded-full bg-brand px-1.5 text-xs font-semibold text-brand-foreground">
          {count}
        </span>
      </button>
      <button
        type="button"
        aria-label={labels.clearFilters}
        onClick={onClear}
        className={`${base} -ml-px rounded-r-[10px] border-brand bg-brand-soft px-2.5 text-brand-strong hover:bg-brand hover:text-brand-foreground`}
      >
        <CloseIcon />
      </button>
    </span>
  );
}

type FilterChipsProps<K extends string> = {
  chips: readonly AppliedFilter<K>[];
  labels: FilterBarLabels;
  onOpen: () => void;
  onRemove: (key: K) => void;
};

/** Um chip por filtro aplicado: o chip reabre o painel, e o × tira só ele. */
export function FilterChips<K extends string>({ chips, labels, onOpen, onRemove }: FilterChipsProps<K>) {
  if (chips.length === 0) return null;

  return (
    <ul aria-label={labels.appliedFilters} className="mb-4 flex flex-wrap gap-2">
      {chips.map((chip) => (
        <li key={chip.key} className="flex h-8 items-center rounded-full border border-border bg-background text-[13px]">
          <button type="button" onClick={onOpen} className="h-full rounded-l-full pl-3 pr-1.5 text-foreground hover:text-brand">
            <span className="text-muted-foreground">{chip.name}:</span> <span className="font-semibold">{chip.value}</span>
          </button>
          <button
            type="button"
            aria-label={interpolate(labels.removeFilter, { name: chip.name })}
            onClick={() => onRemove(chip.key)}
            className="flex h-full items-center rounded-r-full pl-1 pr-2.5 text-muted-foreground hover:text-foreground"
          >
            <CloseIcon />
          </button>
        </li>
      ))}
    </ul>
  );
}

function FilterIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 6h16M7 12h10M10 18h4" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  );
}
