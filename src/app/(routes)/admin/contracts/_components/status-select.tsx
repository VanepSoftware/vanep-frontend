"use client";

import { CheckIcon, ChevronDownIcon } from "lucide-react";
import { useId, useRef, useState } from "react";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { type ContractFilters, statusChipValue, toggleSituation } from "@/lib/admin/contracts/filters";
import { SITUATION_GROUPS, situationLabel } from "@/lib/admin/contracts/situation";
import type { ContractSituation } from "@/lib/admin/contracts/types";
import { t } from "@/lib/l10n";

const texts = t("admin").contracts.filters;

type StatusSelectProps = {
  draft: ContractFilters;
  /** O número de "Precisam de ação"; `null` sem contador. */
  needsActionCount: number | null;
  onChange: (filters: ContractFilters) => void;
};

/**
 * O Status do painel: um select que abre a lista e deixa marcar vários,
 * com "Precisam de ação" no topo e os status agrupados (design D5).
 */
export function StatusSelect({ draft, needsActionCount, onChange }: StatusSelectProps) {
  const labelId = useId();
  const listId = useId();
  const listRef = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const summary = statusChipValue(draft);

  const toggleNeedsAction = () => onChange({ ...draft, needsAction: !draft.needsAction });
  const toggle = (situation: ContractSituation) => onChange(toggleSituation(draft, situation));

  const onListKeyDown = (event: React.KeyboardEvent<HTMLUListElement>) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    const options = Array.from(listRef.current?.querySelectorAll<HTMLElement>('[role="option"]') ?? []);
    const index = options.indexOf(document.activeElement as HTMLElement);
    const step = event.key === "ArrowDown" ? 1 : -1;
    options[(index + step + options.length) % options.length]?.focus();
  };

  return (
    <div>
      <p id={labelId} className="mb-2 text-sm font-semibold text-foreground">
        {texts.status}
      </p>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-haspopup="listbox"
            aria-expanded={open}
            aria-controls={open ? listId : undefined}
            aria-labelledby={`${labelId} ${listId}-value`}
            className="flex h-10 w-full items-center gap-2 rounded-[10px] border border-border bg-background px-3 text-left text-sm outline-none focus-visible:border-brand data-[state=open]:border-brand"
          >
            <span id={`${listId}-value`} className={`min-w-0 flex-1 truncate ${summary ? "text-foreground" : "text-muted-foreground"}`}>
              {summary || texts.statusPlaceholder}
            </span>
            <ChevronDownIcon className="size-4 flex-none text-muted-foreground" aria-hidden="true" />
          </button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className="max-h-[min(18rem,var(--radix-popover-content-available-height))] w-(--radix-popover-trigger-width) overflow-y-auto overscroll-contain p-1"
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            listRef.current?.querySelector<HTMLElement>('[role="option"]')?.focus();
          }}
        >
          <ul
            ref={listRef}
            id={listId}
            role="listbox"
            aria-multiselectable="true"
            aria-labelledby={labelId}
            onKeyDown={onListKeyDown}
          >
            <Option label={texts.needsAction} count={needsActionCount} selected={draft.needsAction} onToggle={toggleNeedsAction} />
            {SITUATION_GROUPS.map(({ group, situations }) => (
              <li key={group} role="presentation">
                <p className="mt-1 border-t border-border px-2 pt-2 pb-1 text-xs font-semibold uppercase tracking-[0.06em] text-muted-foreground">
                  {texts.groups[group]}
                </p>
                <ul role="group" aria-label={texts.groups[group]}>
                  {situations.map((situation) => (
                    <Option
                      key={situation}
                      label={situationLabel(situation)}
                      selected={draft.situations.includes(situation)}
                      onToggle={() => toggle(situation)}
                    />
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </PopoverContent>
      </Popover>
    </div>
  );
}

function Option({
  label,
  count,
  selected,
  onToggle,
}: {
  label: string;
  count?: number | null;
  selected: boolean;
  onToggle: () => void;
}) {
  return (
    <li
      role="option"
      aria-selected={selected}
      tabIndex={-1}
      onClick={onToggle}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onToggle();
        }
      }}
      className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-sm text-foreground outline-none hover:bg-muted focus:bg-brand-soft focus:text-brand-strong"
    >
      <span
        aria-hidden="true"
        className={`flex size-4 flex-none items-center justify-center rounded border ${selected ? "border-brand bg-brand text-brand-foreground" : "border-border"}`}
      >
        {selected && <CheckIcon className="size-3" strokeWidth={3} />}
      </span>
      <span className="flex-1">{label}</span>
      {count != null && count > 0 && (
        <span className="inline-flex h-5 min-w-5.5 items-center justify-center rounded-full bg-brand-soft px-1.5 text-xs font-semibold text-brand-strong">
          {count}
        </span>
      )}
    </li>
  );
}
