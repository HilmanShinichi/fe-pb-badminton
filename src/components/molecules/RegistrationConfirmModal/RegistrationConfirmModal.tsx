import { useId, useRef } from "react";
import { motion, useReducedMotion } from "motion/react";
import { fixMabarIcon } from "../../../assets/fixMabarIcon";
import { RegistrationModalShell } from "./RegistrationModalShell";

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
export function RegistrationConfirmModal({
  open,
  title,
  subtitle,
  confirmLabel,
  cancelLabel,
  busyLabel,
  busy = false,
  onConfirm,
  onCancel,
}: RegistrationConfirmModalProps) {
  const reduce = useReducedMotion();
  const id = useId();
  const titleId = `${id}-title`;
  const subtitleId = `${id}-subtitle`;
  const cancelRef = useRef<HTMLButtonElement>(null);

  return (
    <RegistrationModalShell
      open={open}
      tone="confirm"
      busy={busy}
      onCancel={onCancel}
      titleId={titleId}
      describedById={subtitleId}
      initialFocusRef={cancelRef}
    >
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
    </RegistrationModalShell>
  );
}
