"use client";

import { CheckIcon, ChevronDownIcon } from "lucide-react";
import { useId, useRef, useState } from "react";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

export type MultiSelectOption<V extends string> = { value: V; label: string };
export type MultiSelectGroup<V extends string> = { label?: string; options: readonly MultiSelectOption<V>[] };

type MultiSelectProps<V extends string> = {
  label: string;
  placeholder: string;
  summary: string;
  groups: readonly MultiSelectGroup<V>[];
  selected: readonly V[];
  onToggle: (value: V) => void;
};

export function MultiSelect<V extends string>({
  label,
  placeholder,
  summary,
  groups,
  selected,
  onToggle,
}: MultiSelectProps<V>) {
  const labelId = useId();
  const listId = useId();
  const listRef = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);

  const onListKeyDown = (event: React.KeyboardEvent<HTMLUListElement>) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    const options = Array.from(listRef.current?.querySelectorAll<HTMLElement>('[role="option"]') ?? []);
    const index = options.indexOf(document.activeElement as HTMLElement);
    const step = event.key === "ArrowDown" ? 1 : -1;
    options[(index + step + options.length) % options.length]?.focus();
  };

  return (
    <div>
      <p id={labelId} className="mb-2 text-sm font-semibold text-foreground">
        {label}
      </p>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-haspopup="listbox"
            aria-expanded={open}
            aria-controls={open ? listId : undefined}
            aria-labelledby={`${labelId} ${listId}-value`}
            className="flex h-10 w-full items-center gap-2 rounded-[10px] border border-border bg-background px-3 text-left text-sm outline-none focus-visible:border-brand data-[state=open]:border-brand"
          >
            <span id={`${listId}-value`} className={`min-w-0 flex-1 truncate ${summary ? "text-foreground" : "text-muted-foreground"}`}>
              {summary || placeholder}
            </span>
            <ChevronDownIcon className="size-4 flex-none text-muted-foreground" aria-hidden="true" />
          </button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className="max-h-[min(18rem,var(--radix-popover-content-available-height))] w-(--radix-popover-trigger-width) overflow-y-auto overscroll-contain p-1"
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            listRef.current?.querySelector<HTMLElement>('[role="option"]')?.focus();
          }}
        >
          <ul
            ref={listRef}
            id={listId}
            role="listbox"
            aria-multiselectable="true"
            aria-labelledby={labelId}
            onKeyDown={onListKeyDown}
          >
            {groups.map((group, index) => (
              <li key={group.label ?? index} role="presentation">
                {group.label && (
                  <p className="mt-1 border-t border-border px-2 pt-2 pb-1 [li:first-child>&]:mt-0 [li:first-child>&]:border-t-0 text-xs font-semibold uppercase tracking-[0.06em] text-muted-foreground">
                    {group.label}
                  </p>
                )}
                <ul role={group.label ? "group" : "presentation"} aria-label={group.label}>
                  {group.options.map((option) => (
                    <Option
                      key={option.value}
                      label={option.label}
                      selected={selected.includes(option.value)}
                      onToggle={() => onToggle(option.value)}
                    />
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </PopoverContent>
      </Popover>
    </div>
  );
}

function Option({ label, selected, onToggle }: { label: string; selected: boolean; onToggle: () => void }) {
  return (
    <li
      role="option"
      aria-selected={selected}
      tabIndex={-1}
      onClick={onToggle}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onToggle();
        }
      }}
      className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-sm text-foreground outline-none hover:bg-muted focus:bg-brand-soft focus:text-brand-strong"
    >
      <span
        aria-hidden="true"
        className={`flex size-4 flex-none items-center justify-center rounded border ${selected ? "border-brand bg-brand text-brand-foreground" : "border-border"}`}
      >
        {selected && <CheckIcon className="size-3" strokeWidth={3} />}
      </span>
      <span className="flex-1">{label}</span>
    </li>
  );
}
