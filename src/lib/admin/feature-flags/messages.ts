import { ApiErrorCodes, type ApiProblem, problemMessage } from "@/lib/admin/api-problem";
import { ApiProblemError } from "@/lib/admin/fetch-json";
import { t } from "@/lib/l10n";

const errors = t("admin").featureFlags.errors;

const SAVE_ERROR_CODES: Readonly<Partial<Record<string, string>>> = {
  [ApiErrorCodes.AUTH_FORBIDDEN]: errors.forbidden,
  [ApiErrorCodes.FEATURE_FLAG_NOT_FOUND]: errors.notFound,
};

function problemOf(error: unknown): ApiProblem | null {
  return error instanceof ApiProblemError ? error.problem : null;
}

/** O erro de um `PUT`: pelo `code` quando a tela conhece, senão o texto da API. */
export function saveErrorMessage(error: unknown): string {
  const problem = problemOf(error);
  return problem ? problemMessage(problem, SAVE_ERROR_CODES, errors.save) : errors.save;
}

export function isForbidden(error: unknown): boolean {
  return problemOf(error)?.code === ApiErrorCodes.AUTH_FORBIDDEN;
}

/** O token está na lista, mas a conta não existe mais (ou é de um admin). */
export function isUserNotFound(error: unknown): boolean {
  return problemOf(error)?.code === ApiErrorCodes.USER_ACCOUNT_NOT_FOUND;
}
