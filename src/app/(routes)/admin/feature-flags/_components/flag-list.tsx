import { Switch } from "@/components/ui/switch";
import { audienceInSentence, audienceText } from "@/lib/admin/feature-flags/settings";
import type { FeatureFlagSetting } from "@/lib/admin/feature-flags/types";
import { interpolate, t } from "@/lib/l10n";

const list = t("admin").featureFlags.list;

const SKELETON_ROWS = 5;

type RowActions = {
  /** Sem a permissão, a lista é só leitura. */
  canUpdate: boolean;
  /** Uma leitura ou gravação em andamento: a linha pode mostrar o estado antigo. */
  disabled: boolean;
  onToggle: (flag: FeatureFlagSetting) => void;
  onEdit: (flag: FeatureFlagSetting) => void;
};

/** As flags em tabela; no celular, em cartões. */
export function FlagList({ flags, ...actions }: { flags: FeatureFlagSetting[] } & RowActions) {
  return (
    <>
      <div className="hidden overflow-hidden rounded-2xl border border-border bg-background sm:block">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-border text-muted-foreground">
              <th scope="col" className="w-[32%] px-4 py-3 font-medium">{list.columns.name}</th>
              <th scope="col" className="w-[34%] px-4 py-3 font-medium">{list.columns.audience}</th>
              <th scope="col" className="w-[20%] px-4 py-3 font-medium">{list.columns.status}</th>
              <th scope="col" className="w-[14%] px-4 py-3 text-right font-medium">{list.columns.actions}</th>
            </tr>
          </thead>
          <tbody>
            {flags.map((flag) => (
              <TableRow key={flag.name} flag={flag} {...actions} />
            ))}
          </tbody>
        </table>
      </div>

      <ul className="flex flex-col gap-3 sm:hidden">
        {flags.map((flag) => (
          <Card key={flag.name} flag={flag} {...actions} />
        ))}
      </ul>
    </>
  );
}

function TableRow({ flag, canUpdate, disabled, onToggle, onEdit }: { flag: FeatureFlagSetting } & RowActions) {
  return (
    <tr className="border-b border-border/50 transition-colors duration-150 last:border-b-0 hover:bg-background-deep">
      <th scope="row" className="px-4 py-3 font-mono text-[13px] font-medium break-all text-foreground">
        {flag.name}
      </th>
      <td className="px-4 py-3">
        <AudienceCell flag={flag} />
      </td>
      <td className="px-4 py-3">
        <span className="flex items-center gap-2.5">
          <FlagSwitch flag={flag} disabled={disabled || !canUpdate} onToggle={onToggle} />
          <StatusText enabled={flag.enabled} />
        </span>
      </td>
      <td className="px-4 py-3 text-right">
        {canUpdate && (
          <button
            type="button"
            onClick={() => onEdit(flag)}
            disabled={disabled}
            aria-label={interpolate(list.editLabel, { name: flag.name })}
            className="rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-foreground transition-all duration-200 hover:border-brand hover:bg-brand-soft hover:text-brand active:scale-[0.96] disabled:pointer-events-none disabled:opacity-50"
          >
            {list.edit}
          </button>
        )}
      </td>
    </tr>
  );
}

function Card({ flag, canUpdate, disabled, onToggle, onEdit }: { flag: FeatureFlagSetting } & RowActions) {
  return (
    <li className="rounded-2xl border border-border bg-background p-4">
      <div className="flex items-center justify-between gap-3">
        <span className="min-w-0 font-mono text-[13px] font-medium break-all text-foreground">{flag.name}</span>
        <span className="flex h-11 flex-none items-center gap-2.5">
          <StatusText enabled={flag.enabled} />
          <FlagSwitch flag={flag} disabled={disabled || !canUpdate} onToggle={onToggle} />
        </span>
      </div>
      <div className="mt-1 flex items-center justify-between gap-3">
        <span className="min-w-0 text-sm">
          <AudienceCell flag={flag} />
        </span>
        {canUpdate && (
          <button
            type="button"
            onClick={() => onEdit(flag)}
            disabled={disabled}
            aria-label={interpolate(list.editLabel, { name: flag.name })}
            className="h-11 flex-none rounded-lg border border-border px-4 text-sm font-semibold text-foreground disabled:opacity-50"
          >
            {list.edit}
          </button>
        )}
      </div>
    </li>
  );
}

/** Desligada, ninguém vê; embaixo vai a regra guardada, que vale quando ligar. */
function AudienceCell({ flag }: { flag: FeatureFlagSetting }) {
  return (
    <>
      <span className="block font-medium text-foreground">{flag.enabled ? audienceText(flag) : list.nobody}</span>
      {!flag.enabled && (
        <span className="block text-[13px] text-muted-foreground">
          {interpolate(list.whenOn, { audience: audienceInSentence(flag) })}
        </span>
      )}
    </>
  );
}

function FlagSwitch({ flag, disabled, onToggle }: { flag: FeatureFlagSetting } & Pick<RowActions, "disabled" | "onToggle">) {
  return (
    <Switch
      checked={flag.enabled}
      disabled={disabled}
      onCheckedChange={() => onToggle(flag)}
      aria-label={interpolate(list.switchLabel, { name: flag.name })}
    />
  );
}

function StatusText({ enabled }: { enabled: boolean }) {
  return (
    <span className={`text-sm font-medium ${enabled ? "text-foreground" : "text-muted-foreground"}`}>
      {enabled ? list.enabled : list.disabled}
    </span>
  );
}

export function FlagListSkeleton() {
  return (
    <div aria-busy="true" className="overflow-hidden rounded-2xl border border-border bg-background">
      <p className="sr-only">{list.loading}</p>
      {Array.from({ length: SKELETON_ROWS }, (_, index) => (
        <div
          key={index}
          aria-hidden="true"
          className="flex items-center gap-4 border-b border-border/60 px-4 py-5 last:border-b-0"
        >
          <span className="h-3.5 w-1/4 animate-pulse rounded bg-muted" />
          <span className="h-3.5 w-1/3 animate-pulse rounded bg-muted" />
          <span className="ml-auto h-3.5 w-24 animate-pulse rounded bg-muted" />
        </div>
      ))}
    </div>
  );
}
