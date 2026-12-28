"use client";

import { useCallback, useState } from "react";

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
const { list, notices } = texts;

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
  const [flags, setFlags] = useState(loaded);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [turningOn, setTurningOn] = useState<FeatureFlagSetting | null>(null);
  const [turningOff, setTurningOff] = useState(false);
  const [editing, setEditing] = useState<FeatureFlagSetting | null>(null);

  const dismiss = useCallback(() => setFeedback(null), []);

  /** Grava e põe na lista o que a API devolveu. */
  const save = useCallback(async (name: string, request: FeatureFlagRequest) => {
    const saved = await fetchJson<FeatureFlagSetting>(featureFlagUrl(name), {
      method: "PUT",
      body: JSON.stringify(request),
    });
    setFlags((current) => current.map((flag) => (flag.name === name ? saved : flag)));
    return saved;
  }, []);

  /** Desligar vale na hora e pode ser desfeito; ligar pede confirmação. */
  const turnOff = async (flag: FeatureFlagSetting) => {
    if (turningOff) return;
    setTurningOff(true);
    setFeedback(null);
    try {
      setFeedback({ kind: "turnedOff", flag: await save(flag.name, toggleRequest(flag, false)) });
    } catch (error) {
      setFeedback({ kind: "error", message: saveErrorMessage(error) });
    } finally {
      setTurningOff(false);
    }
  };

  const toggle = (flag: FeatureFlagSetting) => {
    if (flag.enabled) {
      void turnOff(flag);
    } else {
      setFeedback(null);
      setTurningOn(flag);
    }
  };

  const edit = (flag: FeatureFlagSetting) => {
    setFeedback(null);
    setEditing(flag);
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

      <FlagList flags={flags} onToggle={toggle} onEdit={edit} />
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
