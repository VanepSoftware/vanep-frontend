"use client";

import { useEffect, useState } from "react";

const SEARCH_DEBOUNCE_MS = 300;

type SearchBoxProps = {
  /** A busca aplicada (da URL). */
  initial: string;
  /** Chamado 300 ms depois da última tecla, com o texto sem espaços nas pontas. */
  onSearch: (q: string) => void;
  label: string;
  placeholder: string;
  /** Com o texto, mostra um × que limpa a busca. */
  clearLabel?: string;
  /** O maior texto que a API aceita na busca. */
  maxLength?: number;
  className?: string;
};

/** O campo de busca das listas do painel. */
export function SearchBox({
  initial,
  onSearch,
  label,
  placeholder,
  clearLabel,
  maxLength,
  className = "w-80",
}: SearchBoxProps) {
  const [value, setValue] = useState(initial);
  const [syncedInitial, setSyncedInitial] = useState(initial);

  // A URL mudou por fora (voltar do navegador): o campo acompanha, sem perder o foco.
  if (initial !== syncedInitial) {
    setSyncedInitial(initial);
    if (value.trim() !== initial) setValue(initial);
  }

  useEffect(() => {
    const q = value.trim();
    if (q === initial) return;
    const timer = setTimeout(() => onSearch(q), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [value, initial, onSearch]);

  return (
    <label
      className={`flex h-10 max-w-full items-center gap-2 rounded-[10px] border border-border bg-background px-3 text-sm text-muted-foreground focus-within:border-brand ${className}`}
    >
      <SearchIcon />
      <span className="sr-only">{label}</span>
      <input
        type="search"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder={placeholder}
        maxLength={maxLength}
        className={`min-w-0 flex-1 bg-transparent text-foreground outline-none ${
          // O × próprio substitui o do navegador.
          clearLabel ? "[&::-webkit-search-cancel-button]:hidden" : ""
        }`}
      />
      {clearLabel && value && (
        <button
          type="button"
          aria-label={clearLabel}
          onClick={() => {
            setValue("");
            onSearch("");
          }}
          className="flex h-6 w-6 flex-none items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <CloseIcon />
        </button>
      )}
    </label>
  );
}

function SearchIcon() {
  return (
    <svg className="h-4 w-4 flex-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  );
}
