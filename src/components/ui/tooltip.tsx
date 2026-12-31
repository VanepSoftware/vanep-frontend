"use client";

import { Tooltip as TooltipPrimitive } from "radix-ui";
import { useRef, useState } from "react";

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
        <TooltipBubble text={text} />
      </TooltipPrimitive.Root>
    </TooltipPrimitive.Provider>
  );
}

export function TruncatedText({ text, className = "" }: { text: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [open, setOpen] = useState(false);

  const isCut = () => ref.current != null && ref.current.scrollWidth > ref.current.clientWidth;

  return (
    <TooltipPrimitive.Provider delayDuration={150}>
      <TooltipPrimitive.Root open={open} onOpenChange={(next) => setOpen(next && isCut())}>
        <TooltipPrimitive.Trigger asChild>
          <span ref={ref} className={`block truncate ${className}`}>
            {text}
          </span>
        </TooltipPrimitive.Trigger>
        <TooltipBubble text={text} />
      </TooltipPrimitive.Root>
    </TooltipPrimitive.Provider>
  );
}

function TooltipBubble({ text }: { text: string }) {
  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Content
        sideOffset={6}
        className="z-50 max-w-80 rounded-lg bg-foreground px-2.5 py-1.5 text-xs font-medium wrap-anywhere text-background shadow-md"
      >
        {text}
        <TooltipPrimitive.Arrow className="fill-foreground" />
      </TooltipPrimitive.Content>
    </TooltipPrimitive.Portal>
  );
}
