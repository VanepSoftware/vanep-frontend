"use client";

import { BanIcon, TriangleAlertIcon } from "lucide-react";
import { useId, useState } from "react";

import { Modal } from "@/components/ui/modal";
import { type MissingNotice, clientSubtitle } from "@/lib/admin/clients/details";
import type { ClientDetails } from "@/lib/admin/clients/types";
import { initials } from "@/lib/admin/driver-compliance/queue";
import { interpolate, t } from "@/lib/l10n";

const page = t("admin").clients.page;

export function ClientHeader({ client }: { client: ClientDetails }) {
  return (
    <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-background p-6">
      <div className="flex min-w-0 items-center gap-4">
        <Initials name={client.name} className="size-14 text-lg" />
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-bold break-words text-foreground">{client.name}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{clientSubtitle(client)}</p>
        </div>
      </div>
      <SuspendButton name={client.name} />
    </section>
  );
}

export function Initials({ name, className }: { name: string; className: string }) {
  return (
    <span
      aria-hidden="true"
      className={`flex flex-none items-center justify-center rounded-full bg-brand-soft font-semibold text-brand-strong ${className}`}
    >
      {initials(name)}
    </span>
  );
}

function SuspendButton({ name }: { name: string }) {
  const [open, setOpen] = useState(false);
  const titleId = useId();
  const close = () => setOpen(false);

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className="inline-flex h-10 items-center gap-2 rounded-[10px] bg-danger px-4 text-sm font-semibold text-white transition-opacity hover:opacity-90"
      >
        <BanIcon className="size-4" aria-hidden="true" />
        {page.suspend.action}
      </button>
      <Modal open={open} onClose={close} labelledBy={titleId}>
        <div className="p-6">
          <h2 id={titleId} className="font-display text-lg font-bold text-foreground">
            {page.suspend.title}
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">{interpolate(page.suspend.body, { name })}</p>
          <div className="mt-6 flex justify-end">
            <button
              type="button"
              onClick={close}
              className="h-10 rounded-[10px] bg-brand px-4 text-sm font-semibold text-brand-foreground hover:bg-brand-strong"
            >
              {page.suspend.close}
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}

export function MissingBanner({ notice }: { notice: MissingNotice }) {
  const titleId = useId();
  return (
    <section
      aria-labelledby={titleId}
      className="flex items-start gap-3 rounded-2xl border border-warning-border bg-warning-soft px-5 py-4"
    >
      <TriangleAlertIcon className="mt-0.5 size-5 flex-none text-warning" aria-hidden="true" />
      <div>
        <h2 id={titleId} className="text-sm font-bold text-warning">
          {notice.title}
        </h2>
        <p className="mt-0.5 text-sm text-foreground/80">{notice.body}</p>
      </div>
    </section>
  );
}
