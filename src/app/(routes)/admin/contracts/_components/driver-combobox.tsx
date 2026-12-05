"use client";

import { useEffect, useId, useMemo, useState } from "react";

import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover";
import { type DriverOption, driverOptions, driverSearchTerm } from "@/lib/admin/contracts/driver-search";
import type { DriverFilter } from "@/lib/admin/contracts/filters";
import { driverSearchUrl } from "@/lib/admin/contracts/urls";
import { useJsonResource } from "@/lib/admin/use-json-resource";
import { interpolate, t } from "@/lib/l10n";

const texts = t("admin").contracts.filters;

const SEARCH_DEBOUNCE_MS = 300;

type DriverComboboxProps = {
  value: DriverFilter | null;
  onChange: (driver: DriverFilter | null) => void;
};

/** O campo Motorista do painel: busca ao digitar e guarda o token e o nome (design D17). */
export function DriverCombobox({ value, onChange }: DriverComboboxProps) {
  const inputId = useId();
  const listId = useId();
  const hintId = useId();
  const [text, setText] = useState(value?.name ?? "");
  const [term, setTerm] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  // O rascunho mudou por fora ("Limpar tudo"): o campo acompanha.
  const [syncedValue, setSyncedValue] = useState(value);
  if (value !== syncedValue) {
    setSyncedValue(value);
    setText(value?.name ?? "");
  }

  useEffect(() => {
    const next = value && text === value.name ? null : driverSearchTerm(text);
    const timer = setTimeout(() => setTerm(next), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [text, value]);

  const { state } = useJsonResource<unknown>(term ? driverSearchUrl(term) : null);
  const options = useMemo(() => (state.status === "ready" ? driverOptions(state.data) : []), [state]);
  const showList = open && term !== null;

  const choose = (option: DriverOption) => {
    onChange({ token: option.token, name: option.name });
    setText(option.name);
    setOpen(false);
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showList || options.length === 0) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((current) => (current + 1) % options.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((current) => (current - 1 + options.length) % options.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      choose(options[Math.min(active, options.length - 1)]);
    } else if (event.key === "Escape") {
      // Fecha só a lista, não o painel.
      event.stopPropagation();
      setOpen(false);
    }
  };

  return (
    <div>
      <label htmlFor={inputId} className="mb-2 block text-sm font-semibold text-foreground">
        {texts.driver}
      </label>
      <Popover open={showList} onOpenChange={setOpen}>
        <PopoverAnchor asChild>
          <div className="flex h-10 items-center gap-2 rounded-[10px] border border-border bg-background px-3 text-sm focus-within:border-brand">
            <input
              id={inputId}
              type="text"
              role="combobox"
              aria-expanded={showList}
              aria-controls={listId}
              aria-autocomplete="list"
              aria-describedby={hintId}
              aria-activedescendant={showList && options.length > 0 ? `${listId}-${active}` : undefined}
              autoComplete="off"
              value={text}
              placeholder={texts.driverPlaceholder}
              onChange={(event) => {
                setText(event.target.value);
                setActive(0);
                setOpen(true);
                if (value) onChange(null);
              }}
              onFocus={() => setOpen(true)}
              onKeyDown={onKeyDown}
              className="min-w-0 flex-1 bg-transparent text-foreground outline-none"
            />
            {(value || text) && (
              <button
                type="button"
                aria-label={texts.removeDriver}
                onClick={() => {
                  setText("");
                  onChange(null);
                }}
                className="flex h-6 w-6 flex-none items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>
        </PopoverAnchor>
        <PopoverContent
          align="start"
          className="w-(--radix-popover-trigger-width) p-1"
          onOpenAutoFocus={(event) => event.preventDefault()}
          onInteractOutside={(event) => {
            // Um toque no próprio campo não fecha a lista.
            if ((event.target as HTMLElement | null)?.id === inputId) event.preventDefault();
          }}
        >
          <ResultList listId={listId} state={state.status} options={options} active={active} term={term} onChoose={choose} />
        </PopoverContent>
      </Popover>
      <p id={hintId} className="mt-2 text-[13px] text-muted-foreground">
        {texts.driverHint}
      </p>
    </div>
  );
}

function ResultList({
  listId,
  state,
  options,
  active,
  term,
  onChoose,
}: {
  listId: string;
  state: "loading" | "error" | "ready";
  options: DriverOption[];
  active: number;
  term: string | null;
  onChoose: (option: DriverOption) => void;
}) {
  if (state === "loading") return <p className="px-3 py-2 text-sm text-muted-foreground">{texts.driverSearching}</p>;
  if (state === "error") return <p className="px-3 py-2 text-sm text-danger">{texts.driverSearchError}</p>;
  if (options.length === 0) {
    return <p className="px-3 py-2 text-sm text-muted-foreground">{interpolate(texts.driverNoResults, { q: term ?? "" })}</p>;
  }
  return (
    <ul id={listId} role="listbox" aria-label={texts.driverResults}>
      {options.map((option, index) => (
        <li
          key={option.token}
          id={`${listId}-${index}`}
          role="option"
          aria-selected={index === active}
          // O `mousedown` escolheria depois de o campo perder o foco; o clique basta.
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => onChoose(option)}
          className={`cursor-pointer rounded-md px-3 py-2 text-sm ${index === active ? "bg-muted" : "hover:bg-muted"}`}
        >
          <span className="block font-medium text-foreground">{option.name}</span>
          {option.detail && <span className="block truncate text-[13px] text-muted-foreground">{option.detail}</span>}
        </li>
      ))}
    </ul>
  );
}
