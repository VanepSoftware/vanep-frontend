import { joinList } from "@/lib/admin/contracts/format";
import type { ChipTone } from "@/lib/admin/driver-compliance/tone";
import { t } from "@/lib/l10n";

import { contractStateLabel, contractStateTone } from "./contract-state";
import type { ClientListItem } from "./types";

const list = t("admin").clients.list;

export type ClientRow = {
  token: string;
  name: string;
  email: string;
  dependents: string | null;
  city: string | null;
  contract: { label: string; tone: ChipTone };
};

export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0];
}

export function formatCity(cityName: string | null, stateUf: string | null): string | null {
  return [cityName, stateUf].filter(Boolean).join(", ") || null;
}

function dependentsText(dependents: ClientListItem["dependents"]): string | null {
  if (dependents.length === 0) return null;
  if (dependents.length === 1 && dependents[0].isSelf) return list.self;
  return joinList(dependents.map((dependent) => firstName(dependent.name)));
}

export function clientRow(client: ClientListItem): ClientRow {
  return {
    token: client.token,
    name: client.name,
    email: client.email,
    dependents: dependentsText(client.dependents),
    city: formatCity(client.cityName, client.stateUf),
    contract: { label: contractStateLabel(client.contractState), tone: contractStateTone(client.contractState) },
  };
}
