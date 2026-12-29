"use client";

import { createContext, useCallback, useContext, useMemo } from "react";

import { ADMIN_ME_URL, type Permission, isAllowed, parsePermissions } from "@/lib/admin/permissions";
import { useJsonResource } from "@/lib/admin/use-json-resource";

type Can = (permission: Permission) => boolean;

const PermissionsContext = createContext<Can>(() => true);

/** Uma leitura das permissões da pessoa logada para o painel todo. */
export function AdminPermissionsProvider({ children }: { children: React.ReactNode }) {
  const { latest } = useJsonResource<unknown>(ADMIN_ME_URL);
  const permissions = useMemo(() => parsePermissions(latest), [latest]);
  const can = useCallback<Can>((permission) => isAllowed(permissions, permission), [permissions]);
  return <PermissionsContext.Provider value={can}>{children}</PermissionsContext.Provider>;
}

/** Se a pessoa logada pode fazer a ação; a API valida de novo em cada chamada. */
export function useCan(): Can {
  return useContext(PermissionsContext);
}
