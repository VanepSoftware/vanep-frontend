import type { Contract } from "./types";

/**
 * A página do contrato avisa a lista que excluiu um contrato, para ela mostrar
 * "Desfazer" (design D14). Fica no `sessionStorage` para não pôr o nome das
 * partes na URL e para sobreviver à navegação.
 */
export const DELETED_CONTRACT_KEY = "vanep.admin.contracts.deleted";

export type DeletedContract = { token: string; clientName: string; driverName: string };

type KeyValueStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function isDeletedContract(value: unknown): value is DeletedContract {
  if (!value || typeof value !== "object") return false;
  const { token, clientName, driverName } = value as Record<string, unknown>;
  return typeof token === "string" && typeof clientName === "string" && typeof driverName === "string";
}

/** Lê o aviso uma vez e apaga; um valor estragado é descartado. */
export function takeDeletedContract(storage: KeyValueStorage): DeletedContract | null {
  const raw = storage.getItem(DELETED_CONTRACT_KEY);
  if (raw === null) return null;
  storage.removeItem(DELETED_CONTRACT_KEY);
  try {
    const parsed: unknown = JSON.parse(raw);
    return isDeletedContract(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

/*
 * Um store para o `useSyncExternalStore`: o aviso sai do `sessionStorage` na
 * primeira leitura e fica em memória até a lista o dispensar. Assim a leitura
 * não depende de efeito nem de quantas vezes o React renderiza.
 */
let current: DeletedContract | null = null;
let unread = true;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

export function storeDeletedContract(storage: KeyValueStorage, contract: Contract): void {
  const value: DeletedContract = {
    token: contract.token,
    clientName: contract.clientName,
    driverName: contract.driverName,
  };
  storage.setItem(DELETED_CONTRACT_KEY, JSON.stringify(value));
  unread = true;
  emit();
}

export function subscribeDeletedContract(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** O aviso pendente; a primeira leitura depois de um `store` tira do `sessionStorage`. */
export function deletedContractSnapshot(storage: KeyValueStorage): DeletedContract | null {
  if (unread) {
    unread = false;
    current = takeDeletedContract(storage);
  }
  return current;
}

/** "Desfazer", o × ou os 10 s: o aviso some. */
export function dismissDeletedContract(): void {
  current = null;
  emit();
}
