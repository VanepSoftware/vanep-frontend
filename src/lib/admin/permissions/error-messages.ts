import { ApiErrorCodes, type ApiProblem, problemMessage } from "@/lib/admin/api-problem";
import { t } from "@/lib/l10n";

const messages = t("admin").permissions;

export const PERMISSION_SAVE_ERROR_CODES: Readonly<Partial<Record<string, string>>> = {
  [ApiErrorCodes.ROLE_PERMISSION_NAME_DUPLICATE]: messages.conflict,
  [ApiErrorCodes.REQUEST_CONFLICT]: messages.conflict,
};

export function permissionSaveErrorMessage(problem: ApiProblem): string {
  return problemMessage(problem, PERMISSION_SAVE_ERROR_CODES, messages.saveError);
}

export function permissionDeleteErrorMessage(problem: ApiProblem): string {
  return problemMessage(problem, undefined, messages.deleteError);
}
