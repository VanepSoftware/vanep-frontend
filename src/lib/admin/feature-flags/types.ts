/** Uma feature flag como a API guarda (`GET /api/feature-flags/settings`). */
export type FeatureFlagSetting = {
  name: string;
  enabled: boolean;
  /** De 1 a 100; `null` sem percentual. */
  percentage: number | null;
  /** Os tokens escolhidos; vazia sem lista. */
  userTokens: string[];
};

/** O corpo do `PUT`: troca a configuração inteira. */
export type FeatureFlagRequest = {
  enabled: boolean;
  percentage?: number;
  userTokens?: string[];
};

/** Para quem a flag vale. A API guarda uma regra só por flag. */
export type Audience = "everyone" | "percentage" | "users";

export type UserType = "CLIENT" | "DRIVER" | "ASSISTANT" | "ADMIN";

/** O que o painel mostra de um usuário, na busca e na lista de escolhidos. */
export type FlagUser = { token: string; name: string; email: string; type: UserType };
