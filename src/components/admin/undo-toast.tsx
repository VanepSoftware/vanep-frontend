"use client";

import { useEffect } from "react";

/** Quanto o aviso fica na tela sem ninguém mexer (design D14 da VAN-125). */
const VISIBLE_FOR_MS = 10_000;

type UndoToastProps = {
  message: string;
  undoLabel: string;
  dismissLabel: string;
  /** Sem ele, o aviso não oferece "Desfazer". */
  onUndo?: () => void;
  onDismiss: () => void;
  /** Enquanto desfaz, o aviso não some sozinho e o botão espera. */
  busy?: boolean;
  /** O erro do "Desfazer", no lugar da mensagem. */
  error?: string | null;
  /** A hora (`Date.now()`) em que o aviso some; sem ela, 10 s depois de aparecer. */
  dismissAt?: number;
};

/** O aviso fixo embaixo, com "Desfazer". */
export function UndoToast({
  message,
  undoLabel,
  dismissLabel,
  onUndo,
  onDismiss,
  busy = false,
  error = null,
  dismissAt,
}: UndoToastProps) {
  useEffect(() => {
    if (busy || error) return;
    const delay = dismissAt === undefined ? VISIBLE_FOR_MS : Math.max(0, dismissAt - Date.now());
    const timer = setTimeout(onDismiss, delay);
    return () => clearTimeout(timer);
  }, [busy, error, onDismiss, dismissAt]);

  return (
    <div
      role="status"
      className="fixed inset-x-0 bottom-6 z-40 mx-auto flex w-[calc(100%-2rem)] max-w-lg items-center gap-4 rounded-xl bg-foreground px-4 py-3 text-sm text-background shadow-2xl"
    >
      <span className={`flex-1 ${error ? "text-danger-soft" : ""}`}>{error ?? message}</span>
      {onUndo && (
        <button
          type="button"
          onClick={onUndo}
          disabled={busy}
          className="flex-none font-semibold text-brand-soft underline-offset-2 hover:underline disabled:opacity-50"
        >
          {undoLabel}
        </button>
      )}
      <button
        type="button"
        onClick={onDismiss}
        aria-label={dismissLabel}
        className="flex-none text-lg leading-none opacity-70 hover:opacity-100"
      >
        ×
      </button>
    </div>
  );
}
