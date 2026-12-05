import { interpolate } from "@/lib/l10n";

export type ListPagerLabels = {
  previous: string;
  next: string;
  /** Com `{page}` e `{total}`. */
  pageInfo: string;
};

type ListPagerProps = {
  /** O total e a ordem da lista. */
  text: string;
  /** A partir de 0. */
  page: number;
  totalPages: number;
  onPage: (page: number) => void;
  labels: ListPagerLabels;
};

/** O rodapé das listas paginadas do painel: o texto à esquerda e "Anterior" / "Próxima". */
export function ListPager({ text, page, totalPages, onPage, labels }: ListPagerProps) {
  const pages = Math.max(totalPages, 1);
  const button =
    "h-[34px] rounded-lg border border-border bg-background px-3 text-foreground transition-colors duration-150 hover:border-border-strong hover:bg-muted disabled:pointer-events-none disabled:opacity-40";

  return (
    <footer className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
      <span>{text}</span>
      {pages > 1 && (
        <span className="flex items-center gap-3">
          <button type="button" className={button} disabled={page === 0} onClick={() => onPage(page - 1)}>
            {labels.previous}
          </button>
          <span>{interpolate(labels.pageInfo, { page: page + 1, total: pages })}</span>
          <button type="button" className={button} disabled={page + 1 >= pages} onClick={() => onPage(page + 1)}>
            {labels.next}
          </button>
        </span>
      )}
    </footer>
  );
}
