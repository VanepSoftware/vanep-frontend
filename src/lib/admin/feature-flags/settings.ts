import { interpolate, plural, t } from "@/lib/l10n";

import type { Audience, FeatureFlagRequest, FeatureFlagSetting } from "./types";

const texts = t("admin").featureFlags;

/** O limite da API para a lista de usuários (`feature_flag.user_tokens.too_many`). */
export const MAX_USERS = 100;
/** O percentual sugerido ao escolher essa regra pela primeira vez. */
const DEFAULT_PERCENTAGE = "10";

/** O rascunho do painel. Guarda as duas regras, para a troca de opção não perder o que foi preenchido. */
export type FlagDraft = {
  enabled: boolean;
  audience: Audience;
  /** O texto do campo, que pode estar vazio enquanto a pessoa digita. */
  percentage: string;
  userTokens: string[];
};

export function audienceOf(flag: FeatureFlagSetting): Audience {
  if (flag.percentage !== null) return "percentage";
  return flag.userTokens.length > 0 ? "users" : "everyone";
}

export function draftOf(flag: FeatureFlagSetting): FlagDraft {
  return {
    enabled: flag.enabled,
    audience: audienceOf(flag),
    percentage: flag.percentage === null ? DEFAULT_PERCENTAGE : String(flag.percentage),
    userTokens: flag.userTokens,
  };
}

/** Só os dígitos, no máximo três: o campo aceita de 1 a 100. */
export function percentageInput(text: string): string {
  return text.replace(/\D/g, "").slice(0, 3);
}

/** O que impede de salvar, ou `null`. */
export function draftError(draft: FlagDraft): string | null {
  if (draft.audience === "percentage") {
    const percentage = Number(draft.percentage);
    return percentage >= 1 && percentage <= 100 ? null : texts.errors.percentage;
  }
  if (draft.audience === "users") {
    return draft.userTokens.length > 0 ? null : texts.errors.noUsers;
  }
  return null;
}

/** O corpo do `PUT`. Só vai o campo da regra escolhida: a API recusa os dois juntos e a lista vazia. */
export function draftRequest(draft: FlagDraft): FeatureFlagRequest {
  const { enabled } = draft;
  switch (draft.audience) {
    case "percentage":
      return { enabled, percentage: Number(draft.percentage) };
    case "users":
      return { enabled, userTokens: draft.userTokens };
    case "everyone":
      return { enabled };
  }
}

/** Liga ou desliga com a regra atual junto: o `PUT` troca tudo, então sem ela a regra se perderia. */
export function toggleRequest(flag: FeatureFlagSetting, enabled: boolean): FeatureFlagRequest {
  return draftRequest({ ...draftOf(flag), enabled });
}

/** "Todos os usuários", "25% dos usuários" ou "3 usuários escolhidos". */
export function audienceText(flag: FeatureFlagSetting): string {
  switch (audienceOf(flag)) {
    case "percentage":
      return interpolate(texts.audience.percentage, { percentage: flag.percentage ?? 0 });
    case "users":
      return plural(texts.audience.users, flag.userTokens.length);
    case "everyone":
      return texts.audience.everyone;
  }
}

/** O texto no meio de uma frase: "Ao ligar: todos os usuários". */
export function audienceInSentence(flag: FeatureFlagSetting): string {
  const text = audienceText(flag);
  return text.charAt(0).toLowerCase() + text.slice(1);
}

/** Ninguém fica de fora: a flag não tem regra, ou o percentual é 100. */
function coversEveryone(flag: FeatureFlagSetting): boolean {
  return audienceOf(flag) === "everyone" || flag.percentage === 100;
}

/** O diálogo de ligar. O aviso só aparece quando a flag vale para todos. */
export function turnOnConfirmation(flag: FeatureFlagSetting) {
  return {
    title: interpolate(texts.turnOn.title, { name: flag.name }),
    description: interpolate(texts.turnOn.description, { audience: audienceInSentence(flag) }),
    warning: coversEveryone(flag) ? texts.turnOn.everyoneWarning : null,
  };
}

/** O diálogo de salvar, só quando a flag passa a valer para todos; `null` quando dá para salvar direto. */
export function saveConfirmation(flag: FeatureFlagSetting, draft: FlagDraft) {
  const { enabled, percentage = null, userTokens = [] } = draftRequest(draft);
  const next: FeatureFlagSetting = { name: flag.name, enabled, percentage, userTokens };
  if (!enabled || !coversEveryone(next)) return null;
  if (flag.enabled && coversEveryone(flag)) return null;
  return {
    title: interpolate(texts.saveForEveryone.title, { name: flag.name }),
    description: interpolate(texts.turnOn.description, { audience: audienceInSentence(next) }),
    warning: { title: texts.turnOn.everyoneWarning.title, body: texts.saveForEveryone.warningBody },
  };
}

/** "5 feature flags, 3 ligadas". */
export function listFooter(flags: FeatureFlagSetting[]): string {
  const enabled = flags.filter((flag) => flag.enabled).length;
  return `${plural(texts.list.total, flags.length)}, ${plural(texts.list.totalEnabled, enabled)}`;
}
