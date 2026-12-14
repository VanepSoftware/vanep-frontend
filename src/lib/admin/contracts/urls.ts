/** As rotas dos proxies de contratos do admin (`src/app/api/admin/contracts`). */

const BASE = "/api/admin/contracts";

function contractPath(token: string): string {
  return `${BASE}/${encodeURIComponent(token)}`;
}

/** A lista, com a consulta já montada (`listQuery`). */
export function contractsUrl(query: URLSearchParams): string {
  const suffix = query.toString();
  return suffix ? `${BASE}?${suffix}` : BASE;
}

/** Só o total de "Precisam de ação", para o contador do menu (design D7). */
export const NEEDS_ACTION_COUNT_URL = `${BASE}?needsAction=true&size=1`;

/** O contrato (`GET`), a mudança de status (`PATCH`) e a exclusão (`DELETE`). */
export function contractUrl(token: string): string {
  return contractPath(token);
}

export function contractRestoreUrl(token: string): string {
  return `${contractPath(token)}/restore`;
}

export function contractDocumentRetryUrl(token: string): string {
  return `${contractPath(token)}/document/retry`;
}

export function contractSignatureRetryUrl(token: string): string {
  return `${contractPath(token)}/signature/retry`;
}

/** O `v` é o hash do arquivo: com ele a API responde com cache imutável. */
function withVersion(path: string, version: string | null): string {
  return version ? `${path}?v=${encodeURIComponent(version)}` : path;
}

/** O PDF do contrato, como foi gerado no aceite. */
export function contractPdfUrl(token: string, pdfSha256: string | null): string {
  return withVersion(`${contractPath(token)}/document`, pdfSha256);
}

/** O PDF com as duas assinaturas e o registro de autenticidade. */
export function contractSignedPdfUrl(token: string, signedPdfSha256: string | null): string {
  return withVersion(`${contractPath(token)}/document/signed`, signedPdfSha256);
}

/** A página do motorista no painel ("Ver motorista"). */
export function driverPageHref(driverToken: string): string {
  return `/admin/drivers/${encodeURIComponent(driverToken)}`;
}

/** A tela de clientes ainda não tem página por cliente: "Ver cliente" abre a lista. */
export const CLIENTS_PAGE_HREF = "/admin/clients";

/** A lista de contratos. */
export const CONTRACTS_PAGE_HREF = "/admin/contracts";

/** A página do contrato no painel. */
export function contractPageHref(token: string): string {
  return `/admin/contracts/${encodeURIComponent(token)}`;
}

/** O tamanho da busca de motoristas do painel de filtros (design D17). */
export const DRIVER_SEARCH_SIZE = 8;

/** Busca de motoristas pelo nome, em todos os cadastros (`view=ALL`). */
export function driverSearchUrl(q: string): string {
  const query = new URLSearchParams({ view: "ALL", q, size: String(DRIVER_SEARCH_SIZE) });
  return `/api/admin/drivers/compliance?${query}`;
}
