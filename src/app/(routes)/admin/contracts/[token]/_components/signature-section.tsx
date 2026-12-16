import type { RichText } from "@/lib/admin/contracts/rich-text";
import { type SignatureStep, type StepState, signatureAside, signatureSteps } from "@/lib/admin/contracts/signature-steps";
import type { Contract } from "@/lib/admin/contracts/types";
import { t } from "@/lib/l10n";

const texts = t("admin").contracts;
const signature = texts.page.signature;

type SignatureSectionProps = { contract: Contract; now: Date };

/** "Assinatura": os 5 passos, ou a linha do contrato criado pela equipe (design D10). */
export function SignatureSection({ contract, now }: SignatureSectionProps) {
  const steps = signatureSteps(contract, now);
  const aside = signatureAside(contract);

  return (
    <section aria-labelledby="signature-title" className="rounded-2xl border border-border bg-background p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="signature-title" className="font-display text-lg font-bold text-foreground">
          {signature.title}
        </h2>
        {aside && <span className="text-sm font-medium text-muted-foreground">{aside}</span>}
      </div>
      {steps ? (
        <>
          <p className="mt-1 text-sm text-muted-foreground">{signature.description}</p>
          <ol aria-label={texts.steps.label} className="mt-5">
            {steps.map((step, index) => (
              <Step key={step.key} step={step} last={index === steps.length - 1} />
            ))}
          </ol>
        </>
      ) : (
        <p className="mt-1 text-sm text-muted-foreground">{signature.createdByTeam}</p>
      )}
    </section>
  );
}

const MARK: Record<StepState, string> = {
  done: "bg-success text-white",
  current: "bg-brand text-brand-foreground",
  failed: "bg-danger text-white",
  missed: "bg-muted text-muted-foreground",
  pending: "border-2 border-border-strong bg-background",
};

function Step({ step, last }: { step: SignatureStep; last: boolean }) {
  const muted = step.state === "pending" || step.state === "missed";
  return (
    <li className="relative flex gap-4 pb-6 last:pb-0">
      {!last && <span aria-hidden="true" className="absolute left-3.25 top-7 bottom-0 w-px bg-border" />}
      <span
        className={`relative flex h-7 w-7 flex-none items-center justify-center rounded-full ${MARK[step.state]}`}
      >
        <StepIcon state={step.state} />
        <span className="sr-only">{texts.steps.states[step.state]}</span>
      </span>
      <div className="min-w-0 pt-0.5">
        <p className={`text-sm font-semibold ${muted ? "text-muted-foreground" : "text-foreground"}`}>{step.title}</p>
        <p className="mt-0.5 text-sm text-muted-foreground">
          <Rich text={step.detail} />
        </p>
        {step.quote && (
          <figure className="mt-3 rounded-xl border border-border bg-background-deep px-4 py-3">
            <figcaption className="text-xs font-semibold text-muted-foreground">{step.quote.label}</figcaption>
            <blockquote className="mt-1 text-sm text-foreground">{step.quote.text}</blockquote>
          </figure>
        )}
        {step.note && (
          <p
            className={`mt-3 rounded-xl border px-4 py-3 text-sm ${
              step.note.tone === "warning"
                ? "border-warning-border bg-warning-soft text-foreground"
                : "border-border bg-background-deep text-muted-foreground"
            }`}
          >
            {step.note.text}
          </p>
        )}
      </div>
    </li>
  );
}

function Rich({ text }: { text: RichText }) {
  return text.map((part, index) =>
    part.strong ? (
      <strong key={index} className="font-semibold text-foreground">
        {part.text}
      </strong>
    ) : (
      <span key={index}>{part.text}</span>
    ),
  );
}

function StepIcon({ state }: { state: StepState }) {
  const common = {
    className: "h-3.5 w-3.5",
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 3,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };
  switch (state) {
    case "done":
      return (
        <svg {...common}>
          <path d="m5 12 5 5 9-10" />
        </svg>
      );
    case "current":
      return (
        <svg {...common} strokeWidth={2.5}>
          <circle cx="12" cy="12" r="8" />
          <path d="M12 8v4l2.5 1.5" />
        </svg>
      );
    case "failed":
    case "missed":
      return (
        <svg {...common}>
          <path d="M17 7 7 17M7 7l10 10" />
        </svg>
      );
    case "pending":
      return null;
  }
}
