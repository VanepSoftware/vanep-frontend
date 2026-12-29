"use client";

import { DropdownMenu } from "radix-ui";

import { useCan } from "@/components/admin/admin-permissions";
import { type MenuAction, actionPermission, contractMenu } from "@/lib/admin/contracts/actions";
import type { Contract } from "@/lib/admin/contracts/types";
import { t } from "@/lib/l10n";

const texts = t("admin").contracts.actions;

type ContractMenuProps = {
  contract: Contract;
  onAction: (action: MenuAction) => void;
  onCopy: () => void;
};

/** "Mais ações": muda com o status; um item bloqueado mostra o motivo (design D12 e D17). */
export function ContractMenu({ contract, onAction, onCopy }: ContractMenuProps) {
  const can = useCan();
  const entries = contractMenu(contract).filter((entry) => can(actionPermission(entry.action)));
  const item =
    "flex cursor-pointer flex-col rounded-lg px-3 py-2 text-left outline-none data-highlighted:bg-muted data-disabled:cursor-not-allowed data-disabled:opacity-60";

  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger className="inline-flex h-10 items-center gap-2 rounded-[10px] border border-border bg-background px-3.5 text-sm font-semibold text-foreground hover:border-border-strong data-[state=open]:bg-brand-soft">
        {texts.trigger}
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={6}
          className="z-50 w-72 rounded-xl border border-border bg-background p-1 shadow-xl"
        >
          <DropdownMenu.Item className={item} onSelect={onCopy}>
            <span className="text-sm font-medium text-foreground">{texts.copy}</span>
          </DropdownMenu.Item>
          {entries.length > 0 && <DropdownMenu.Separator className="my-1 h-px bg-border" />}
          {entries.map((entry) => (
            <DropdownMenu.Item
              key={entry.action}
              disabled={entry.disabled}
              className={item}
              onSelect={() => onAction(entry.action)}
            >
              <span
                className={`text-sm font-medium ${
                  entry.action === "delete" || entry.action === "cancel" ? "text-danger" : "text-foreground"
                }`}
              >
                {entry.label}
              </span>
              <span className="text-[13px] text-muted-foreground">{entry.description}</span>
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
