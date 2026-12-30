"use client";

import { X } from "lucide-react";
import { Dialog } from "radix-ui";
import { useState } from "react";

import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Switch } from "@/components/ui/switch";
import { saveErrorMessage } from "@/lib/admin/feature-flags/messages";
import {
  type FlagDraft,
  draftError,
  draftOf,
  draftRequest,
  percentageInput,
  saveConfirmation,
} from "@/lib/admin/feature-flags/settings";
import type { Audience, FeatureFlagRequest, FeatureFlagSetting } from "@/lib/admin/feature-flags/types";
import { t } from "@/lib/l10n";

import { UserPicker } from "./user-picker";

const common = t("common");
const texts = t("admin").featureFlags.panel;
const { list, saveForEveryone } = t("admin").featureFlags;

type EditPanelProps = {
  /** A flag aberta; `null` com o painel fechado. */
  flag: FeatureFlagSetting | null;
  onSave: (name: string, request: FeatureFlagRequest) => Promise<FeatureFlagSetting>;
  onSaved: (flag: FeatureFlagSetting) => void;
  onClose: () => void;
};

/** O painel lateral de uma flag. Trabalha num rascunho: só "Salvar" muda a flag. */
export function EditPanel({ flag, onSave, onSaved, onClose }: EditPanelProps) {
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);

  // O Esc chega aqui mesmo com a confirmação aberta: nesse caso ele fecha só a confirmação.
  const close = () => {
    if (confirming) setConfirming(false);
    else if (!saving) onClose();
  };

  return (
    <Dialog.Root open={flag !== null} onOpenChange={(open) => !open && close()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-foreground/30 backdrop-blur-sm" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-border bg-background shadow-2xl outline-none"
        >
          {flag && (
            <PanelBody
              key={flag.name}
              flag={flag}
              saving={saving}
              onSavingChange={setSaving}
              confirming={confirming}
              onConfirmingChange={setConfirming}
              onSave={onSave}
              onSaved={onSaved}
            />
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

type PanelBodyProps = Pick<EditPanelProps, "onSave" | "onSaved"> & {
  flag: FeatureFlagSetting;
  saving: boolean;
  onSavingChange: (saving: boolean) => void;
  confirming: boolean;
  onConfirmingChange: (confirming: boolean) => void;
};

function PanelBody({
  flag,
  saving,
  onSavingChange,
  confirming,
  onConfirmingChange,
  onSave,
  onSaved,
}: PanelBodyProps) {
  const [draft, setDraft] = useState(() => draftOf(flag));
  const [error, setError] = useState<string | null>(null);
  const confirmation = saveConfirmation(flag, draft);

  const change = (patch: Partial<FlagDraft>) => {
    setDraft((current) => ({ ...current, ...patch }));
    setError(null);
  };

  const submit = () => {
    const invalid = draftError(draft);
    setError(invalid);
    if (invalid) return;
    if (confirmation) onConfirmingChange(true);
    else void save();
  };

  const save = async () => {
    onConfirmingChange(false);
    onSavingChange(true);
    try {
      onSaved(await onSave(flag.name, draftRequest(draft)));
    } catch (caught) {
      setError(saveErrorMessage(caught));
    } finally {
      onSavingChange(false);
    }
  };

  return (
    <>
      <header className="flex items-start justify-between gap-4 border-b border-border px-6 py-5">
        <div className="min-w-0">
          <Dialog.Title className="font-display text-lg font-bold text-foreground">{texts.title}</Dialog.Title>
          <p className="mt-0.5 font-mono text-[13px] break-all text-muted-foreground">{flag.name}</p>
        </div>
        <Dialog.Close
          aria-label={common.close}
          disabled={saving}
          className="flex h-8 w-8 flex-none items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-50"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </Dialog.Close>
      </header>

      <div className="flex-1 space-y-8 overflow-y-auto px-6 py-6">
        <div className="flex items-start justify-between gap-6">
          <div>
            <p className="text-sm font-semibold text-foreground">{draft.enabled ? list.enabled : list.disabled}</p>
            <p className="mt-1 text-[13px] text-muted-foreground">
              {draft.enabled ? texts.enabledHint : texts.disabledHint}
            </p>
          </div>
          <Switch
            checked={draft.enabled}
            onCheckedChange={(enabled) => change({ enabled })}
            aria-label={texts.switchLabel}
          />
        </div>

        <AudienceFields draft={draft} onChange={change} />

        {draft.audience !== "everyone" && (
          <p className="border-t border-border pt-4 text-[13px] text-muted-foreground">{texts.backgroundJobs}</p>
        )}
      </div>

      {confirmation && (
        <ConfirmDialog
          open={confirming}
          tone="brand"
          {...confirmation}
          confirmLabel={saveForEveryone.confirm}
          onConfirm={() => void save()}
          onCancel={() => onConfirmingChange(false)}
        />
      )}

      <footer className="border-t border-border px-6 py-4">
        {error && (
          <p role="alert" className="mb-3 rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">
            {error}
          </p>
        )}
        <div className="flex items-center justify-end gap-3">
          <Dialog.Close
            disabled={saving}
            className="h-10 rounded-[10px] px-3 text-sm font-semibold text-foreground hover:bg-muted disabled:opacity-50"
          >
            {common.cancel}
          </Dialog.Close>
          <button
            type="button"
            onClick={submit}
            disabled={saving}
            className="h-10 rounded-[10px] bg-brand px-4 text-sm font-semibold text-brand-foreground hover:bg-brand-strong disabled:opacity-50"
          >
            {saving ? texts.saving : texts.save}
          </button>
        </div>
      </footer>
    </>
  );
}

type FieldsProps = { draft: FlagDraft; onChange: (patch: Partial<FlagDraft>) => void };

/** "Quem vê": uma regra só, com os campos dela embaixo da opção marcada. */
function AudienceFields({ draft, onChange }: FieldsProps) {
  const option = (audience: Audience) => (
    <label className="flex cursor-pointer items-center gap-3 py-2 text-sm text-foreground">
      <input
        type="radio"
        name="feature-flag-audience"
        checked={draft.audience === audience}
        onChange={() => onChange({ audience })}
        className="h-4.5 w-4.5 flex-none accent-brand"
      />
      {texts[audience]}
    </label>
  );

  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold text-foreground">
        {draft.enabled ? texts.audienceLabel : texts.audienceLabelOff}
      </legend>
      {option("everyone")}
      {option("percentage")}
      {draft.audience === "percentage" && <PercentageFields draft={draft} onChange={onChange} />}
      {option("users")}
      {draft.audience === "users" && (
        <UserPicker tokens={draft.userTokens} onChange={(userTokens) => onChange({ userTokens })} />
      )}
    </fieldset>
  );
}

function PercentageFields({ draft, onChange }: FieldsProps) {
  const setPercentage = (event: React.ChangeEvent<HTMLInputElement>) =>
    onChange({ percentage: percentageInput(event.target.value) });

  return (
    <div className="pb-3 pl-7.5">
      <div className="flex items-center gap-4">
        <input
          type="range"
          min={1}
          max={100}
          value={Number(draft.percentage) || 1}
          onChange={setPercentage}
          aria-label={texts.percentageSlider}
          className="h-10 min-w-0 flex-1 accent-brand"
        />
        <label className="flex h-10 w-24 flex-none items-center gap-1 rounded-[10px] border border-border bg-background px-3 text-sm focus-within:border-brand">
          <span className="sr-only">{texts.percentageField}</span>
          <input
            type="text"
            inputMode="numeric"
            value={draft.percentage}
            onChange={setPercentage}
            className="min-w-0 flex-1 bg-transparent text-right font-medium text-foreground outline-none"
          />
          <span aria-hidden="true" className="text-muted-foreground">%</span>
        </label>
      </div>
      <p className="mt-1 text-[13px] text-muted-foreground">{texts.percentageHint}</p>
    </div>
  );
}
