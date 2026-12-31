import type { ChipTone } from "@/lib/admin/driver-compliance/tone";
import { t } from "@/lib/l10n";

import type { ClientContractState } from "./types";

const labels = t("admin").clients.contractStates;

const TONES: Record<ClientContractState, ChipTone> = {
  CONTRACTED: "success",
  SIGNING: "brand",
  ENDED: "neutral",
  NONE: "outline",
};

export function contractStateLabel(state: ClientContractState): string {
  return labels[state];
}

export function contractStateTone(state: ClientContractState): ChipTone {
  return TONES[state];
}
