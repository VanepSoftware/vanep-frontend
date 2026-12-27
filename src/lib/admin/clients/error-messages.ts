import { ApiErrorCodes, type ApiProblem, problemMessage } from "@/lib/admin/api-problem";
import { t } from "@/lib/l10n";

const messages = t("admin").clients;

export const CLIENT_EDIT_ERROR_CODES: Readonly<Partial<Record<string, string>>> = {
  [ApiErrorCodes.CLIENT_EMAIL_DUPLICATE]: messages.editConflict,
  [ApiErrorCodes.AUTH_SIGNUP_EMAIL_DUPLICATE]: messages.editConflict,
  [ApiErrorCodes.REQUEST_CONFLICT]: messages.editConflict,
  [ApiErrorCodes.USER_PROFILE_EMAIL_RESEND_COOLDOWN]: messages.emailResendCooldown,
  [ApiErrorCodes.AUTH_FORBIDDEN]: messages.editForbidden,
  [ApiErrorCodes.CLIENT_NOT_FOUND]: messages.editNotFound,
  [ApiErrorCodes.CLIENT_PROFILE_NOT_FOUND]: messages.editNotFound,
};

export const CLIENT_PHOTO_ERROR_CODES: Readonly<Partial<Record<string, string>>> = {
  [ApiErrorCodes.MEDIA_FILE_TOO_LARGE]: messages.photoTooLarge,
  [ApiErrorCodes.MEDIA_MIME_NOT_ALLOWED]: messages.photoInvalidType,
  [ApiErrorCodes.MEDIA_FILE_UNREADABLE]: messages.photoInvalidType,
  [ApiErrorCodes.MEDIA_FILE_REQUIRED]: messages.photoRequired,
  [ApiErrorCodes.AUTH_FORBIDDEN]: messages.editForbidden,
  [ApiErrorCodes.CLIENT_NOT_FOUND]: messages.editNotFound,
  [ApiErrorCodes.CLIENT_PROFILE_NOT_FOUND]: messages.editNotFound,
};

export function clientEditErrorMessage(problem: ApiProblem): string {
  return problemMessage(problem, CLIENT_EDIT_ERROR_CODES, messages.editError);
}

export function clientPhotoErrorMessage(problem: ApiProblem): string {
  return problemMessage(problem, CLIENT_PHOTO_ERROR_CODES, messages.photoUploadError);
}

export function clientDeleteErrorMessage(problem: ApiProblem): string {
  return problemMessage(problem, undefined, messages.deleteError);
}
