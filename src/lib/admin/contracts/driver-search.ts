import type { DriverComplianceRow } from "@/lib/admin/driver-compliance/types";
import { parseSpringPage } from "@/lib/admin/spring-page";
import { t } from "@/lib/l10n";

const noName = t("admin").driverReview.noName;

/** A busca de motoristas começa a partir de 2 letras (design D17). */
export const DRIVER_SEARCH_MIN_CHARS = 2;

export type DriverOption = { token: string; name: string; detail: string | null };

/** O termo a buscar, ou `null` enquanto é curto demais. */
export function driverSearchTerm(text: string): string | null {
  const q = text.trim();
  return q.length >= DRIVER_SEARCH_MIN_CHARS ? q : null;
}

/** As opções do combobox: o nome e, embaixo, o e-mail ou a cidade. */
export function driverOptions(data: unknown): DriverOption[] {
  return parseSpringPage<DriverComplianceRow>(data).content.map((row) => ({
    token: row.token,
    name: row.name ?? noName,
    detail: row.email ?? row.city,
  }));
}
