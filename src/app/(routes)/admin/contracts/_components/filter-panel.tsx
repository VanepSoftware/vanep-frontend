"use client";

import { FilterDrawer } from "@/components/admin/filter-drawer";
import { type ContractFilters, UPDATED_RANGES, activeFilterCount, clearFilters } from "@/lib/admin/contracts/filters";
import { t } from "@/lib/l10n";

import { DriverCombobox } from "./driver-combobox";
import { StatusSelect } from "./status-select";

const texts = t("admin").contracts.filters;

type FilterPanelProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Os filtros aplicados: o painel abre com uma cópia (rascunho). */
  applied: ContractFilters;
  onApply: (filters: ContractFilters) => void;
};

/**
 * O painel lateral "Filtros" (design D5 e D17). Trabalha num rascunho: só
 * "Aplicar filtros" muda a lista; fechar de outro jeito descarta.
 */
export function FilterPanel({ open, onOpenChange, applied, onApply }: FilterPanelProps) {
  return (
    <FilterDrawer
      open={open}
      onOpenChange={onOpenChange}
      applied={applied}
      labels={texts}
      countOf={activeFilterCount}
      clear={clearFilters}
      onApply={(next) => onApply({ ...next, page: 0 })}
    >
      {(draft, setDraft) => (
        <>
          <StatusSelect draft={draft} onChange={setDraft} />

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
        </>
      )}
    </FilterDrawer>
  );
}
