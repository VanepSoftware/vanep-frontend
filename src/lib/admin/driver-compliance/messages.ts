import {
  ApiErrorCodes,
  type ApiProblem,
  problemMessage as resolveProblemMessage,
} from "@/lib/admin/api-problem";
import { t } from "@/lib/l10n";

const { forbidden, generic, ...driverReviewCodes } = t("admin").driverReview.errors;

export const DRIVER_REVIEW_ERROR_CODES: Readonly<Partial<Record<string, string>>> = {
  ...driverReviewCodes,
  [ApiErrorCodes.AUTH_FORBIDDEN]: forbidden,
};

/**
 * Mensagem de um erro da API para a revisão de motoristas: pelo `code` quando
 * a tela conhece, senão o `detail` traduzido pela API, e por fim uma mensagem genérica.
 */
export function problemMessage(problem: ApiProblem): string {
  return resolveProblemMessage(problem, DRIVER_REVIEW_ERROR_CODES, generic);
}
