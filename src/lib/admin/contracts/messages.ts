import {
  ApiErrorCodes,
  type ApiProblem,
  problemMessage as resolveProblemMessage,
} from "@/lib/admin/api-problem";
import { t } from "@/lib/l10n";

const { forbidden, generic, ...contractCodes } = t("admin").contracts.errors;

/** O texto de cada código das rotas de contratos (design D13). */
export const CONTRACT_ERROR_CODES: Readonly<Partial<Record<string, string>>> = {
  ...contractCodes,
  [ApiErrorCodes.AUTH_FORBIDDEN]: forbidden,
};

/**
 * Mensagem de um erro da API nas telas de contratos: pelo `code` quando a tela
 * conhece, senão o `detail` traduzido pela API, e por fim uma mensagem genérica.
 */
export function contractProblemMessage(problem: ApiProblem): string {
  return resolveProblemMessage(problem, CONTRACT_ERROR_CODES, generic);
}
