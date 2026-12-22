import { describe, expect, it } from "vitest";

import {
  ApiErrorCodes,
  emptyApiProblem,
  normalizeApiProblem,
  problemMessage,
  readApiProblem,
} from "@/lib/admin/api-problem";
import {
  clientDeleteErrorMessage,
  clientEditErrorMessage,
  clientPhotoErrorMessage,
} from "@/lib/admin/clients/error-messages";
import {
  permissionDeleteErrorMessage,
  permissionSaveErrorMessage,
} from "@/lib/admin/permissions/error-messages";
import { t } from "@/lib/l10n";

const common = t("common");
const clientsMessages = t("admin").clients;
const permissionsMessages = t("admin").permissions;

describe("api-problem", () => {
  describe("normalizeApiProblem", () => {
    it("normalizes full RFC 9457 ProblemDetail with errors, retryAfter ISO string, and extras", () => {
      const normalized = normalizeApiProblem({
        type: "about:blank",
        title: "Bad Request",
        status: 400,
        detail: "Verifique os campos.",
        code: "validation.failed",
        field: "name",
        retryAfter: "2026-12-02T15:04:05Z",
        errors: [
          { field: "name", code: "client.name.required", message: "Nome é obrigatório." },
          { field: "email", message: "E-mail inválido." },
        ],
        extraProperty: 123,
      });

      expect(normalized).toEqual({
        status: 400,
        code: "validation.failed",
        detail: "Verifique os campos.",
        field: "name",
        retryAfter: "2026-12-02T15:04:05Z",
        errors: [
          { field: "name", code: "client.name.required", message: "Nome é obrigatório." },
          { field: "email", code: null, message: "E-mail inválido." },
        ],
        blockers: [],
        extras: { extraProperty: 123 },
      });
    });

    it("preserves unknown codes as-is without whitelist filtering", () => {
      const normalized = normalizeApiProblem({ code: "custom.domain.error", detail: "Erro" }, 422);
      expect(normalized.code).toBe("custom.domain.error");
      expect(normalized.status).toBe(422);
    });

    it("keeps code as null when absent or blank without inventing one from status", () => {
      expect(normalizeApiProblem({}, 403).code).toBeNull();
      expect(normalizeApiProblem({ code: "   " }, 404).code).toBeNull();
      expect(normalizeApiProblem(null, 500)).toEqual(emptyApiProblem(500));
      expect(normalizeApiProblem(["bad"], 400)).toEqual(emptyApiProblem(400));
    });

    it("ignores non-string retryAfter values and keeps ISO-8601 strings", () => {
      expect(normalizeApiProblem({ retryAfter: 60 }, 429).retryAfter).toBeNull();
      expect(normalizeApiProblem({ retryAfter: "  " }, 429).retryAfter).toBeNull();
      expect(
        normalizeApiProblem({ retryAfter: " 2026-12-02T15:04:05Z " }, 409).retryAfter,
      ).toBe("2026-12-02T15:04:05Z");
    });

    it("filters out malformed entries in errors array", () => {
      const normalized = normalizeApiProblem({
        status: 400,
        code: "validation.failed",
        errors: [
          "invalid",
          null,
          { field: "name" },
          { field: "email", code: "invalid", message: "E-mail inválido." },
        ],
      });
      expect(normalized.errors).toEqual([
        { field: "email", code: "invalid", message: "E-mail inválido." },
      ]);
    });
  });

  describe("readApiProblem", () => {
    it("reads a valid JSON ProblemDetail response", async () => {
      const response = new Response(
        JSON.stringify({
          status: 409,
          code: ApiErrorCodes.CLIENT_EMAIL_DUPLICATE,
          detail: "E-mail já cadastrado.",
        }),
        {
          status: 409,
          headers: { "Content-Type": "application/problem+json" },
        },
      );

      const problem = await readApiProblem(response);
      expect(problem).toEqual({
        status: 409,
        code: ApiErrorCodes.CLIENT_EMAIL_DUPLICATE,
        detail: "E-mail já cadastrado.",
        field: null,
        errors: [],
        blockers: [],
        retryAfter: null,
      });
    });

    it("returns an empty problem for empty, non-JSON, or unreadable bodies", async () => {
      expect(await readApiProblem(new Response("", { status: 401 }))).toEqual(emptyApiProblem(401));
      expect(await readApiProblem(new Response("<html>502</html>", { status: 502 }))).toEqual(
        emptyApiProblem(502),
      );
      const broken = {
        status: 500,
        text: () => Promise.reject(new Error("stream broke")),
      } as unknown as Response;
      expect(await readApiProblem(broken)).toEqual(emptyApiProblem(500));
    });
  });

  describe("problemMessage", () => {
    it("resolves in order: screen code map, API detail, validation error, common message, fallback", () => {
      expect(
        problemMessage(
          normalizeApiProblem(
            { code: ApiErrorCodes.CLIENT_EMAIL_DUPLICATE, detail: "Da API" },
            409,
          ),
          { [ApiErrorCodes.CLIENT_EMAIL_DUPLICATE]: "Da tela" },
          "Fallback",
        ),
      ).toBe("Da tela");

      expect(
        problemMessage(
          normalizeApiProblem({ code: "unknown.code", detail: "Mensagem da API" }, 400),
          { [ApiErrorCodes.CLIENT_EMAIL_DUPLICATE]: "Da tela" },
          "Fallback",
        ),
      ).toBe("Mensagem da API");

      expect(
        problemMessage(
          normalizeApiProblem(
            {
              code: ApiErrorCodes.VALIDATION_FAILED,
              errors: [{ field: "name", message: "Nome é obrigatório." }],
            },
            400,
          ),
          undefined,
          "Fallback",
        ),
      ).toBe("Nome é obrigatório.");

      expect(
        problemMessage(normalizeApiProblem({ code: ApiErrorCodes.AUTH_UNAUTHENTICATED }, 401)),
      ).toBe(common.unauthenticated);
      expect(problemMessage(normalizeApiProblem({ code: ApiErrorCodes.AUTH_FORBIDDEN }, 403))).toBe(
        common.forbidden,
      );
      expect(
        problemMessage(normalizeApiProblem({ code: ApiErrorCodes.REQUEST_RATE_LIMITED }, 429)),
      ).toBe(common.rateLimited);
      expect(problemMessage(normalizeApiProblem({ code: ApiErrorCodes.INTERNAL_ERROR }, 500))).toBe(
        common.internalError,
      );

      expect(problemMessage(emptyApiProblem(500), undefined, "Fallback da tela")).toBe(
        "Fallback da tela",
      );
      expect(problemMessage(emptyApiProblem(500))).toBe(common.internalError);
    });
  });

  describe("admin screen error message mappings", () => {
    it("maps client edit errors (known code, unknown code with detail, generic fallback)", () => {
      expect(
        clientEditErrorMessage(
          normalizeApiProblem({ code: ApiErrorCodes.CLIENT_EMAIL_DUPLICATE }, 409),
        ),
      ).toBe(clientsMessages.editConflict);
      expect(
        clientEditErrorMessage(
          normalizeApiProblem(
            { code: ApiErrorCodes.USER_PROFILE_EMAIL_RESEND_COOLDOWN, detail: "Da API" },
            409,
          ),
        ),
      ).toBe(clientsMessages.emailResendCooldown);
      expect(
        clientEditErrorMessage(
          normalizeApiProblem({ code: "client.other", detail: "Detalhe da API" }, 400),
        ),
      ).toBe("Detalhe da API");
      expect(clientEditErrorMessage(emptyApiProblem(500))).toBe(clientsMessages.editError);
    });

    it("maps client photo media.* codes, unknown code with detail, and generic fallback", () => {
      expect(
        clientPhotoErrorMessage(
          normalizeApiProblem({ code: ApiErrorCodes.MEDIA_FILE_TOO_LARGE }, 413),
        ),
      ).toBe(clientsMessages.photoTooLarge);
      expect(
        clientPhotoErrorMessage(
          normalizeApiProblem({ code: ApiErrorCodes.MEDIA_MIME_NOT_ALLOWED }, 400),
        ),
      ).toBe(clientsMessages.photoInvalidType);
      expect(
        clientPhotoErrorMessage(
          normalizeApiProblem({ code: ApiErrorCodes.MEDIA_FILE_UNREADABLE }, 400),
        ),
      ).toBe(clientsMessages.photoInvalidType);
      expect(
        clientPhotoErrorMessage(
          normalizeApiProblem({ code: ApiErrorCodes.MEDIA_FILE_REQUIRED }, 400),
        ),
      ).toBe(clientsMessages.photoRequired);
      expect(
        clientPhotoErrorMessage(
          normalizeApiProblem({ code: "media.other", detail: "Erro de mídia" }, 400),
        ),
      ).toBe("Erro de mídia");
      expect(clientPhotoErrorMessage(emptyApiProblem(500))).toBe(clientsMessages.photoUploadError);
    });

    it("maps client delete fallback and detail", () => {
      expect(
        clientDeleteErrorMessage(
          normalizeApiProblem({ code: "client.in_use", detail: "Cliente em uso" }, 409),
        ),
      ).toBe("Cliente em uso");
      expect(clientDeleteErrorMessage(emptyApiProblem(500))).toBe(clientsMessages.deleteError);
    });

    it("maps permission save and delete errors", () => {
      expect(
        permissionSaveErrorMessage(
          normalizeApiProblem({ code: ApiErrorCodes.ROLE_PERMISSION_NAME_DUPLICATE }, 409),
        ),
      ).toBe(permissionsMessages.conflict);
      expect(
        permissionSaveErrorMessage(
          normalizeApiProblem({ code: "permission.other", detail: "Detalhe" }, 400),
        ),
      ).toBe("Detalhe");
      expect(permissionSaveErrorMessage(emptyApiProblem(500))).toBe(permissionsMessages.saveError);
      expect(permissionDeleteErrorMessage(emptyApiProblem(500))).toBe(
        permissionsMessages.deleteError,
      );
    });
  });
});
