/** As permissões da API que o painel consulta (`PermissionEnum` do vanep-api-java). */
export type Permission =
  | "list_clients"
  | "update_client"
  | "delete_client"
  | "review_documents"
  | "approve_driver"
  | "list_contracts"
  | "update_contract"
  | "delete_contract"
  | "restore_contract"
  | "list_feature_flags"
  | "update_feature_flag";

export const ADMIN_ME_URL = "/api/admin/me";

/** `null` quando a resposta não traz a lista, como numa API anterior à VAN-159. */
export function parsePermissions(me: unknown): ReadonlySet<string> | null {
  const permissions = (me as { permissions?: unknown } | null)?.permissions;
  return Array.isArray(permissions) ? new Set(permissions.map(String)) : null;
}

/** Sem saber as permissões, mostra: quem barra de verdade é a API. */
export function isAllowed(permissions: ReadonlySet<string> | null, permission: Permission): boolean {
  return permissions === null || permissions.has(permission);
}
