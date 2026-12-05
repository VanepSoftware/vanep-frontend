import type { ChipTone } from "@/lib/admin/driver-compliance/tone";
import { formatShortDateTime } from "@/lib/admin/driver-compliance/format";
import { interpolate, t } from "@/lib/l10n";

import { formatRelativeUpdate, formatShortInstallments, formatShortMoney, shortContractNumber } from "./format";
import { situationLabel, situationOf, situationTone } from "./situation";
import type { Contract } from "./types";

const list = t("admin").contracts.list;

/** O que uma linha da lista mostra (design D11 e o canvas "Contratos — lista"). */
export type ContractRow = {
  token: string;
  clientName: string;
  number: string;
  driverName: string;
  amount: string;
  installments: string;
  status: { label: string; tone: ChipTone };
  updated: { relative: string; exact: string };
};

export function contractRow(contract: Contract, now: Date): ContractRow {
  const situation = situationOf(contract);
  return {
    token: contract.token,
    clientName: contract.clientName,
    number: interpolate(list.contractNumber, { number: shortContractNumber(contract.token) }),
    driverName: contract.driverName,
    amount: formatShortMoney(contract.totalAmount),
    installments: formatShortInstallments(contract),
    status: { label: situationLabel(situation), tone: situationTone(situation) },
    updated: {
      relative: formatRelativeUpdate(contract.updatedAt, now),
      exact: formatShortDateTime(contract.updatedAt),
    },
  };
}
