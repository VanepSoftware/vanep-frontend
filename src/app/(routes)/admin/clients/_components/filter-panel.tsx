"use client";

import { useId } from "react";

import { FilterDrawer } from "@/components/admin/filter-drawer";
import { MultiSelect } from "@/components/ui/multi-select";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { contractStateLabel } from "@/lib/admin/clients/contract-state";
import {
  type ClientFilters,
  EMPTY_FILTERS,
  SINCE_RANGES,
  activeFilterCount,
  contractStatesSummary,
  isSinceRange,
  toggleContractState,
} from "@/lib/admin/clients/filters";
import { CLIENT_CONTRACT_STATES } from "@/lib/admin/clients/types";
import { t } from "@/lib/l10n";

const texts = t("admin").clients.filters;

const CONTRACT_GROUPS = [
  { options: CLIENT_CONTRACT_STATES.map((state) => ({ value: state, label: contractStateLabel(state) })) },
];

type FilterPanelProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  applied: ClientFilters;
  onApply: (filters: ClientFilters) => void;
};

export function FilterPanel({ open, onOpenChange, applied, onApply }: FilterPanelProps) {
  const sinceId = useId();

  return (
    <FilterDrawer
      open={open}
      onOpenChange={onOpenChange}
      applied={applied}
      labels={texts}
      countOf={activeFilterCount}
      clear={() => EMPTY_FILTERS}
      onApply={(next) => onApply({ ...next, page: 0 })}
    >
      {(draft, setDraft) => (
        <>
          <MultiSelect
            label={texts.contract}
            placeholder={texts.contractPlaceholder}
            summary={contractStatesSummary(draft)}
            groups={CONTRACT_GROUPS}
            selected={draft.contractStates}
            onToggle={(state) => setDraft(toggleContractState(draft, state))}
          />

          <div>
            <label htmlFor={sinceId} className="mb-2 block text-sm font-semibold text-foreground">
              {texts.since}
            </label>
            <Select
              value={draft.since}
              onValueChange={(since) => isSinceRange(since) && setDraft({ ...draft, since })}
            >
              <SelectTrigger
                id={sinceId}
                className="w-full rounded-[10px] border-border bg-background shadow-none focus-visible:border-brand focus-visible:ring-0 data-[size=default]:h-10 dark:bg-background dark:hover:bg-background"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper" className="w-(--radix-select-trigger-width)">
                {SINCE_RANGES.map((range) => (
                  <SelectItem key={range} value={range}>
                    {texts.sinceOptions[range]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </>
      )}
    </FilterDrawer>
  );
}
