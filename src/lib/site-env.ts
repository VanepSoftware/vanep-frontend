type Env = Record<string, string | undefined>;

/** Sem a variável o site se comporta como produção, para o www não depender de env nova. */
export function isStagingSite(env: Env = process.env): boolean {
  const value = env.VANEP_SITE_ENV?.trim().toLowerCase();
  if (!value || value === "production") return false;
  if (value === "staging") return true;
  throw new Error(`VANEP_SITE_ENV inválida: "${value}". Use "staging" ou "production".`);
}

export function noindexHeaders(env: Env = process.env) {
  if (!isStagingSite(env)) return [];
  return [{ source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }];
}
