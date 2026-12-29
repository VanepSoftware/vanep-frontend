import type { Blocker } from "@/lib/admin/driver-compliance/types";
import { t } from "@/lib/l10n";

/**
 * Códigos estáveis do ProblemDetail da API (RFC 9457).
 * A tela decide pelo `code`, nunca pelo status HTTP ou pelo texto do `detail`.
 */
export const ApiErrorCodes = {
  // Genéricos e framework (RFC 9457 / Spring / Security)
  VALIDATION_FAILED: "validation.failed",
  REQUEST_BODY_UNREADABLE: "request.body_unreadable",
  REQUEST_PARAMETER_INVALID: "request.parameter_invalid",
  AUTH_UNAUTHENTICATED: "auth.unauthenticated",
  AUTH_FORBIDDEN: "auth.forbidden",
  REQUEST_ROUTE_NOT_FOUND: "request.route_not_found",
  REQUEST_METHOD_NOT_ALLOWED: "request.method_not_allowed",
  REQUEST_MEDIA_TYPE_UNSUPPORTED: "request.media_type_unsupported",
  REQUEST_PAYLOAD_TOO_LARGE: "request.payload_too_large",
  REQUEST_CONFLICT: "request.conflict",
  REQUEST_UNPROCESSABLE: "request.unprocessable",
  REQUEST_RATE_LIMITED: "request.rate_limited",
  INTERNAL_ERROR: "internal.error",

  // Mídia (MediaFileService)
  MEDIA_FILE_TOO_LARGE: "media.file.too_large",
  MEDIA_MIME_NOT_ALLOWED: "media.mime.not_allowed",
  MEDIA_FILE_UNREADABLE: "media.file.unreadable",
  MEDIA_FILE_REQUIRED: "media.file.required",

  // Clientes
  CLIENT_NOT_FOUND: "client.not_found",
  CLIENT_PROFILE_NOT_FOUND: "client.profile.not_found",
  CLIENT_EMAIL_DUPLICATE: "client.email.duplicate",
  AUTH_SIGNUP_EMAIL_DUPLICATE: "auth.signup.email.duplicate",
  CLIENT_NAME_TOO_LONG: "client.name.too_long",
  CLIENT_NAME_REQUIRED: "client.name.required",
  CLIENT_EMAIL_REQUIRED: "client.email.required",
  CLIENT_ACTIVE_REQUIRED: "client.active.required",

  // Motoristas e revisão de documentos (VAN-86)
  DRIVER_NOT_FOUND: "driver.not_found",
  USER_DRIVER_PROFILE_NOT_FOUND: "user.driver_profile.not_found",
  DRIVER_ALREADY_ACTIVE: "driver.already_active",
  DRIVER_NOT_APPROVED: "driver.not_approved",
  DOCUMENT_REVIEW_REASON_CODE_REQUIRED: "document.review.reason_code_required",
  DOCUMENT_REVIEW_REASON_REQUIRED: "document.review.reason_required",
  DOCUMENT_REVIEW_FILE_REQUIRED: "document.review.file_required",
  DOCUMENT_REVIEW_FIELD_REQUIRED: "document.review.field_required",
  DOCUMENT_REVIEW_STALE: "document.review.stale",
  DOCUMENT_EXPIRES_AT_PAST: "document.expires_at.past",
  DOCUMENT_EXPIRES_AT_TOO_FAR: "document.expires_at.too_far",
  DOCUMENT_DATA_NOT_APPROVED: "document.data.not_approved",
  DOCUMENT_SUBMISSION_REVIEWED: "document.submission.reviewed",
  DOCUMENT_SUBMISSION_PENDING_EXISTS: "document.submission.pending_exists",
  DRIVER_CNH_REGISTRATION_DUPLICATE: "driver_cnh.registration.duplicate",
  DRIVER_CNH_ISSUE_DATE_FUTURE: "driver_cnh.issue_date.future",
  DRIVER_ONBOARDING_DOCUMENTS_NOT_APPROVED: "driver.onboarding.documents_not_approved",
  DRIVER_ONBOARDING_NOT_UNDER_REVIEW: "driver.onboarding.not_under_review",
  DRIVER_REJECTION_REASON_REQUIRED: "driver.rejection.reason.required",
  VEHICLE_PLATE_DUPLICATE: "vehicle.plate.duplicate",

  // Contratos (VAN-31, VAN-32 e VAN-125)
  CONTRACT_NOT_FOUND: "contract.not_found",
  CONTRACT_ACTIVE_CONFLICT: "contract.active_conflict",
  CONTRACT_STATUS_REQUIRED: "contract.status.required",
  CONTRACT_STATUS_INVALID_TRANSITION: "contract.status.invalid_transition",
  CONTRACT_STATUS_REQUIRES_SUCCESSOR: "contract.status.requires_successor",
  CONTRACT_DOCUMENT_NOT_FOUND: "contract.document.not_found",
  CONTRACT_DOCUMENT_NOT_READY: "contract.document.not_ready",
  CONTRACT_DOCUMENT_ALREADY_READY: "contract.document.already_ready",
  CONTRACT_DOCUMENT_RENDER_IN_PROGRESS: "contract.document.render_in_progress",
  CONTRACT_SIGNATURE_DISABLED: "contract.signature.disabled",
  CONTRACT_SIGNATURE_ALREADY_SENT: "contract.signature.already_sent",
  CONTRACT_SIGNATURE_SEND_IN_PROGRESS: "contract.signature.send_in_progress",
  CONTRACT_SIGNATURE_NOT_AWAITING: "contract.signature.not_awaiting",
  CONTRACT_SIGNATURE_REQUIRED: "contract.signature.required",
  CONTRACT_SIGNATURE_ALREADY_SIGNED: "contract.signature.already_signed",
  CONTRACT_SIGNATURE_NOT_SIGNED: "contract.signature.not_signed",
  CONTRACT_SIGNATURE_PROVIDER_UNAVAILABLE: "contract.signature.provider_unavailable",
  CONTRACT_SIGNATURE_CANCEL_FIRST: "contract.signature.cancel_first",

  // Cargos e permissões
  ROLE_PERMISSION_NAME_DUPLICATE: "role_permission.name.duplicate",
  ROLE_PERMISSION_NOT_FOUND: "role_permission.not_found",
  ROLE_NOT_FOUND: "role.not_found",

  // Feature flags (VAN-83)
  FEATURE_FLAG_NOT_FOUND: "feature_flag.not_found",
  USER_ACCOUNT_NOT_FOUND: "user.account.not_found",

  // Auth e perfil
  AUTH_SIGNUP_DOCUMENT_DUPLICATE: "auth.signup.document.duplicate",
  AUTH_ERROR_INVALID_CODE: "auth.error.invalid_code",
  AUTH_ERROR_INVALID_SIGNUP_TICKET: "auth.error.invalid_signup_ticket",
  USER_PROFILE_NAME_COOLDOWN: "user.profile.name.cooldown",
  USER_PROFILE_PHONE_COOLDOWN: "user.profile.phone.cooldown",
  USER_PROFILE_EMAIL_COOLDOWN: "user.profile.email.cooldown",
  USER_PROFILE_EMAIL_RESEND_COOLDOWN: "user.profile.email.resend.cooldown",
  USER_PROFILE_FIELD_NULL: "user.profile.field.null",
  USER_PROFILE_PHONE_BLANK: "user.profile.phone.blank",
  USER_PROFILE_EMAIL_SAME: "user.profile.email.same",
  USER_PROFILE_EMAIL_INVALID: "user.profile.email.invalid",
  USER_EMAIL_PLUS_NOT_ALLOWED: "user.email.plus_not_allowed",
  USER_PROFILE_EMAIL_REQUIRED: "user.profile.email.required",
  USER_PROFILE_NAME_TOO_LONG: "user.profile.name.too_long",
  USER_PROFILE_PHONE_TOO_LONG: "user.profile.phone.too_long",
  USER_PROFILE_EMAIL_TOO_LONG: "user.profile.email.too_long",
} as const;

