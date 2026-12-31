"use client";

import { Tooltip as TooltipPrimitive } from "radix-ui";

type TooltipProps = { text: string; children: React.ReactNode; className?: string };

export function Tooltip({ text, children, className = "" }: TooltipProps) {
  return (
    <TooltipPrimitive.Provider delayDuration={150}>
      <TooltipPrimitive.Root>
        <TooltipPrimitive.Trigger
          type="button"
          aria-label={text}
          className={`inline-flex cursor-default rounded-full outline-none focus-visible:ring-2 focus-visible:ring-brand ${className}`}
        >
          {children}
        </TooltipPrimitive.Trigger>
        <TooltipPrimitive.Portal>
          <TooltipPrimitive.Content
            sideOffset={6}
            className="z-50 rounded-lg bg-foreground px-2.5 py-1.5 text-xs font-medium text-background shadow-md"
          >
            {text}
            <TooltipPrimitive.Arrow className="fill-foreground" />
          </TooltipPrimitive.Content>
        </TooltipPrimitive.Portal>
      </TooltipPrimitive.Root>
    </TooltipPrimitive.Provider>
  );
}
