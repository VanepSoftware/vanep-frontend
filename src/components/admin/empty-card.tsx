/** Um cartão de estado de uma lista do painel: vazia, sem acesso ou com erro. */
export function EmptyCard({ title, body, children }: { title: string; body: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-border bg-background px-6 py-14 text-center">
      <h2 className="font-display text-lg font-bold text-foreground">{title}</h2>
      <p className="mt-2 max-w-lg text-sm text-muted-foreground">{body}</p>
      {children && <div className="mt-5">{children}</div>}
    </div>
  );
}
