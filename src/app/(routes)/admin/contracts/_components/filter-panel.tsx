"use client";

import { Dialog } from "radix-ui";
import { useState } from "react";

import {
  type ContractFilters,
  UPDATED_RANGES,
  activeFilterCount,
  clearFilters,
  toggleSituation,
} from "@/lib/admin/contracts/filters";
import { SITUATION_GROUPS, situationLabel } from "@/lib/admin/contracts/situation";
import { t } from "@/lib/l10n";

import { DriverCombobox } from "./driver-combobox";

const texts = t("admin").contracts.filters;

type FilterPanelProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Os filtros aplicados: o painel abre com uma cópia (rascunho). */
  applied: ContractFilters;
  /** O número de "Precisam de ação"; `null` sem contador. */
  needsActionCount: number | null;
  onApply: (filters: ContractFilters) => void;
};

/**
 * O painel lateral "Filtros" (design D5 e D17). Trabalha num rascunho: só
 * "Aplicar filtros" muda a lista; fechar de outro jeito descarta.
 */
export function FilterPanel({ open, onOpenChange, applied, needsActionCount, onApply }: FilterPanelProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-foreground/30 backdrop-blur-sm" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-border bg-background shadow-2xl outline-none"
        >
          {open && <PanelBody applied={applied} needsActionCount={needsActionCount} onApply={onApply} />}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function PanelBody({
  applied,
  needsActionCount,
  onApply,
}: Pick<FilterPanelProps, "applied" | "needsActionCount" | "onApply">) {
  const [draft, setDraft] = useState(applied);
  const count = activeFilterCount(draft);

  return (
    <>
      <header className="flex items-center justify-between gap-4 border-b border-border px-6 py-5">
        <Dialog.Title className="flex items-center gap-2 font-display text-lg font-bold text-foreground">
          {texts.title}
          {count > 0 && <CountBadge count={count} />}
        </Dialog.Title>
        <Dialog.Close
          aria-label={texts.close}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </Dialog.Close>
      </header>

      <div className="flex-1 space-y-8 overflow-y-auto px-6 py-6">
        <fieldset>
          <legend className="mb-2 text-sm font-semibold text-foreground">{texts.status}</legend>
          <CheckOption
            label={texts.needsAction}
            count={needsActionCount}
            checked={draft.needsAction}
            onChange={() => setDraft({ ...draft, needsAction: !draft.needsAction })}
          />
          {SITUATION_GROUPS.map(({ group, situations }) => (
            <div key={group} className="mt-3">
              <p className="mb-1 text-xs font-semibold uppercase tracking-[0.06em] text-muted-foreground">
                {texts.groups[group]}
              </p>
              {situations.map((situation) => (
                <CheckOption
                  key={situation}
                  label={situationLabel(situation)}
                  checked={draft.situations.includes(situation)}
                  onChange={() => setDraft(toggleSituation(draft, situation))}
                />
              ))}
            </div>
          ))}
        </fieldset>

        <DriverCombobox value={draft.driver} onChange={(driver) => setDraft({ ...draft, driver })} />

        <fieldset>
          <legend className="mb-2 text-sm font-semibold text-foreground">{texts.updated}</legend>
          {UPDATED_RANGES.map((range) => (
            <label key={range} className="flex cursor-pointer items-center gap-3 py-2 text-sm text-foreground">
              <input
                type="radio"
                name="contracts-updated"
                checked={draft.updated === range}
                onChange={() => setDraft({ ...draft, updated: range })}
                className="h-4.5 w-4.5 accent-brand"
              />
              {texts.updatedOptions[range]}
            </label>
          ))}
        </fieldset>
      </div>

      <footer className="flex items-center justify-between gap-3 border-t border-border px-6 py-4">
        <button
          type="button"
          onClick={() => setDraft(clearFilters(draft))}
          className="h-10 rounded-[10px] px-3 text-sm font-semibold text-foreground hover:bg-muted"
        >
          {texts.clearAll}
        </button>
        <button
          type="button"
          onClick={() => onApply({ ...draft, page: 0 })}
          className="h-10 rounded-[10px] bg-brand px-4 text-sm font-semibold text-brand-foreground hover:bg-brand-strong"
        >
          {texts.apply}
        </button>
      </footer>
    </>
  );
}

function CheckOption({
  label,
  count,
  checked,
  onChange,
}: {
  label: string;
  count?: number | null;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-3 py-2 text-sm text-foreground">
      <input type="checkbox" checked={checked} onChange={onChange} className="h-4.5 w-4.5 accent-brand" />
      <span className="flex-1">{label}</span>
      {count != null && count > 0 && <CountBadge count={count} />}
    </label>
  );
}

function CountBadge({ count }: { count: number }) {
  return (
    <span className="inline-flex h-5 min-w-5.5 items-center justify-center rounded-full bg-brand-soft px-1.5 text-xs font-semibold text-brand-strong">
      {count}
    </span>
  );
}
