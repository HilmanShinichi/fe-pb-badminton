import { useId, useRef } from "react";
import { motion, useReducedMotion } from "motion/react";
import { useI18n } from "../../../i18n";
import { warningIcon } from "../../../assets/warningIcon";
import { RegistrationModalShell } from "./RegistrationModalShell";

interface RegistrationWarningModalProps {
  open: boolean;
  count: number;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

// Warning shown before registration when the selected player already has
// three or more NO_SHOW records. It replaces the regular confirmation card so
// the player sees the exact count and can still commit to showing up.
export function RegistrationWarningModal({
  open,
  count,
  busy = false,
  onConfirm,
  onCancel,
}: RegistrationWarningModalProps) {
  const { t } = useI18n();
  const reduce = useReducedMotion();
  const id = useId();
  const titleId = `${id}-title`;
  const alertId = `${id}-alert`;
  const subtitleId = `${id}-subtitle`;
  const cancelRef = useRef<HTMLButtonElement>(null);

  const countTemplate = t("openPlay.confirmWarningCount");
  const hasCountSlot = countTemplate.includes("{count}");
  const [countBefore, countAfter] = hasCountSlot ? countTemplate.split("{count}") : [countTemplate, ""];

  return (
    <RegistrationModalShell
      open={open}
      tone="warning"
      busy={busy}
      onCancel={onCancel}
      titleId={titleId}
      describedById={`${alertId} ${subtitleId}`}
      initialFocusRef={cancelRef}
    >
      <motion.div
        className="mx-auto mb-4 flex h-[150px] w-[150px] items-center justify-center rounded-full bg-[var(--opc-warning-soft)]"
        animate={reduce ? undefined : { y: [0, -4, 0], scale: [1, 1.02, 1] }}
        transition={reduce ? undefined : { duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
      >
        <img
          src={warningIcon}
          alt=""
          draggable={false}
          className="h-[142px] w-[142px] rounded-full object-cover"
        />
      </motion.div>

      <div className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-[var(--opc-warning-soft)] px-3 py-1 text-[11px] font-semibold uppercase leading-[14px] tracking-[0.04em] text-[var(--opc-warning-ink)]">
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className="h-[15px] w-[15px] shrink-0">
          <path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z" />
        </svg>
        <span>{t("openPlay.confirmWarningBadge")}</span>
      </div>

      <h2
        id={titleId}
        className="mb-4 font-display text-[24px] font-bold leading-[30px] tracking-[-0.015em] text-[var(--opc-primary-container)]"
      >
        {t("openPlay.confirmWarningTitle")}
      </h2>

      <motion.div
        id={alertId}
        className="mb-3 rounded-[16px] bg-[var(--opc-warning-soft)] px-4 py-3.5"
        animate={
          reduce
            ? undefined
            : {
                scale: [1, 1.015, 1],
                boxShadow: [
                  "0 0 0 0 rgba(245, 158, 11, 0.35)",
                  "0 0 0 8px rgba(245, 158, 11, 0)",
                  "0 0 0 0 rgba(245, 158, 11, 0)",
                ],
              }
        }
        transition={reduce ? undefined : { duration: 0.9, delay: 0.35, ease: "easeOut" }}
      >
        <p className="text-sm leading-relaxed text-[var(--opc-ink)]">
          {countBefore}
          {hasCountSlot && (
            <strong className="inline-block align-baseline font-display text-[20px] font-bold text-[var(--opc-warning-ink)]">
              {count}x
            </strong>
          )}
          {countAfter}
        </p>
      </motion.div>

      <p id={subtitleId} className="mb-6 text-[13px] leading-[18px] text-[var(--opc-ink-soft)]">
        {t("openPlay.confirmWarningSubtitle")}
      </p>

      <div className="grid grid-cols-2 gap-3">
        <button
          ref={cancelRef}
          type="button"
          disabled={busy}
          onClick={onCancel}
          className="flex h-11 items-center justify-center rounded-full border border-[var(--opc-outline)] bg-[var(--opc-card)] px-3 text-[13px] font-semibold leading-4 tracking-[0.01em] text-[var(--opc-primary-container)] transition-all duration-150 hover:bg-[var(--opc-low)] active:scale-95 disabled:opacity-50"
        >
          {t("openPlay.confirmWarningCancel")}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={onConfirm}
          className="flex h-11 items-center justify-center gap-1.5 rounded-full bg-[var(--opc-primary-container)] px-3 text-[13px] font-semibold leading-4 tracking-[0.01em] text-white shadow-sm transition-all duration-150 hover:opacity-95 active:scale-95 disabled:opacity-60"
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
          <span>{busy ? t("openPlay.confirmJoinBusy") : t("openPlay.confirmWarningConfirm")}</span>
        </button>
      </div>
    </RegistrationModalShell>
  );
}
