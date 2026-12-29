import { describe, expect, it } from "vitest";

import { emptyApiProblem } from "@/lib/admin/api-problem";
import { isForbidden, isUserNotFound, saveErrorMessage } from "@/lib/admin/feature-flags/messages";
import {
  type FlagDraft,
  audienceOf,
  audienceText,
  draftError,
  draftOf,
  draftRequest,
  listFooter,
  percentageInput,
  saveConfirmation,
  toggleRequest,
  turnOnConfirmation,
} from "@/lib/admin/feature-flags/settings";
import type { FeatureFlagSetting, FlagUser } from "@/lib/admin/feature-flags/types";
import { userDetail, userOptions, userSearchTerm } from "@/lib/admin/feature-flags/users";
import { ApiProblemError } from "@/lib/admin/fetch-json";

function flag(change: Partial<FeatureFlagSetting> = {}): FeatureFlagSetting {
  return { name: "DRIVER_CHAT", enabled: true, percentage: null, userTokens: [], ...change };
}

function draft(change: Partial<FlagDraft> = {}): FlagDraft {
  return { enabled: true, audience: "everyone", percentage: "10", userTokens: [], ...change };
}

const problem = (code: string, detail: string | null = null) =>
  new ApiProblemError({ ...emptyApiProblem(400), code, detail });

describe("audience", () => {
  it("reads the rule from the setting: no rule means everyone", () => {
    expect(audienceOf(flag())).toBe("everyone");
    expect(audienceOf(flag({ percentage: 25 }))).toBe("percentage");
    expect(audienceOf(flag({ userTokens: ["a"] }))).toBe("users");
  });

  it("describes who sees the flag", () => {
    expect(audienceText(flag())).toBe("Todos os usuários");
    expect(audienceText(flag({ percentage: 25 }))).toBe("25% dos usuários");
    expect(audienceText(flag({ userTokens: ["a"] }))).toBe("1 usuário escolhido");
    expect(audienceText(flag({ userTokens: ["a", "b"] }))).toBe("2 usuários escolhidos");
  });
});

describe("requests", () => {
  it("sends only the field of the chosen rule", () => {
    const filled = { percentage: "30", userTokens: ["a", "b"] };
    expect(draftRequest(draft({ ...filled, audience: "everyone" }))).toEqual({ enabled: true });
    expect(draftRequest(draft({ ...filled, audience: "percentage" }))).toEqual({ enabled: true, percentage: 30 });
    expect(draftRequest(draft({ ...filled, audience: "users" }))).toEqual({ enabled: true, userTokens: ["a", "b"] });
  });

  it("keeps the rule when toggling, because the PUT replaces everything", () => {
    expect(toggleRequest(flag({ percentage: 25 }), false)).toEqual({ enabled: false, percentage: 25 });
    expect(toggleRequest(flag({ userTokens: ["a"] }), false)).toEqual({ enabled: false, userTokens: ["a"] });
  });

  it("never sends an empty list, which the API refuses", () => {
    expect(toggleRequest(flag({ enabled: false }), true)).toEqual({ enabled: true });
  });

  it("starts the draft from the setting", () => {
    expect(draftOf(flag({ percentage: 25 }))).toEqual(draft({ audience: "percentage", percentage: "25" }));
    expect(draftOf(flag())).toEqual(draft());
  });
});

describe("validation", () => {
  it.each(["", "0", "101"])("refuses the percentage %j", (percentage) => {
    expect(draftError(draft({ audience: "percentage", percentage }))).toBe(
      "O percentual de liberação deve ser de 1 a 100.",
    );
  });

  it.each(["1", "100"])("accepts the percentage %j", (percentage) => {
    expect(draftError(draft({ audience: "percentage", percentage }))).toBeNull();
  });

  it("asks for at least one user", () => {
    expect(draftError(draft({ audience: "users" }))).toContain("Escolha ao menos um usuário.");
    expect(draftError(draft({ audience: "users", userTokens: ["a"] }))).toBeNull();
  });

  it("ignores the fields of the other rules", () => {
    expect(draftError(draft({ percentage: "" }))).toBeNull();
  });

  it("keeps only digits in the percentage field", () => {
    expect(percentageInput("2a5%")).toBe("25");
    expect(percentageInput("1000")).toBe("100");
  });
});

