"use client";

import { useCallback, useState } from "react";

import { useCan } from "@/components/admin/admin-permissions";
import { EmptyCard } from "@/components/admin/empty-card";
import { LoadError } from "@/components/admin/load-error";
import { Notice } from "@/components/admin/notice";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { isForbidden, saveErrorMessage } from "@/lib/admin/feature-flags/messages";
import { listFooter, toggleRequest, turnOnConfirmation } from "@/lib/admin/feature-flags/settings";
import type { FeatureFlagRequest, FeatureFlagSetting } from "@/lib/admin/feature-flags/types";
import { FEATURE_FLAGS_URL, featureFlagUrl } from "@/lib/admin/feature-flags/urls";
import { fetchJson } from "@/lib/admin/fetch-json";
import { useJsonResource } from "@/lib/admin/use-json-resource";
import { interpolate, t } from "@/lib/l10n";

import { EditPanel } from "./_components/edit-panel";
import { FlagList, FlagListSkeleton } from "./_components/flag-list";
import { TurnedOffToast } from "./_components/turned-off-toast";

const texts = t("admin").featureFlags;
const { errors, list, notices } = texts;

/** O retorno da última ação. Só um por vez: a ação seguinte toma o lugar. */
type Feedback =
  | { kind: "success" | "error"; message: string }
  | { kind: "turnedOff"; flag: FeatureFlagSetting };

export default function FeatureFlagsPage() {
  const { state, reload } = useJsonResource<FeatureFlagSetting[]>(FEATURE_FLAGS_URL);

  return (
    <section>
      <header className="mb-6">
        <h1 className="font-display text-2xl font-bold text-foreground">{texts.title}</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{texts.description}</p>
      </header>

      {state.status === "loading" && <FlagListSkeleton />}
      {state.status === "error" && <LoadFailure error={state.error} onRetry={reload} />}
      {state.status === "ready" &&
        (state.data.length === 0 ? (
          <EmptyCard title={list.empty.title} body={list.empty.body} />
        ) : (
          <FlagSettings loaded={state.data} />
        ))}
    </section>
  );
}

function LoadFailure({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  if (isForbidden(error)) return <EmptyCard title={list.forbidden.title} body={list.forbidden.body} />;
  return (
    <>
      <LoadError message={list.error.message} onRetry={onRetry} />
      <EmptyCard title={list.error.title} body={list.error.body} />
    </>
  );
}

function FlagSettings({ loaded }: { loaded: FeatureFlagSetting[] }) {
  const canUpdate = useCan()("update_feature_flag");
  const [flags, setFlags] = useState(loaded);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [turningOn, setTurningOn] = useState<FeatureFlagSetting | null>(null);
  const [reading, setReading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<FeatureFlagSetting | null>(null);

  const dismiss = useCallback(() => setFeedback(null), []);

  /** Grava e põe na lista o que a API devolveu. */
  const save = useCallback(async (name: string, request: FeatureFlagRequest) => {
    setSaving(true);
    try {
      const saved = await fetchJson<FeatureFlagSetting>(featureFlagUrl(name), {
        method: "PUT",
        body: JSON.stringify(request),
      });
      setFlags((current) => current.map((flag) => (flag.name === name ? saved : flag)));
      return saved;
    } finally {
      setSaving(false);
    }
  }, []);

  /**
   * Relê a flag antes de agir. O `PUT` troca a configuração inteira, então agir sobre uma
   * lista antiga apagaria o que outra pessoa mudou. `null` se não deu para ler.
   */
  const readCurrent = async (name: string): Promise<FeatureFlagSetting | null> => {
    setFeedback(null);
    setReading(true);
    try {
      const current = await fetchJson<FeatureFlagSetting[]>(FEATURE_FLAGS_URL);
      setFlags(current);
      const flag = current.find((other) => other.name === name);
      if (!flag) setFeedback({ kind: "error", message: errors.notFound });
      return flag ?? null;
    } catch {
      setFeedback({ kind: "error", message: list.error.message });
      return null;
    } finally {
      setReading(false);
    }
  };

  const turnOff = async (flag: FeatureFlagSetting) => {
    try {
      setFeedback({ kind: "turnedOff", flag: await save(flag.name, toggleRequest(flag, false)) });
    } catch (error) {
      setFeedback({ kind: "error", message: saveErrorMessage(error) });
    }
  };

  /** Desligar vale na hora e pode ser desfeito; ligar pede confirmação. */
  const toggle = async (shown: FeatureFlagSetting) => {
    const flag = await readCurrent(shown.name);
    if (!flag) return;
    if (flag.enabled !== shown.enabled) {
      setFeedback({ kind: "success", message: interpolate(notices.changedElsewhere, { name: flag.name }) });
    } else if (flag.enabled) {
      await turnOff(flag);
    } else {
      setTurningOn(flag);
    }
  };

  const edit = async (shown: FeatureFlagSetting) => {
    const flag = await readCurrent(shown.name);
    if (flag) setEditing(flag);
  };

  return (
    <>
      {feedback && feedback.kind !== "turnedOff" && (
        <Notice
          tone={feedback.kind === "error" ? "danger" : "success"}
          onDismiss={dismiss}
          dismissLabel={notices.dismiss}
        >
          {feedback.message}
        </Notice>
      )}

      <FlagList
        flags={flags}
        canUpdate={canUpdate}
        disabled={reading || saving}
        onToggle={(flag) => void toggle(flag)}
        onEdit={(flag) => void edit(flag)}
      />
      <p className="mt-4 text-sm text-muted-foreground">{listFooter(flags)}</p>

      {turningOn && (
        <TurnOnDialog
          flag={turningOn}
          onConfirm={() => save(turningOn.name, toggleRequest(turningOn, true))}
          onDone={() => {
            setTurningOn(null);
            setFeedback({ kind: "success", message: interpolate(notices.turnedOn, { name: turningOn.name }) });
          }}
          onCancel={() => setTurningOn(null)}
        />
      )}

      <EditPanel
        flag={editing}
        onSave={save}
        onSaved={(flag) => {
          setEditing(null);
          setFeedback({ kind: "success", message: interpolate(notices.saved, { name: flag.name }) });
        }}
        onClose={() => setEditing(null)}
      />

      {feedback?.kind === "turnedOff" && (
        <TurnedOffToast
          key={feedback.flag.name}
          flag={feedback.flag}
          onUndo={() => save(feedback.flag.name, toggleRequest(feedback.flag, true))}
          onDismiss={dismiss}
        />
      )}
    </>
  );
}

function TurnOnDialog({
  flag,
  onConfirm,
  onDone,
  onCancel,
}: {
  flag: FeatureFlagSetting;
  onConfirm: () => Promise<unknown>;
  onDone: () => void;
  onCancel: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { title, description, warning } = turnOnConfirmation(flag);

  const confirm = async () => {
    setBusy(true);
    setError(null);
    try {
      await onConfirm();
    } catch (caught) {
      setError(saveErrorMessage(caught));
      setBusy(false);
      return;
    }
    onDone();
  };

  return (
    <ConfirmDialog
      open
      tone="brand"
      title={title}
      description={description}
      warning={warning}
      confirmLabel={texts.turnOn.confirm}
      busy={busy}
      error={error}
      onConfirm={() => void confirm()}
      onCancel={onCancel}
    />
  );
}