export type ApiProblemCode = (typeof ApiErrorCodes)[keyof typeof ApiErrorCodes];

export type FieldProblem = {
  field: string | null;
  code: string | null;
  message: string;
};

export type ApiProblem = {
  status: number;
  /** Código enviado pela API, sem whitelist nem dedução por status; `null` quando ausente. */
  code: string | null;
  detail: string | null;
  /** O campo do corpo que a API recusou: nos erros de regra e no primeiro erro de formato. */
  field: string | null;
  /** Os erros de formato do corpo (Bean Validation), um por campo, já em pt-BR. */
  errors: FieldProblem[];
  /** Só no 422 `driver.onboarding.documents_not_approved`. */
  blockers: Blocker[];
  /** Instante ISO-8601 enviado pela API em erros de cooldown ou limite de tentativas. */
  retryAfter: string | null;
  /** Campos de extensão do ProblemDetail fora do conjunto conhecido. */
  extras?: Record<string, unknown>;
};

const STANDARD_KEYS = new Set([
  "type",
  "title",
  "status",
  "detail",
  "instance",
  "code",
  "field",
  "errors",
  "blockers",
  "retryAfter",
]);

function nonEmptyString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}

function fieldProblems(value: unknown): FieldProblem[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item: unknown) => {
    if (!item || typeof item !== "object") return [];
    const { field, code, message } = item as Record<string, unknown>;
    const cleanMessage = nonEmptyString(message);
    if (!cleanMessage) return [];
    return [
      {
        field: nonEmptyString(field),
        code: nonEmptyString(code),
        message: cleanMessage,
      },
    ];
  });
}