describe("texts", () => {
  it("warns only when the flag goes on for everyone", () => {
    expect(turnOnConfirmation(flag())).toEqual({
      title: "Ligar DRIVER_CHAT?",
      description: "A funcionalidade vai aparecer para todos os usuários.",
      warning: expect.objectContaining({ title: "Vale para todos de uma vez" }),
    });
    expect(turnOnConfirmation(flag({ percentage: 10 }))).toMatchObject({
      description: "A funcionalidade vai aparecer para 10% dos usuários.",
      warning: null,
    });
  });

  it("treats 100% as everyone", () => {
    expect(turnOnConfirmation(flag({ percentage: 100 })).warning).not.toBeNull();
  });

  it("asks before saving only when the flag starts to reach everyone", () => {
    const everyone = draft();
    const full = draft({ audience: "percentage", percentage: "100" });
    expect(saveConfirmation(flag({ percentage: 10 }), everyone)?.title).toBe("Liberar DRIVER_CHAT para todos?");
    expect(saveConfirmation(flag({ percentage: 10 }), full)).not.toBeNull();
    expect(saveConfirmation(flag({ enabled: false }), everyone)).not.toBeNull();

    expect(saveConfirmation(flag(), everyone)).toBeNull();
    expect(saveConfirmation(flag({ percentage: 10 }), draft({ enabled: false }))).toBeNull();
    expect(saveConfirmation(flag(), draft({ audience: "percentage" }))).toBeNull();
  });

  it("counts the flags", () => {
    expect(listFooter([flag(), flag({ enabled: false })])).toBe("2 feature flags, 1 ligada");
    expect(listFooter([flag({ enabled: false })])).toBe("1 feature flag, 0 ligadas");
  });
});

describe("users", () => {
  const ana = { token: "a", name: "Ana", email: "ana@exemplo.com", type: "CLIENT" as const };

  it("searches from 2 letters", () => {
    expect(userSearchTerm(" a ")).toBeNull();
    expect(userSearchTerm(" an ")).toBe("an");
  });

  it("hides who is already chosen", () => {
    const data = { content: [ana], page: { number: 0, totalPages: 1, totalElements: 1 } };
    expect(userOptions(data, [])).toEqual({ users: [ana], allChosen: false });
    expect(userOptions(data, ["a"])).toEqual({ users: [], allChosen: true });
    expect(userOptions({ content: [] }, ["a"])).toEqual({ users: [], allChosen: false });
  });

  it("shows the e-mail and the kind of account", () => {
    expect(userDetail(ana)).toBe("ana@exemplo.com · Responsável");
  });

  it("shows only the e-mail for a kind of account it does not know", () => {
    expect(userDetail({ ...ana, type: "SCHOOL" as FlagUser["type"] })).toBe("ana@exemplo.com");
  });
});

describe("errors", () => {
  it("prefers the screen text, then the API text, then the generic one", () => {
    expect(saveErrorMessage(problem("auth.forbidden", "Acesso negado."))).toBe(
      "Você não tem permissão para alterar feature flags.",
    );
    expect(saveErrorMessage(problem("feature_flag.rollout.conflict", "Escolha um percentual ou uma lista."))).toBe(
      "Escolha um percentual ou uma lista.",
    );
    expect(saveErrorMessage(new Error("x"))).toBe("Não foi possível salvar a feature flag.");
  });

  it("decides by the code", () => {
    expect(isForbidden(problem("auth.forbidden"))).toBe(true);
    expect(isForbidden(new Error("x"))).toBe(false);
    expect(isUserNotFound(problem("user.account.not_found"))).toBe(true);
    expect(isUserNotFound(problem("internal.error"))).toBe(false);
  });
});
