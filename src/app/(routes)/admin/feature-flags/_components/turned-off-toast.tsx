"use client";

import { useState } from "react";

import { UndoToast } from "@/components/admin/undo-toast";
import { saveErrorMessage } from "@/lib/admin/feature-flags/messages";
import type { FeatureFlagSetting } from "@/lib/admin/feature-flags/types";
import { interpolate, t } from "@/lib/l10n";

const notices = t("admin").featureFlags.notices;

type TurnedOffToastProps = {
  flag: FeatureFlagSetting;
  /** Liga a flag de novo, com a mesma regra. */
  onUndo: () => Promise<unknown>;
  onDismiss: () => void;
};

/** "DRIVER_CHAT desligada.", com "Desfazer". */
export function TurnedOffToast({ flag, onUndo, onDismiss }: TurnedOffToastProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const undo = async () => {
    setBusy(true);
    setError(null);
    try {
      await onUndo();
    } catch (caught) {
      setError(saveErrorMessage(caught));
      setBusy(false);
      return;
    }
    onDismiss();
  };

  return (
    <UndoToast
      message={interpolate(notices.turnedOff, { name: flag.name })}
      undoLabel={notices.undo}
      dismissLabel={notices.dismiss}
      onUndo={() => void undo()}
      onDismiss={onDismiss}
      busy={busy}
      error={error}
    />
  );
}
