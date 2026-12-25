"use client";

import { AnimatePresence, motion, useDragControls } from "motion/react";
import { useId } from "react";
import { createPortal } from "react-dom";

import { cn } from "@/lib/cn";
import { useIsClient } from "@/lib/use-stored";

import { CloseIcon } from "./icons";
import { useDialog } from "./use-dialog";

/**
 * Secondary detail that would crowd the page: a bottom sheet on phones (drag
 * the handle down to close), a side panel from lg up.
 */
export function Sheet({
  open,
  onClose,
  title,
  children,
  action,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  children: React.ReactNode;
  /** A small control beside the close button, e.g. "Clear all". */
  action?: React.ReactNode;
  /** Pinned under the scrolling body, e.g. the button that applies it. */
  footer?: React.ReactNode;
}) {
  const ref = useDialog<HTMLDivElement>(open, onClose);
  const drag = useDragControls();
  const titleId = useId();
  // The panel only renders after a tap, so the server value never shows.
  const wide = typeof window !== "undefined" && window.matchMedia("(min-width: 1024px)").matches;
  const hidden = wide ? { x: "100%" } : { y: "100%" };

  const isClient = useIsClient();
  if (!isClient) return null;

  // Portalled: a sticky parent would otherwise trap the panel under the site header.
  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50">
          <motion.div
            className="absolute inset-0 bg-chocolate/50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            ref={ref}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            initial={hidden}
            animate={{ x: 0, y: 0 }}
            exit={hidden}
            transition={{ type: "spring", stiffness: 300, damping: 34 }}
            drag={wide ? false : "y"}
            dragControls={drag}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 100 || info.velocity.y > 500) onClose();
            }}
            className="absolute inset-x-0 bottom-0 flex max-h-[85svh] flex-col bg-sand lg:inset-y-0 lg:left-auto lg:right-0 lg:max-h-none lg:w-[460px]"
          >
            <div onPointerDown={(e) => drag.start(e)} className="flex touch-none justify-center pb-1 pt-3 lg:hidden" aria-hidden>
              <span className="h-1 w-10 rounded-full bg-chocolate/20" />
            </div>
            <div className="flex items-center justify-between border-b border-ink/10 px-5 pb-3 lg:px-8 lg:pt-6">
              <p id={titleId} className="display text-[26px] lg:text-[32px]">{title}</p>
              {action && <div className="ml-auto mr-3">{action}</div>}
              <button onClick={onClose} aria-label="Close" className="-mr-2 inline-flex size-11 items-center justify-center" data-autofocus>
                <CloseIcon />
              </button>
            </div>
            <div
              className={cn(
                "overflow-y-auto px-5 pt-6 text-[14px] leading-relaxed text-ink/80 lg:px-8",
                footer ? "pb-6" : "pb-[max(2rem,env(safe-area-inset-bottom))]",
              )}
            >
              {children}
            </div>
            {footer && <div className="mt-auto border-t border-ink/10 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] lg:px-8">{footer}</div>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
