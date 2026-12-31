export const CLIENT_SEARCH_KEY = "vanep.admin.clients.search";

type KeyValueStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

const listeners = new Set<() => void>();

export function subscribeSearchText(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function readSearchText(storage: KeyValueStorage): string {
  return storage.getItem(CLIENT_SEARCH_KEY) ?? "";
}

export function writeSearchText(storage: KeyValueStorage, q: string): void {
  const text = q.trim();
  if (text) storage.setItem(CLIENT_SEARCH_KEY, text);
  else storage.removeItem(CLIENT_SEARCH_KEY);
  for (const listener of listeners) listener();
}
