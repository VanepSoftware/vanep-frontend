"use client";

import { Dialog } from "radix-ui";
import { useState } from "react";

export type FilterDrawerLabels = { title: string; close: string; clearAll: string; apply: string };

type FilterDrawerProps<F> = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  applied: F;
  labels: FilterDrawerLabels;
  countOf: (filters: F) => number;
  clear: (filters: F) => F;
  onApply: (filters: F) => void;
  children: (draft: F, setDraft: (filters: F) => void) => React.ReactNode;
};

export function FilterDrawer<F>({ open, onOpenChange, ...body }: FilterDrawerProps<F>) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-foreground/30 backdrop-blur-sm" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-border bg-background shadow-2xl outline-none"
        >
          {open && <DrawerBody {...body} />}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function DrawerBody<F>({
  applied,
  labels,
  countOf,
  clear,
  onApply,
  children,
}: Omit<FilterDrawerProps<F>, "open" | "onOpenChange">) {
  const [draft, setDraft] = useState<F>(() => applied);
  const count = countOf(draft);
  const change = (next: F) => setDraft(() => next);

  return (
    <>
      <header className="flex items-center justify-between gap-4 border-b border-border px-6 py-5">
        <Dialog.Title className="flex items-center gap-2 font-display text-lg font-bold text-foreground">
          {labels.title}
          {count > 0 && <CountBadge count={count} />}
        </Dialog.Title>
        <Dialog.Close
          aria-label={labels.close}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </Dialog.Close>
      </header>

      <div className="flex-1 space-y-8 overflow-y-auto px-6 py-6">{children(draft, change)}</div>

      <footer className="flex items-center justify-between gap-3 border-t border-border px-6 py-4">
        <button
          type="button"
          onClick={() => change(clear(draft))}
          className="h-10 rounded-[10px] px-3 text-sm font-semibold text-foreground hover:bg-muted"
        >
          {labels.clearAll}
        </button>
        <button
          type="button"
          onClick={() => onApply(draft)}
          className="h-10 rounded-[10px] bg-brand px-4 text-sm font-semibold text-brand-foreground hover:bg-brand-strong"
        >
          {labels.apply}
        </button>
      </footer>
    </>
  );
}

function CountBadge({ count }: { count: number }) {
  return (
    <span className="inline-flex h-5 min-w-5.5 items-center justify-center rounded-full bg-brand-soft px-1.5 text-xs font-semibold text-brand-strong">
      {count}
    </span>
  );
}
