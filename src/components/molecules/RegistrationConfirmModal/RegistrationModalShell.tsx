import { useEffect, useRef, type ReactNode, type RefObject } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useI18n } from "../../../i18n";

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];
const EASE_IN: [number, number, number, number] = [0.4, 0, 1, 1];

type RegistrationModalTone = "confirm" | "warning";

interface RegistrationModalShellProps {
  open: boolean;
  tone: RegistrationModalTone;
  busy?: boolean;
  onCancel: () => void;
  titleId: string;
  describedById?: string;
  initialFocusRef: RefObject<HTMLElement | null>;
  children: ReactNode;
}

// Shared dialog frame for the public Open Play registration modals: blurred
// pine backdrop, rounded white card, focus trap, body scroll lock, and focus
// restore. The two tones keep their Stitch motion signatures: spring rise for
// the confirmation card, a short shake for the no-show warning.
export function RegistrationModalShell({
  open,
  tone,
  busy = false,
  onCancel,
  titleId,
  describedById,
  initialFocusRef,
  children,
}: RegistrationModalShellProps) {
  return (
    <AnimatePresence>
      {open && (
        <ModalShellContent
          tone={tone}
          busy={busy}
          onCancel={onCancel}
          titleId={titleId}
          describedById={describedById}
          initialFocusRef={initialFocusRef}
        >
          {children}
        </ModalShellContent>
      )}
    </AnimatePresence>
  );
}

function ModalShellContent({
  tone,
  busy,
  onCancel,
  titleId,
  describedById,
  initialFocusRef,
  children,
}: Omit<RegistrationModalShellProps, "open">) {
  const { t } = useI18n();
  const reduce = useReducedMotion();
  const dialogRef = useRef<HTMLDivElement>(null);
  const warning = tone === "warning";

  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    initialFocusRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      if (previous?.isConnected) previous.focus();
    };
  }, [initialFocusRef]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        if (!busy) {
          event.preventDefault();
          onCancel();
        }
        return;
      }
      if (event.key !== "Tab") return;
      const root = dialogRef.current;
      if (!root) return;
      const focusable = Array.from(
        root.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((element) => element.offsetParent !== null);
      if (focusable.length === 0) {
        event.preventDefault();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (event.shiftKey) {
        if (active === first || !root.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last || !root.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [busy, onCancel]);

  const cardInitial = reduce
    ? false
    : warning
      ? { opacity: 0, scale: 0.94, x: 0, y: 8 }
      : { opacity: 0, scale: 0.88, x: 0, y: 12 };
  const cardAnimate = reduce
    ? undefined
    : warning
      ? {
          opacity: [0, 1, 1, 1, 1],
          scale: [0.94, 1.01, 1.01, 1.01, 1],
          x: [0, -4, 4, -2, 0],
          y: [8, 0, 0, 0, 0],
        }
      : { opacity: 1, scale: 1, x: 0, y: 0 };
  const cardTransition = reduce
    ? undefined
    : warning
      ? { duration: 0.45, times: [0, 0.45, 0.65, 0.82, 1], ease: EASE_OUT }
      : { type: "spring" as const, stiffness: 360, damping: 24, mass: 0.9 };

  return (
    <div
      data-tone={tone}
      className="openplay-confirm fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
    >
      <motion.div
        aria-hidden="true"
        className={`openplay-confirm-backdrop absolute inset-0 ${
          warning ? "backdrop-blur-[4px]" : "backdrop-blur-[8px]"
        }`}
        initial={reduce ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={reduce ? undefined : { opacity: 0, transition: { duration: 0.2, ease: EASE_IN } }}
        transition={{ duration: warning ? 0.3 : 0.35, ease: EASE_OUT }}
        onClick={() => {
          if (!busy) onCancel();
        }}
      />

      <motion.div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={describedById}
        className={`openplay-confirm-card relative z-10 w-full bg-[var(--opc-card)] ${
          warning
            ? "openplay-confirm-card--warning max-w-[360px] overflow-hidden rounded-[32px] p-6 pt-7 text-center"
            : "max-w-[440px] rounded-[32px] p-6 pt-7 sm:p-8"
        }`}
        initial={cardInitial}
        animate={cardAnimate}
        exit={
          reduce
            ? undefined
            : {
                opacity: 0,
                scale: warning ? 0.96 : 0.96,
                y: 8,
                transition: { duration: 0.18, ease: EASE_IN },
              }
        }
        transition={cardTransition}
      >
        <button
          type="button"
          aria-label={t("common.close")}
          disabled={busy}
          onClick={onCancel}
          className={`absolute flex h-11 w-11 items-center justify-center rounded-full bg-[var(--opc-low)] text-[var(--opc-ink-soft)] transition-colors hover:bg-[var(--opc-container)] hover:text-[var(--opc-primary)] active:scale-95 disabled:opacity-50 sm:h-9 sm:w-9 ${
            warning ? "right-4 top-4" : "right-4 top-4 sm:right-5 sm:top-5"
          }`}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            className="h-5 w-5"
          >
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>

        {children}
      </motion.div>
    </div>
  );
}
