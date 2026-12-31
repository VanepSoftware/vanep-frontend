import Link from "next/link";

import type { Banner, BannerAction } from "@/lib/admin/contracts/banner";
import type { Contract } from "@/lib/admin/contracts/types";
import { clientPageHref } from "@/lib/admin/clients/urls";
import { driverPageHref } from "@/lib/admin/contracts/urls";
import { t } from "@/lib/l10n";

const parties = t("admin").contracts.page.parties;

const TONE: Record<Banner["tone"], string> = {
  danger: "border-danger-border bg-danger-soft",
  warning: "border-warning-border bg-warning-soft",
  neutral: "border-border bg-muted",
};

export const BANNER_BUTTON = {
  primary:
    "inline-flex h-9 items-center rounded-[10px] bg-brand px-3.5 text-sm font-semibold text-brand-foreground hover:bg-brand-strong disabled:pointer-events-none disabled:opacity-50",
  secondary:
    "inline-flex h-9 items-center rounded-[10px] border border-border bg-background px-3.5 text-sm font-semibold text-foreground hover:border-border-strong hover:bg-muted disabled:pointer-events-none disabled:opacity-50",
} as const;

type ContractBannerProps = {
  banner: Banner;
  contract: Contract;
  /**
   * Os botões que mudam o contrato ("Gerar documento de novo", "Enviar",
   * "Cancelar"). "Ver motorista" e "Ver cliente" são links e ficam aqui.
   */
  renderAction?: (action: BannerAction, options: { primary: boolean }) => React.ReactNode;
};

/** A faixa do topo da página do contrato (design D9). */
export function ContractBanner({ banner, contract, renderAction }: ContractBannerProps) {
  const titleId = `banner-${banner.kind}`;
  const actions = banner.actions
    .map(({ action, primary = false }) => ({
      action,
      node:
        action === "viewDriver" ? (
          <Link href={driverPageHref(contract.driverToken)} className={BANNER_BUTTON.secondary}>
            {parties.viewDriver}
          </Link>
        ) : action === "viewClient" ? (
          <Link href={clientPageHref(contract.clientToken)} className={BANNER_BUTTON.secondary}>
            {parties.viewClient}
          </Link>
        ) : (
          (renderAction?.(action, { primary }) ?? null)
        ),
    }))
    .filter(({ node }) => node !== null);

  return (
    <section role={banner.role} aria-labelledby={titleId} className={`mb-6 rounded-2xl border p-5 ${TONE[banner.tone]}`}>
      <h2 id={titleId} className="font-display text-base font-bold text-foreground">
        {banner.title}
      </h2>
      <p className="mt-1 max-w-3xl text-sm text-foreground/80">{banner.body}</p>
      {actions.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {actions.map(({ action, node }) => (
            <span key={action}>{node}</span>
          ))}
        </div>
      )}
    </section>
  );
}
