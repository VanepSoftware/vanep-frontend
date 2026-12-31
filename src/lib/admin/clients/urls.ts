const BASE = "/api/admin/clients";

export const CLIENTS_SEARCH_URL = `${BASE}/search`;

export const CLIENTS_PAGE_HREF = "/admin/clients";

export function clientDetailsUrl(token: string): string {
  return `${BASE}/${encodeURIComponent(token)}/details`;
}

export function clientPageHref(token: string): string {
  return `${CLIENTS_PAGE_HREF}/${encodeURIComponent(token)}`;
}
