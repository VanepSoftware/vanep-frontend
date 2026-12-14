/** Uma página de uma lista do admin, já no formato que as telas usam. */
export type SpringPage<T> = {
  content: T[];
  page: number;
  totalPages: number;
  totalElements: number;
};

/**
 * O `Page` do Spring serializado direto (`number`, `totalPages`) ou como DTO
 * (`page: {number, totalPages}`), o formato que o Spring Data recomenda.
 */
export function parseSpringPage<T>(data: unknown): SpringPage<T> {
  const raw = (data ?? {}) as {
    content?: T[];
    number?: number;
    totalPages?: number;
    totalElements?: number;
    page?: { number?: number; totalPages?: number; totalElements?: number };
  };
  return {
    content: raw.content ?? [],
    page: raw.page?.number ?? raw.number ?? 0,
    totalPages: raw.page?.totalPages ?? raw.totalPages ?? 0,
    totalElements: raw.page?.totalElements ?? raw.totalElements ?? 0,
  };
}
