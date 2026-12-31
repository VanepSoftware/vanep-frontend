import { MultiSelect } from "@/components/ui/multi-select";
import { type ContractFilters, statusChipValue, toggleSituation } from "@/lib/admin/contracts/filters";
import { SITUATION_GROUPS, situationLabel } from "@/lib/admin/contracts/situation";
import { t } from "@/lib/l10n";

const texts = t("admin").contracts.filters;

const GROUPS = SITUATION_GROUPS.map(({ group, situations }) => ({
  label: texts.groups[group],
  options: situations.map((situation) => ({ value: situation, label: situationLabel(situation) })),
}));

type StatusSelectProps = {
  draft: ContractFilters;
  onChange: (filters: ContractFilters) => void;
};

/**
 * O Status do painel: um select que abre a lista e deixa marcar vários,
 * com os status agrupados (design D5).
 */
export function StatusSelect({ draft, onChange }: StatusSelectProps) {
  return (
    <MultiSelect
      label={texts.status}
      placeholder={texts.statusPlaceholder}
      summary={statusChipValue(draft)}
      groups={GROUPS}
      selected={draft.situations}
      onToggle={(situation) => onChange(toggleSituation(draft, situation))}
    />
  );
}
