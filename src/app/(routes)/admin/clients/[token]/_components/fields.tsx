"use client";

import { EyeIcon, EyeOffIcon, TriangleAlertIcon } from "lucide-react";
import { createContext, use, useState } from "react";

import { TruncatedText } from "@/components/ui/tooltip";
import { interpolate, t } from "@/lib/l10n";

const page = t("admin").clients.page;

type RevealState = { revealed: string | null; toggle: (key: string) => void };

const RevealContext = createContext<RevealState>({ revealed: null, toggle: () => undefined });

export function RevealOneAtATime({ children }: { children: React.ReactNode }) {
  const [revealed, setRevealed] = useState<string | null>(null);
  const toggle = (key: string) => setRevealed((current) => (current === key ? null : key));
  return <RevealContext value={{ revealed, toggle }}>{children}</RevealContext>;
}

type FieldProps = { label: string; icon?: React.ReactNode; children: React.ReactNode };

export function Field({ label, icon, children }: FieldProps) {
  return (
    <div className="min-w-0">
      <dt className="flex h-5 items-center gap-1.5 text-[13px] text-muted-foreground">
        {label}
        {icon}
      </dt>
      <dd className="mt-0.5 text-sm text-foreground">{children}</dd>
    </div>
  );
}

export function EmptyValue({ missing = false }: { missing?: boolean }) {
  if (!missing) return <span className="text-muted-foreground">{page.noValue}</span>;
  return (
    <span className="flex items-center gap-1.5 font-semibold text-warning">
      <TriangleAlertIcon className="size-3.5 flex-none" aria-hidden="true" />
      {page.needed}
    </span>
  );
}

type TextFieldProps = { label: string; value: string | null; icon?: React.ReactNode; missing?: boolean };

export function TextField({ label, value, icon, missing }: TextFieldProps) {
  return (
    <Field label={label} icon={icon}>
      {value ? (
        <TruncatedText text={value} />
      ) : (
        <EmptyValue missing={missing} />
      )}
    </Field>
  );
}

export function LinesField({ label, lines, missing }: { label: string; lines: string[]; missing?: boolean }) {
  return (
    <Field label={label}>
      {lines.length > 0 ? (
        lines.map((line, index) => (
          <span key={index} className="block">
            {line}
          </span>
        ))
      ) : (
        <EmptyValue missing={missing} />
      )}
    </Field>
  );
}

type SensitiveFieldProps = {
  owner: { token: string; name: string };
  label: string;
  value: string | null;
  format: (value: string) => string;
  mask: (value: string) => string;
  missing?: boolean;
};

export function SensitiveField({ owner, label, value, format, mask, missing }: SensitiveFieldProps) {
  const { revealed, toggle } = use(RevealContext);
  const key = `${owner.token}:${label}`;
  const shown = revealed === key;

  return (
    <Field label={label}>
      {value ? (
        <span className="flex h-5 items-center gap-1.5">
          <span className="truncate tabular-nums">{shown ? format(value) : mask(value)}</span>
          <button
            type="button"
            aria-label={interpolate(shown ? page.hide : page.reveal, { field: label, name: owner.name })}
            onClick={() => toggle(key)}
            className="flex size-7 flex-none items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-brand"
          >
            {shown ? (
              <EyeOffIcon className="size-4" aria-hidden="true" />
            ) : (
              <EyeIcon className="size-4" aria-hidden="true" />
            )}
          </button>
        </span>
      ) : (
        <EmptyValue missing={missing} />
      )}
    </Field>
  );
}
