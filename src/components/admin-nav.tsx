"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { useCan } from "@/components/admin/admin-permissions";
import { useContractActionCount } from "@/components/admin/contract-action-count";
import { useDriverReviewCounts } from "@/components/admin/driver-review-counts";
import type { Permission } from "@/lib/admin/permissions";
import { interpolate, t } from "@/lib/l10n";

const sidebar = t("admin").sidebar;
const queue = t("admin").driverReview.queue;

type NavItem = {
  href: string;
  label: string;
  /** Basta ter uma delas, como nos endpoints que a tela lê. */
  anyOf: Permission[];
  badge?: "driverReview" | "contracts";
};

type NavGroup = {
  label: string;
  items: NavItem[];
};

const groups: NavGroup[] = [
  {
    label: sidebar.sectionLabel,
    items: [
      { href: "/admin/clients", label: sidebar.clients, anyOf: ["list_clients"] },
      {
        href: "/admin/drivers",
        label: sidebar.drivers,
        anyOf: ["review_documents", "approve_driver"],
        badge: "driverReview"
      },
      { href: "/admin/contracts", label: sidebar.contracts, anyOf: ["list_contracts"], badge: "contracts" }
    ]
  },
  {
    label: sidebar.systemLabel,
    items: [{ href: "/admin/feature-flags", label: sidebar.featureFlags, anyOf: ["list_feature_flags"] }]
  }
];

/** Os grupos só com o que a pessoa pode abrir; grupo vazio some. */
function useVisibleGroups(): NavGroup[] {
  const can = useCan();
  return groups
    .map((group) => ({ ...group, items: group.items.filter((item) => item.anyOf.some(can)) }))
    .filter((group) => group.items.length > 0);
}

/** O número do item: quantos precisam de ação; nada quando é zero ou sem permissão. */
function useBadge(item: NavItem): number {
  const { counts } = useDriverReviewCounts();
  const { count: contracts } = useContractActionCount();
  if (item.badge === "driverReview") return counts?.badge ?? 0;
  if (item.badge === "contracts") return contracts.status === "ready" ? contracts.count : 0;
  return 0;
}

const BADGE_LABEL = { driverReview: queue.badgeLabel, contracts: sidebar.contractsBadgeLabel } as const;

function NavBadge({ item, count, active }: { item: NavItem; count: number; active: boolean }) {
  if (count <= 0 || !item.badge) return null;
  return (
    <span
      aria-label={interpolate(BADGE_LABEL[item.badge], { count })}
      className={`inline-flex h-5 min-w-5.5 items-center justify-center rounded-full px-1.5 text-xs font-semibold ${
        active ? "bg-brand text-brand-foreground" : "bg-brand-soft text-brand-strong"
      }`}
    >
      {count}
    </span>
  );
}

function NavLink({ item, pathname, compact }: { item: NavItem; pathname: string; compact: boolean }) {
  const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
  const badge = useBadge(item);
  const layout = compact ? "whitespace-nowrap px-3 py-1.5" : "px-3 py-2";
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={`flex items-center justify-between gap-2 rounded-lg text-sm font-medium transition-all duration-200 active:scale-[0.98] ${layout} ${
        active
          ? "bg-brand-soft text-brand"
          : "text-muted-foreground hover:bg-muted hover:text-foreground"
      }`}
    >
      {item.label}
      <NavBadge item={item} count={badge} active={active} />
    </Link>
  );
}

/** Navegação lateral do painel, com destaque para a rota atual. */
export function AdminNav() {
  const pathname = usePathname();
  const visible = useVisibleGroups();

  return (
    <nav className="flex flex-1 flex-col gap-7">
      {visible.map((group) => (
        <div key={group.label}>
          <p className="px-3 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            {group.label}
          </p>
          <ul className="mt-2 flex flex-col gap-0.5">
            {group.items.map((item) => (
              <li key={item.href}>
                <NavLink item={item} pathname={pathname} compact={false} />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

/** Versão horizontal usada no topo em telas pequenas. */
export function AdminNavCompact() {
  const pathname = usePathname();
  const items = useVisibleGroups().flatMap((group) => group.items);

  return (
    <nav className="flex gap-2 overflow-x-auto px-6 py-3">
      {items.map((item) => (
        <NavLink key={item.href} item={item} pathname={pathname} compact />
      ))}
    </nav>
  );
}
