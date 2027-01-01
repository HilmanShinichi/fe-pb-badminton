import { useEffect, useId, useRef } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useI18n } from "../../../i18n";
import { fixMabarIcon } from "../../../assets/fixMabarIcon";

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];
const EASE_IN: [number, number, number, number] = [0.4, 0, 1, 1];

interface RegistrationConfirmModalProps {
  open: boolean;
  title: string;
  subtitle: string;
  confirmLabel: string;
  cancelLabel: string;
  busyLabel: string;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

// Confirmation before a public Open Play registration is posted. Keeps the
// Stitch editorial modal: blurred pine backdrop, cream badge with the chibi
// mascot, and a lime confirm pill. Joining is a commitment, so the dialog
// starts focus on the dismiss button and traps Tab inside the card.
export function RegistrationConfirmModal(props: RegistrationConfirmModalProps) {
  return <AnimatePresence>{props.open && <ModalInner {...props} />}</AnimatePresence>;
}

function ModalInner({
  title,
  subtitle,
  confirmLabel,
  cancelLabel,
  busyLabel,
  busy = false,
  onConfirm,
  onCancel,
}: RegistrationConfirmModalProps) {
  const { t } = useI18n();
  const reduce = useReducedMotion();
  const id = useId();
  const titleId = `${id}-title`;
  const subtitleId = `${id}-subtitle`;
  const dialogRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    cancelRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      if (previous?.isConnected) previous.focus();
    };
  }, []);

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

  return (
    <div className="openplay-confirm fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
      <motion.div
        aria-hidden="true"
        className="openplay-confirm-backdrop absolute inset-0 backdrop-blur-[8px]"
        initial={reduce ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={reduce ? undefined : { opacity: 0, transition: { duration: 0.2, ease: EASE_IN } }}
        transition={{ duration: 0.35, ease: EASE_OUT }}
        onClick={() => {
          if (!busy) onCancel();
        }}
      />

      <motion.div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={subtitleId}
        className="openplay-confirm-card relative z-10 w-full max-w-[440px] rounded-[32px] bg-[var(--opc-card)] p-6 pt-7 sm:p-8"
        initial={reduce ? false : { opacity: 0, scale: 0.88, y: 12 }}
        animate={reduce ? undefined : { opacity: 1, scale: 1, y: 0 }}
        exit={
          reduce
            ? undefined
            : { opacity: 0, scale: 0.96, y: 8, transition: { duration: 0.18, ease: EASE_IN } }
        }
        transition={
          reduce
            ? undefined
            : { type: "spring", stiffness: 360, damping: 24, mass: 0.9 }
        }
      >
        <button
          type="button"
          aria-label={t("common.close")}
          disabled={busy}
          onClick={onCancel}
          className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-[var(--opc-low)] text-[var(--opc-ink-soft)] transition-colors hover:bg-[var(--opc-container)] hover:text-[var(--opc-primary)] active:scale-95 disabled:opacity-50 sm:right-5 sm:top-5 sm:h-9 sm:w-9"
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

        <div className="mb-5 mt-2 flex justify-center sm:mb-6">
          <motion.div
            className="flex h-[120px] w-[120px] items-center justify-center overflow-hidden rounded-full bg-[var(--opc-low)] shadow-sm sm:h-[140px] sm:w-[140px]"
            animate={reduce ? undefined : { y: [0, -5, 0] }}
            transition={reduce ? undefined : { duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
          >
            <img
              src={fixMabarIcon}
              alt=""
              draggable={false}
              className="h-full w-full object-cover"
            />
          </motion.div>
        </div>

        <div className="mb-6 space-y-2 text-center sm:mb-7">
          <h2
            id={titleId}
            className="font-display text-[20px] font-bold leading-[26px] tracking-[-0.015em] text-[var(--opc-primary)] sm:text-[24px] sm:leading-[30px]"
          >
            {title}
          </h2>
          <p id={subtitleId} className="text-sm leading-5 text-[var(--opc-ink-soft)]">
            {subtitle}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            ref={cancelRef}
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="flex h-11 flex-1 items-center justify-center whitespace-nowrap rounded-full border border-[var(--opc-outline)] bg-[var(--opc-card)] px-4 text-[13px] font-semibold leading-4 tracking-[0.01em] text-[var(--opc-primary)] transition-all duration-200 hover:bg-[var(--opc-low)] active:scale-95 disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className="flex h-11 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[var(--opc-lime)] px-4 text-[13px] font-semibold leading-4 tracking-[0.01em] text-[var(--opc-on-lime)] shadow-sm transition-all duration-200 hover:bg-[var(--opc-lime-hover)] active:scale-95 disabled:opacity-60"
          >
            {busy ? (
              <span
                aria-hidden="true"
                className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent"
              />
            ) : (
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-[18px] w-[18px] shrink-0"
              >
                <path d="M5 13l4 4L19 7" />
              </svg>
            )}
            <span>{busy ? busyLabel : confirmLabel}</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
}
