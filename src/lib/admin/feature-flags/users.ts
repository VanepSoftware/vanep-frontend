import { parseSpringPage } from "@/lib/admin/spring-page";
import { t } from "@/lib/l10n";

import type { FlagUser } from "./types";

const types = t("admin").featureFlags.userTypes;

/** A busca começa a partir de 2 letras. */
const SEARCH_MIN_CHARS = 2;
/** O maior texto que a API aceita (`user.search.query.too_long`). */
export const USER_SEARCH_MAX_LENGTH = 200;
const SEARCH_SIZE = 8;

/** O termo a buscar, ou `null` enquanto é curto demais. */
export function userSearchTerm(text: string): string | null {
  const q = text.trim();
  return q.length >= SEARCH_MIN_CHARS ? q : null;
}

export function userSearchBody(q: string): string {
  return JSON.stringify({ page: 0, size: SEARCH_SIZE, q });
}

export type UserOptions = {
  /** Os usuários achados, sem os que já estão na lista. */
  users: FlagUser[];
  /** Achou alguém, mas todos já estão na lista. */
  allChosen: boolean;
};

export function userOptions(data: unknown, chosen: string[]): UserOptions {
  const found = parseSpringPage<FlagUser>(data).content;
  const users = found.filter((user) => !chosen.includes(user.token));
  return { users, allChosen: found.length > 0 && users.length === 0 };
}

/** "ana@exemplo.com · Responsável"; só o e-mail se a API mandar um tipo que a tela não conhece. */
export function userDetail(user: FlagUser): string {
  const type: string | undefined = types[user.type];
  return type ? `${user.email} · ${type}` : user.email;
}
