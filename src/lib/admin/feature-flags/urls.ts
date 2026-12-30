/** As rotas dos proxies usadas pela tela de feature flags. */

export const FEATURE_FLAGS_URL = "/api/admin/feature-flags";

export function featureFlagUrl(name: string): string {
  return `${FEATURE_FLAGS_URL}/${encodeURIComponent(name)}`;
}

/** Busca por `POST`: o texto pode ser um CPF, que não deve ir para a URL. */
export const USER_SEARCH_URL = "/api/admin/users/search";

export function userUrl(token: string): string {
  return `/api/admin/users/${encodeURIComponent(token)}`;
}