function extractExtras(raw: Record<string, unknown>): Record<string, unknown> | undefined {
  const extras: Record<string, unknown> = {};
  let hasExtras = false;
  for (const [key, value] of Object.entries(raw)) {
    if (!STANDARD_KEYS.has(key)) {
      extras[key] = value;
      hasExtras = true;
    }
  }
  return hasExtras ? extras : undefined;
}

/** Cria um problema sem corpo (usado em falha de rede ou resposta sem JSON). */
export function emptyApiProblem(status: number): ApiProblem {
  return {
    status,
    code: null,
    detail: null,
    field: null,
    errors: [],
    blockers: [],
    retryAfter: null,
  };
}

/** Normaliza um objeto ProblemDetail de forma tolerante, preservando `code` como enviado pela API. */
export function normalizeApiProblem(data: unknown, fallbackStatus = 500): ApiProblem {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return emptyApiProblem(fallbackStatus);
  }

  const raw = data as Record<string, unknown>;
  const status = typeof raw.status === "number" ? raw.status : fallbackStatus;
  const extras = extractExtras(raw);

  return {
    status,
    code: nonEmptyString(raw.code),
    detail: nonEmptyString(raw.detail),
    field: nonEmptyString(raw.field),
    errors: fieldProblems(raw.errors),
    blockers: Array.isArray(raw.blockers) ? (raw.blockers as Blocker[]) : [],
    retryAfter: nonEmptyString(raw.retryAfter),
    ...(extras ? { extras } : {}),
  };
}

/** Lê o corpo de uma resposta de erro. Um corpo vazio ou que não é JSON vira um problema sem código. */
export async function readApiProblem(response: Response): Promise<ApiProblem> {
  try {
    const text = await response.text();
    if (!text.trim()) return emptyApiProblem(response.status);
    const parsed: unknown = JSON.parse(text);
    return normalizeApiProblem(parsed, response.status);
  } catch {
    return emptyApiProblem(response.status);
  }
}

const common = t("common");

const COMMON_ERROR_MESSAGES: Readonly<Record<string, string>> = {
  [ApiErrorCodes.AUTH_UNAUTHENTICATED]: common.unauthenticated,
  [ApiErrorCodes.AUTH_FORBIDDEN]: common.forbidden,
  [ApiErrorCodes.REQUEST_RATE_LIMITED]: common.rateLimited,
  [ApiErrorCodes.INTERNAL_ERROR]: common.internalError,
};

/**
 * Resolve a mensagem para exibir ao usuário a partir de um `ApiProblem`:
 * 1. `code` no mapa da tela (`byCode`), quando conhecido;
 * 2. `detail` enviado pela API (ou primeiro erro de validação);
 * 3. mensagem padrão do código em `messages/pt-BR.ts` (`t("common")`);
 * 4. `fallback` da tela ou `t("common").internalError`.
 */
export function problemMessage(
  problem: ApiProblem,
  byCode?: Partial<Record<string, string>>,
  fallback?: string,
): string {
  if (problem.code && byCode && byCode[problem.code]) {
    return byCode[problem.code]!;
  }
  if (problem.detail) {
    return problem.detail;
  }
  if (problem.code === ApiErrorCodes.VALIDATION_FAILED && problem.errors.length > 0) {
    return problem.errors[0].message;
  }
  if (problem.code && problem.code in COMMON_ERROR_MESSAGES) {
    return COMMON_ERROR_MESSAGES[problem.code];
  }
  return fallback ?? common.internalError;
}
