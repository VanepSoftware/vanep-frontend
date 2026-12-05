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

/** A página do contrato no painel. */
export function contractPageHref(token: string): string {
  return `/admin/contracts/${encodeURIComponent(token)}`;
}
