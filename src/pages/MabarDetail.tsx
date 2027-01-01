import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { skipToken } from "@reduxjs/toolkit/query";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ApiError } from "../store/baseApi";
import {
  useAttendanceQuery,
  useBillingQuery,
  useCreateMatchMutation,
  useCreatePlayerMutation,
  useDeleteMatchMutation,
  useGenerateBillingMutation,
  useInventoryTxQuery,
  useMabarSummaryQuery,
  useMatchesQuery,
  usePeriodMembersQuery,
  usePeriodSummaryQuery,
  usePlayersAllQuery,
  useProductsQuery,
  useRemoveAttendanceMutation,
  useSaveAllocationMutation,
  useSaveSimpleStatsMutation,
  useSetAttendanceMutation,
  useSimpleStatsQuery,
  useUpdateBillingStatusMutation,
  useUpdateMabarMutation,
  useUpdateMabarNoteMutation,
  useSessionExpensesQuery,
  useAddSessionExpenseMutation,
  useDeleteSessionExpenseMutation,
  useMabarCancellationsQuery,
  useApproveMabarCancellationMutation,
  useRejectMabarCancellationMutation,
  type MabarSummary,
} from "../store/services";
import { dateId, rupiah, statusClass, statusLabel } from "../format";
import { useI18n } from "../i18n";
import { useTheme, type ThemeName } from "../theme";
import { ConfirmModal, ErrorBox, Field, Loading, MoneyInput, OpenPlayPdfModal, PlayerPicker, RichTextContent, RichTextEditor } from "../ui";
import type { MabarSession } from "../types";
import { normalizeRichTextForSave, richTextHasContent } from "../utils/richText";

const STATUSES = ["NOT_LISTED", "PRESENT", "LISTED", "CONFIRMED", "CANCELLED", "ABSENT", "NO_SHOW", "WAITING"];

// Badminton needs at least 4 players on court: calculations stay locked
// until this many players are marked PRESENT.
const MIN_PRESENT = 4;

type RecapMode = "simple" | "detail";

function initialMode(sessionType: string, sessionId: string): RecapMode {
  try {
    const saved = window.localStorage.getItem(`mabar-mode-${sessionId}`);
    if (saved === "simple" || saved === "detail") return saved;
  } catch {
    /* ignore */
  }
  return sessionType === "DAILY_EVENT" ? "simple" : "detail";
}

export function MabarDetailPage() {
  const { id = "" } = useParams();
  const summary = useMabarSummaryQuery(id);

  if (summary.isFetching && !summary.data) return <Loading />;
  if (summary.isError || !summary.data) return <ErrorBox message="Could not load session." onRetry={() => summary.refetch()} />;

  return <MabarDetailInner sessionId={id} sessionType={summary.data.session.type} summary={summary.data} onRetry={() => summary.refetch()} />;
}

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

const THEME_PILLS: Array<{ id: ThemeName; label: string }> = [
  { id: "modern", label: "Metro" },
  { id: "green", label: "Green" },
  { id: "light", label: "Light" },
];

function Reveal({
  children,
  delay = 0,
  className = "",
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y: 14, scale: 0.985 }}
      animate={
        reduce
          ? undefined
          : {
              opacity: [0, 1, 1],
              y: [14, -2, 0],
              scale: [0.985, 1.003, 1],
            }
      }
      transition={
        reduce
          ? undefined
          : {
              duration: 0.55,
              times: [0, 0.65, 1],
              ease: EASE_OUT,
              delay,
            }
      }
    >
      {children}
    </motion.div>
  );
}

function OpdTopBar() {
  const { theme, setTheme } = useTheme();
  const { lang, setLang } = useI18n();
  const currentTheme = THEME_PILLS.find((t) => t.id === theme) ?? THEME_PILLS[1];

  function cycleTheme() {
    const index = THEME_PILLS.findIndex((t) => t.id === theme);
    setTheme(THEME_PILLS[(index + 1) % THEME_PILLS.length].id);
  }

  return (
    <header className="-mx-3.5 mb-4 flex min-h-14 items-center justify-between gap-3 bg-[var(--opd-low)] px-4 shadow-sm sm:-mx-5 sm:px-6 lg:-mx-8 lg:px-8">
      <div className="flex min-w-0 items-center gap-2.5">
        <Link
          to="/mabar"
          className="font-display whitespace-nowrap text-[18px] font-bold leading-6 tracking-tight text-[var(--opd-primary)] transition-opacity hover:opacity-80"
        >
          Open Play
        </Link>
        <span className="hidden select-none text-[var(--opd-outline)] sm:inline" aria-hidden="true">/</span>
        <span className="hidden truncate text-sm leading-5 text-[var(--opd-ink-soft)] sm:inline">Sessions and attendance</span>
      </div>
      <div className="flex shrink-0 items-center gap-2 lg:hidden">
        <div className="hidden items-center gap-0.5 rounded-full bg-[var(--opd-container)] p-1 sm:flex" role="group" aria-label="Theme selector">
          {THEME_PILLS.map((item) => {
            const active = theme === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTheme(item.id)}
                aria-pressed={active}
                className={`h-8 whitespace-nowrap rounded-full px-3 text-[11px] font-semibold leading-[14px] tracking-[0.04em] transition-colors ${
                  active
                    ? "bg-[var(--opd-primary-container)] text-white shadow-sm"
                    : "text-[var(--opd-ink-soft)] hover:text-[var(--opd-ink)]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={cycleTheme}
          aria-label={`Change theme, current ${currentTheme.label}`}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[var(--opd-container)] px-3 text-[13px] font-semibold text-[var(--opd-ink-soft)] transition-colors hover:bg-[var(--opd-high)] active:scale-95 sm:hidden"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4" aria-hidden="true">
            <circle cx="12" cy="12" r="8" />
            <path d="M12 4a8 8 0 0 1 0 16Z" fill="currentColor" stroke="none" />
          </svg>
          {currentTheme.label}
        </button>

        <div className="hidden items-center gap-0.5 rounded-full bg-[var(--opd-container)] p-1 sm:flex" role="group" aria-label="Language selector">
          {(["id", "en"] as const).map((code) => {
            const active = lang === code;
            return (
              <button
                key={code}
                type="button"
                onClick={() => setLang(code)}
                aria-pressed={active}
                className={`h-8 min-w-9 rounded-full px-2.5 text-[11px] font-semibold leading-[14px] tracking-[0.04em] transition-colors ${
                  active
                    ? "bg-white font-bold text-[var(--opd-primary)] shadow-sm"
                    : "text-[var(--opd-ink-soft)] hover:text-[var(--opd-ink)]"
                }`}
              >
                {code.toUpperCase()}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => setLang(lang === "id" ? "en" : "id")}
          aria-label={`Change language, current ${lang === "id" ? "Bahasa Indonesia" : "English"}`}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[var(--opd-container)] px-3 text-[13px] font-semibold text-[var(--opd-ink-soft)] transition-colors hover:bg-[var(--opd-high)] active:scale-95 sm:hidden"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
            <path d="M4 5h9M8.5 3v2M11.5 5c-.6 3.2-2.6 5.6-5.5 7.2M6.2 8.5c1 2.3 2.8 4 5.2 5" />
            <path d="M13 20l3.5-9 3.5 9M14.4 17h4.2" />
          </svg>
          {lang === "id" ? "ID" : "EN"}
        </button>
      </div>
    </header>
  );
}

function KpiTile({
  label,
  value,
  sub,
  delay,
  valueClassName = "",
  wide = false,
  subClassName = "",
}: {
  label: string;
  value: string;
  sub?: string;
  delay: number;
  valueClassName?: string;
  wide?: boolean;
  subClassName?: string;
}) {
  return (
    <Reveal delay={delay} className={wide ? "col-span-2 lg:col-span-1" : ""}>
      <div
        className={`opd-card opd-lift flex h-full flex-col justify-between rounded-2xl p-4 ${
          wide ? "max-lg:flex-row max-lg:items-center" : ""
        }`}
      >
        <span className="text-[11px] font-semibold uppercase leading-[14px] tracking-[0.04em] text-[var(--opd-ink-soft)]">
          {label}
        </span>
        <div className={wide ? "max-lg:text-right lg:mt-2" : "mt-2"}>
          <div className={`font-display text-[24px] font-bold leading-[30px] tracking-[-0.015em] tabular-nums ${valueClassName}`}>
            {value}
          </div>
          {sub && (
            <p className={`mt-0.5 text-[13px] leading-[18px] text-[var(--opd-ink-soft)] ${subClassName}`}>{sub}</p>
          )}
        </div>
      </div>
    </Reveal>
  );
}

function AdminNoteCard({
  sessionId,
  initialNote,
  onSaved,
}: {
  sessionId: string;
  initialNote: string;
  onSaved: () => void;
}) {
  const { isId } = useI18n();
  const reduce = useReducedMotion();
  const [updateMabarNote, { isLoading: isUpdatingNote }] = useUpdateMabarNoteMutation();
  const [adminNote, setAdminNote] = useState(initialNote);
  const [noteMessage, setNoteMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setAdminNote(initialNote);
  }, [initialNote]);

  const hasNote = richTextHasContent(initialNote);
  const unsaved = initialNote !== adminNote;

  return (
    <Reveal delay={0.19}>
      <section id="admin-note" aria-label="Admin note" className="opd-card p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 id="admin-note-heading" className="font-display text-[18px] font-semibold leading-6 tracking-[-0.01em] text-[var(--opd-primary)]">
            {isId ? "Catatan Admin / S&K" : "Admin Note / T&C"}
          </h2>
          <button
            type="button"
            aria-expanded={open}
            aria-controls="admin-note-editor-panel"
            onClick={() => {
              setOpen((v) => !v);
              if (!open) setNoteMessage(null);
            }}
            className="opd-btn opd-btn-soft opd-tap shrink-0"
          >
            {open ? (isId ? "Tutup" : "Close") : isId ? "Ubah" : "Edit"}
          </button>
        </div>

        {!open && (
          <div className="mt-2.5 text-sm leading-5 text-[var(--opd-ink-soft)]">
            {hasNote ? (
              <RichTextContent html={initialNote} />
            ) : (
              <p>{isId ? "Tulis catatan atau S&K untuk peserta..." : "Write a note or T&C for participants..."}</p>
            )}
          </div>
        )}

        <AnimatePresence initial={false}>
          {open && (
            <motion.div
              id="admin-note-editor-panel"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: reduce ? 0 : 0.32, ease: EASE_OUT }}
              className="overflow-hidden"
            >
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setNoteMessage(null);
                  try {
                    const savedNote = normalizeRichTextForSave(adminNote);
                    await updateMabarNote({ id: sessionId, admin_note: savedNote }).unwrap();
                    setAdminNote(savedNote ?? "");
                    setNoteMessage({
                      type: "success",
                      text: isId ? "Catatan berhasil diperbarui." : "Note updated successfully.",
                    });
                    onSaved();
                  } catch (err) {
                    const apiErr = err as ApiError;
                    setNoteMessage({
                      type: "error",
                      text: apiErr.message || (isId ? "Gagal memperbarui catatan." : "Failed to update note."),
                    });
                  }
                }}
                className="space-y-3 pt-3"
              >
                {noteMessage && (
                  <p
                    role={noteMessage.type === "error" ? "alert" : "status"}
                    className={`rounded-2xl px-4 py-2 text-sm ${
                      noteMessage.type === "success" ? "bg-emerald-50 text-emerald-900" : "bg-red-50 text-red-800"
                    }`}
                  >
                    {noteMessage.text}
                  </p>
                )}
                <RichTextEditor
                  id="admin-note-editor"
                  value={adminNote}
                  onChange={setAdminNote}
                  placeholder={isId ? "Tulis catatan atau S&K untuk peserta..." : "Write a note or T&C for participants..."}
                  ariaLabelledBy="admin-note-heading"
                  minHeight={140}
                />
                <div className="flex flex-wrap items-center justify-end gap-2">
                  {unsaved && (
                    <span className="text-xs font-medium text-amber-700">
                      {isId ? "Perubahan belum disimpan" : "Unsaved changes"}
                    </span>
                  )}
                  <button type="submit" disabled={isUpdatingNote} className="opd-btn opd-btn-primary">
                    {isUpdatingNote
                      ? isId
                        ? "Menyimpan..."
                        : "Saving..."
                      : isId
                        ? "Simpan Catatan"
                        : "Save Note"}
                  </button>
                </div>
              </form>
            </motion.div>
          )}
        </AnimatePresence>

        <p className="mt-3 text-[13px] leading-[18px] text-[var(--opd-ink-soft)]">
          {isId
            ? "Ditampilkan secara read-only kepada peserta di halaman pendaftaran Open Play."
            : "Displayed read-only to participants on the Open Play registration page."}
        </p>
      </section>
    </Reveal>
  );
}

function MabarDetailInner({
  sessionId,
  sessionType,
  summary: s,
  onRetry,
}: {
  sessionId: string;
  sessionType: string;
  summary: MabarSummary;
  onRetry: () => void;
}) {
  const [mode, setMode] = useState<RecapMode>(() => initialMode(sessionType, sessionId));
  const [expenseOpen, setExpenseOpen] = useState(false);
  const { isId, lang } = useI18n();
  const reduce = useReducedMotion();

  useEffect(() => {
    try {
      window.localStorage.setItem(`mabar-mode-${sessionId}`, mode);
    } catch {
      /* ignore */
    }
  }, [mode, sessionId]);

  function focusAttendance() {
    const el = document.getElementById("add-present");
    el?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
    (el as HTMLElement | null)?.focus({ preventScroll: true });
  }

  function focusExpenses() {
    setExpenseOpen(true);
    requestAnimationFrame(() => {
      document.getElementById("session-expenses")?.scrollIntoView({
        behavior: reduce ? "auto" : "smooth",
        block: "start",
      });
    });
  }

  const subtitle = s.session.period_name ?? s.session.venue_description ?? (isId ? "Sesi Open Play" : "Open Play session");
  const profitLabel = s.profit >= 0 ? "Profit" : "Loss";
  const operatingSub = `Courts ${rupiah(s.court_cost)}${(s.prepaid_courts ?? 0) > 0 ? ` · Prepaid −${rupiah(s.prepaid_courts)}` : ""} · Shuttles ${rupiah(s.shuttlecock_cost)}${(s.other_expense ?? 0) > 0 ? ` · Other +${rupiah(s.other_expense)}` : ""}`;

  return (
    <div className="opd -mx-3.5 -mt-4 min-h-screen min-w-0 px-3.5 pb-28 text-[var(--opd-ink)] sm:-mx-5 sm:-mt-5 sm:px-5 sm:pb-12 lg:-mx-8 lg:px-8 lg:pb-12">
      <OpdTopBar />

      <div className="mx-auto w-full max-w-7xl space-y-4">
        <Reveal delay={0.04}>
          <section aria-label="Session overview" className="opd-hero relative overflow-hidden rounded-3xl px-5 py-5 sm:px-6">
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full opacity-10"
              fill="none"
              preserveAspectRatio="xMidYMid slice"
              viewBox="0 0 800 220"
            >
              <rect x="420" y="18" width="340" height="184" stroke="#cef05e" strokeWidth="1.5" />
              <line x1="450" x2="450" y1="18" y2="202" stroke="#cef05e" strokeWidth="1.2" />
              <line x1="730" x2="730" y1="18" y2="202" stroke="#cef05e" strokeWidth="1.2" />
              <line x1="590" x2="590" y1="18" y2="202" stroke="#cef05e" strokeDasharray="4 4" strokeWidth="1.5" />
              <line x1="420" x2="760" y1="42" y2="42" stroke="#cef05e" strokeWidth="1.2" />
              <line x1="420" x2="760" y1="178" y2="178" stroke="#cef05e" strokeWidth="1.2" />
              <line x1="525" x2="525" y1="18" y2="202" stroke="#cef05e" strokeWidth="1.2" />
              <line x1="655" x2="655" y1="18" y2="202" stroke="#cef05e" strokeWidth="1.2" />
            </svg>

            <div className="relative z-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center whitespace-nowrap rounded-full bg-[var(--opd-lime)] px-3 py-1 text-[11px] font-semibold uppercase leading-[14px] tracking-[0.04em] text-[var(--opd-on-lime)]">
                    {s.session.type === "PERIOD" ? "PERIOD OPEN PLAY" : "DAILY OPEN PLAY"}
                  </span>
                  <span className="inline-flex items-center rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold leading-[14px] tracking-[0.04em] text-white/90">
                    {statusLabel(s.status, lang)}
                  </span>
                </div>
                <h1 className="font-display text-[28px] font-bold leading-[34px] tracking-[-0.02em] text-white sm:text-[36px] sm:leading-[42px] sm:tracking-[-0.025em]">
                  {dateId(s.session.date, lang)}
                </h1>
                <p className="text-sm leading-5 text-[var(--opd-primary-fixed-dim)]">{subtitle}</p>
                <span className="mt-1 inline-flex items-center rounded-full bg-[var(--opd-lime)] px-3.5 py-1.5 text-[13px] font-semibold leading-4 tabular-nums text-[var(--opd-on-lime)] sm:hidden">
                  {profitLabel} {rupiah(s.profit)}
                </span>
              </div>

              <div className="hidden flex-col items-end gap-1.5 sm:flex">
                <span className="inline-flex items-center whitespace-nowrap rounded-full bg-[var(--opd-lime)] px-3 py-1 text-[11px] font-semibold leading-[14px] tracking-[0.04em] text-[var(--opd-on-lime)]">
                  {profitLabel}
                </span>
                <div className="font-display text-[36px] font-bold leading-[42px] tracking-[-0.025em] tabular-nums text-white">
                  {rupiah(s.profit)}
                </div>
              </div>
            </div>
          </section>
        </Reveal>

        <section aria-label="Session results" className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          <KpiTile
            delay={0.09}
            label="PROFIT / LOSS"
            value={rupiah(s.profit)}
            valueClassName={s.profit >= 0 ? "text-[var(--opd-primary)]" : "text-rose-700"}
          />
          <KpiTile
            delay={0.11}
            label="REVENUE"
            value={rupiah(s.revenue)}
            sub={`Paid bills ${rupiah(s.billed_paid ?? 0)}`}
          />
          <KpiTile
            delay={0.13}
            label="OPERATING COST"
            value={rupiah(s.operating_cost)}
            sub={operatingSub}
            subClassName="hidden sm:block"
          />
          <KpiTile
            delay={0.15}
            label="PLAYERS PRESENT"
            value={String(s.players_present)}
            sub={`${s.players_listed} listed · ${s.no_show} no-shows`}
          />
          <KpiTile
            delay={0.17}
            label="SHUTTLECOCKS"
            value={`${s.shuttlecock_used} pcs`}
            sub="Matches + simple recap"
            wide
            subClassName="hidden lg:block"
          />
        </section>

        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12">
          <Reveal delay={0.14} className="min-w-0 lg:col-span-7">
            <AttendancePanel
              sessionId={sessionId}
              session={s.session}
              sessionType={s.session.type}
              periodId={s.session.period_id ?? null}
            />
          </Reveal>

          <div className="min-w-0 space-y-4 lg:col-span-5">
            <AdminNoteCard
              sessionId={sessionId}
              initialNote={s.session.admin_note ?? ""}
              onSaved={onRetry}
            />
            <OtherExpensesPanel
              sessionId={sessionId}
              onExpensesChanged={onRetry}
              open={expenseOpen}
              onOpenChange={setExpenseOpen}
            />
            <BillingPanel
              sessionId={sessionId}
              sessionType={s.session.type}
              periodId={s.session.period_id ?? null}
            />
          </div>
        </div>

        <Reveal delay={0.2}>
          <section aria-label="Session setup" className="space-y-4">
            <div>
              <h2 className="font-display text-[18px] font-semibold leading-6 tracking-[-0.01em] text-[var(--opd-primary)]">
                {isId ? "Pengaturan sesi" : "Session setup"}
              </h2>
              <p className="mt-0.5 text-[13px] leading-[18px] text-[var(--opd-ink-soft)]">
                {isId
                  ? "Harga, jendela pendaftaran, dan pengajuan pembatalan untuk sesi ini."
                  : "Pricing, registration window, and cancellation requests for this session."}
              </p>
            </div>
            {s.session.type === "DAILY_EVENT" ? (
              <SessionCostPanel sessionId={sessionId} summary={s} onSaved={onRetry} />
            ) : (
              <>
                <RegistrationPanel sessionId={sessionId} summary={s} onSaved={onRetry} />
                <CancellationsPanel sessionId={sessionId} />
              </>
            )}
          </section>
        </Reveal>

        <Reveal delay={0.24}>
          <section aria-label="Recap" className="space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="font-display text-[18px] font-semibold leading-6 tracking-[-0.01em] text-[var(--opd-primary)]">
                  {isId ? "Rekap sesi" : "Session recap"}
                </h2>
                <p className="mt-0.5 text-[13px] leading-[18px] text-[var(--opd-ink-soft)]">
                  {isId ? "Catat permainan dan pemakaian kok." : "Record plays and shuttlecock usage."}
                </p>
              </div>
              <div
                role="group"
                aria-label="Recap mode"
                className="inline-flex items-center gap-0.5 rounded-full bg-[var(--opd-container)] p-1"
              >
                {(["simple", "detail"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={mode === m}
                    onClick={() => setMode(m)}
                    className={`min-h-[44px] rounded-full px-4 text-[13px] font-semibold leading-4 transition-all sm:min-h-[36px] ${
                      mode === m
                        ? "bg-[var(--opd-primary-container)] text-white shadow-sm"
                        : "text-[var(--opd-ink-soft)] hover:text-[var(--opd-ink)]"
                    }`}
                  >
                    {m === "simple" ? "Simple" : "Detailed 2v2"}
                  </button>
                ))}
              </div>
            </div>

            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={mode}
                initial={reduce ? false : { opacity: 0, x: 10 }}
                animate={reduce ? undefined : { opacity: 1, x: 0 }}
                exit={reduce ? undefined : { opacity: 0, x: -10 }}
                transition={reduce ? undefined : { duration: 0.25, ease: EASE_OUT }}
              >
                {mode === "simple" ? (
                  <SimpleRecapPanel sessionId={sessionId} onRetry={onRetry} />
                ) : (
                  <MatchesPanel sessionId={sessionId} />
                )}
              </motion.div>
            </AnimatePresence>
          </section>
        </Reveal>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 bg-white/95 shadow-[0_-8px_24px_-8px_rgba(20,55,40,0.16)] backdrop-blur-md lg:hidden">
        <div className="mx-auto flex h-16 max-w-md items-center gap-2 px-4">
          <button type="button" onClick={focusAttendance} className="opd-btn opd-btn-primary min-w-0 flex-1">
            {isId ? "Tambah pemain" : "Add player to attendance"}
          </button>
          <button type="button" onClick={focusExpenses} className="opd-btn opd-btn-lime shrink-0">
            + {isId ? "Pengeluaran" : "Add Expense"}
          </button>
        </div>
      </div>
    </div>
  );
}

function SessionCostPanel({ sessionId, summary: s, onSaved }: { sessionId: string; summary: MabarSummary; onSaved: () => void }) {
  const [error, setError] = useState("");
  const [update, updateState] = useUpdateMabarMutation();
  const [court, setCourt] = useState(s.session.court_cost);
  const [units, setUnits] = useState(s.session.shuttle_units_per_pack || 12);
  const [pack, setPack] = useState(s.session.shuttle_pack_price || (s.session.shuttlecock_price > 0 ? s.session.shuttlecock_price * 12 : 125000));
  const [price, setPrice] = useState(s.session.shuttlecock_price);

  useEffect(() => {
    setCourt(s.session.court_cost);
    setPrice(s.session.shuttlecock_price);
    setPack(s.session.shuttle_pack_price || (s.session.shuttlecock_price > 0 ? s.session.shuttlecock_price * 12 : 125000));
    setUnits(s.session.shuttle_units_per_pack || 12);
  }, [s.session.court_cost, s.session.shuttlecock_price, s.session.shuttle_pack_price, s.session.shuttle_units_per_pack]);

  const present = Math.max(1, s.players_present);
  const share = Math.floor(court / present);
  const suggested = Math.round(pack / Math.max(1, units));
  const dirty =
    court !== s.session.court_cost ||
    price !== s.session.shuttlecock_price ||
    pack !== s.session.shuttle_pack_price ||
    units !== s.session.shuttle_units_per_pack;

  function onPack(v: number) {
    setPack(Math.max(0, v || 0));
  }

  function onUnits(v: number) {
    setUnits(Math.max(1, v || 1));
  }

  async function submit() {
    try {
      await update({
        id: sessionId,
        body: {
          type: s.session.type,
          date: s.session.date,
          period_id: s.session.period_id,
          venue_id: s.session.venue_id,
          start_time: s.session.start_time,
          end_time: s.session.end_time,
          description: s.session.description,
          venue_description: s.session.venue_description,
          pricing_mode: s.session.pricing_mode,
          status: s.session.status,
          court_cost: Math.max(0, court),
          shuttlecock_price: Math.max(0, price),
          shuttle_pack_price: Math.max(0, pack),
          shuttle_units_per_pack: Math.max(1, units),
        },
      }).unwrap();
      setError("");
      onSaved();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not save session pricing.");
    }
  }

  return (
    <section aria-label="Session pricing" className="opd-card p-5">
      <div>
        <h2 className="font-display text-[18px] font-semibold leading-6 tracking-[-0.01em] text-[var(--opd-primary)]">Daily pricing</h2>
        <p className="mt-1 text-[13px] leading-[18px] text-[var(--opd-ink-soft)]">
          Set the pack price first ({units} pcs = {rupiah(pack)} → suggested {rupiah(suggested)}/shuttle),
          then set the final price/shuttle. Court cost is split evenly across players present ({s.players_present} now → {rupiah(share)} each).
          E.g. 3 shuttles × {rupiah(price)} = {rupiah(3 * price)}.
        </p>
      </div>
      {error && <p role="alert" className="mt-3 rounded-2xl bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>}
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Field label="Court cost (Rp)" hint="E.g. 90.000 for 3 hours.">
          <MoneyInput id="daily-court" value={court} onChange={(n) => setCourt(n)} />
        </Field>
        <Field label="Units/pack" hint="E.g. 12.">
          <input id="daily-units" type="number" min={1} className="w-full" value={units} onChange={(e) => onUnits(Number(e.target.value))} />
        </Field>
        <Field label="Shuttle pack price (Rp)" hint="Set this first.">
          <MoneyInput id="daily-pack" value={pack} onChange={(n) => onPack(n)} />
        </Field>
        <Field label="Price/shuttle (Rp)" hint={`You decide. Pack ÷ units suggests ≈ Rp${suggested.toLocaleString("id-ID")}.`}>
          <MoneyInput id="daily-shuttle" value={price} onChange={(n) => setPrice(n)} />
        </Field>
        <div className="sm:col-span-2">
          <button type="button" disabled={!dirty || updateState.isLoading} onClick={submit} className="opd-btn opd-btn-primary">
            {updateState.isLoading ? "Saving…" : "Save pricing"}
          </button>
        </div>
      </div>
    </section>
  );
}

function OtherExpensesPanel({
  sessionId,
  onExpensesChanged,
  open,
  onOpenChange,
}: {
  sessionId: string;
  onExpensesChanged: () => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const reduce = useReducedMotion();
  const { t } = useI18n();
  const [error, setError] = useState("");
  const [desc, setDesc] = useState("");
  const [amount, setAmount] = useState(0);
  const [category, setCategory] = useState("VENUE");

  const expenses = useSessionExpensesQuery(sessionId);
  const [addExpense, addState] = useAddSessionExpenseMutation();
  const [deleteExpense, deleteState] = useDeleteSessionExpenseMutation();

  const list = expenses.data ?? [];
  const total = list.reduce((acc, item) => acc + item.amount, 0);

  async function handleAdd() {
    if (!desc.trim()) {
      setError(t("mabar.placeholderExpenseDesc"));
      return;
    }
    if (amount <= 0) {
      setError("Nominal biaya harus lebih dari 0.");
      return;
    }
    try {
      await addExpense({
        sessionId,
        description: desc.trim(),
        amount,
        category,
      }).unwrap();
      setDesc("");
      setAmount(0);
      setError("");
      onExpensesChanged();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Gagal menambahkan pengeluaran.");
    }
  }

  async function handleDelete(expenseId: string) {
    try {
      await deleteExpense({ sessionId, expenseId }).unwrap();
      setError("");
      onExpensesChanged();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Gagal menghapus pengeluaran.");
    }
  }

  const toggleLabel = open ? (t("common.cancel") || "Close") : `+ ${t("mabar.btnAddExpense")}`;

  return (
    <Reveal delay={0.19}>
      <section id="session-expenses" aria-label="Other session expenses" className="opd-card scroll-mt-24 p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-[18px] font-semibold leading-6 tracking-[-0.01em] text-[var(--opd-primary)]">
            {t("mabar.otherExpensesTitle")}
          </h2>
          <button
            type="button"
            aria-expanded={open}
            aria-controls="session-expense-form"
            onClick={() => onOpenChange(!open)}
            className="opd-btn opd-btn-lime opd-tap hidden shrink-0 sm:inline-flex"
          >
            {toggleLabel}
          </button>
        </div>

        {list.length === 0 ? (
          <p className="mt-2.5 text-sm leading-5 text-[var(--opd-ink-soft)]">
            {t("mabar.noOtherExpenses")}
          </p>
        ) : (
          <div className="mt-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] leading-[18px] text-[var(--opd-ink-soft)]">
                {t("mabar.totalOtherExpenses")}
              </span>
              <span className="inline-flex items-center rounded-full bg-rose-50 px-3 py-1 text-[11px] font-semibold leading-[14px] tabular-nums text-rose-700">
                −{rupiah(total)}
              </span>
            </div>
            <ul className="space-y-1.5">
              {list.map((item) => (
                <li key={item.id} className="flex items-center gap-2 rounded-xl bg-[var(--opd-low)] px-3 py-2">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium leading-5 text-[var(--opd-ink)]">{item.note}</p>
                    <span className="mt-0.5 inline-block rounded-full bg-[var(--opd-card)] px-2 py-0.5 text-[11px] leading-[14px] text-[var(--opd-ink-soft)]">
                      {item.category === "VENUE"
                        ? t("mabar.categoryVenue")
                        : item.category === "EQUIPMENT"
                          ? t("mabar.categoryEquipment")
                          : t("mabar.categoryOther")}
                    </span>
                  </div>
                  <span className="shrink-0 whitespace-nowrap text-sm font-semibold tabular-nums text-rose-700">
                    −{rupiah(item.amount)}
                  </span>
                  <button
                    type="button"
                    disabled={deleteState.isLoading}
                    onClick={() => handleDelete(item.id)}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-rose-700 transition-colors hover:bg-rose-50 disabled:opacity-40"
                    title="Hapus pengeluaran ini"
                    aria-label={`Hapus pengeluaran ${item.note}`}
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
                      <path d="M4 7h16M9 7V4h6v3M6.5 7l.8 13h9.4l.8-13M10 11v5M14 11v5" />
                    </svg>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        <button
          type="button"
          aria-expanded={open}
          aria-controls="session-expense-form"
          onClick={() => onOpenChange(!open)}
          className="opd-btn opd-btn-lime mt-3 w-full sm:hidden"
        >
          {toggleLabel}
        </button>

        {error && !open && (
          <p role="alert" className="mt-2 text-xs font-medium text-red-700">{error}</p>
        )}

        <AnimatePresence initial={false}>
          {open && (
            <motion.div
              id="session-expense-form"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: reduce ? 0 : 0.32, ease: EASE_OUT }}
              className="overflow-hidden"
            >
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleAdd();
                }}
                className="space-y-2.5 pt-3.5"
              >
                {error && (
                  <p role="alert" className="rounded-2xl bg-red-50 px-4 py-2 text-xs font-medium text-red-700">
                    {error}
                  </p>
                )}
                <label htmlFor="expense-desc" className="sr-only">
                  {t("mabar.fieldExpenseDesc")}
                </label>
                <input
                  id="expense-desc"
                  type="text"
                  placeholder={t("mabar.placeholderExpenseDesc")}
                  className="w-full"
                  value={desc}
                  onChange={(e) => setDesc(e.target.value)}
                />
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div>
                    <label htmlFor="expense-cat" className="sr-only">
                      {t("mabar.fieldExpenseCategory")}
                    </label>
                    <select
                      id="expense-cat"
                      className="w-full"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                    >
                      <option value="VENUE">{t("mabar.categoryVenue")}</option>
                      <option value="OTHER">{t("mabar.categoryOther")}</option>
                      <option value="EQUIPMENT">{t("mabar.categoryEquipment")}</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="expense-amount" className="sr-only">
                      {t("mabar.fieldExpenseAmount")}
                    </label>
                    <MoneyInput id="expense-amount" value={amount} onChange={(n) => setAmount(n)} />
                  </div>
                </div>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={addState.isLoading || !desc.trim() || amount <= 0}
                    className="opd-btn opd-btn-primary"
                  >
                    {addState.isLoading ? "Menyimpan…" : t("mabar.btnAddExpense")}
                  </button>
                </div>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </section>
    </Reveal>
  );
}

function RegistrationPanel({ sessionId, summary: s, onSaved }: { sessionId: string; summary: MabarSummary; onSaved: () => void }) {
  const [error, setError] = useState("");
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedWA, setCopiedWA] = useState(false);
  const [update, updateState] = useUpdateMabarMutation();

  const UTC_OFFSET_MS = 7 * 60 * 60 * 1000; // WIB (UTC+7)

  const formatToLocalDateTime = (isoString: string | null): string => {
    if (!isoString) return "";
    try {
      const date = new Date(isoString);
      const localDate = new Date(date.getTime() + UTC_OFFSET_MS);
      const pad = (n: number) => String(n).padStart(2, "0");
      return `${localDate.getUTCFullYear()}-${pad(localDate.getUTCMonth() + 1)}-${pad(localDate.getUTCDate())}T${pad(localDate.getUTCHours())}:${pad(localDate.getUTCMinutes())}`;
    } catch {
      return "";
    }
  };

  const formatToISO = (localDateTime: string): string | null => {
    if (!localDateTime) return null;
    try {
      const [date, time] = localDateTime.split("T");
      const [year, month, day] = date.split("-").map(Number);
      const [hours, minutes] = time.split(":").map(Number);
      const utcDate = new Date(Date.UTC(year, month - 1, day, hours, minutes));
      const isoDate = new Date(utcDate.getTime() - UTC_OFFSET_MS);
      return isoDate.toISOString();
    } catch {
      return null;
    }
  };

  const [opensAt, setOpensAt] = useState(formatToLocalDateTime(s.session.registration_opens_at));
  const [memberClosesAt, setMemberClosesAt] = useState(formatToLocalDateTime(s.session.member_registration_closes_at));
  const [closesAt, setClosesAt] = useState(formatToLocalDateTime(s.session.registration_closes_at));

  const [maxMembers, setMaxMembers] = useState(s.session.max_members || 20);
  const [maxNonMembers, setMaxNonMembers] = useState(s.session.max_non_members || 18);
  const [maxWaitingList, setMaxWaitingList] = useState(s.session.max_waiting_list || 3);

  useEffect(() => {
    setOpensAt(formatToLocalDateTime(s.session.registration_opens_at));
    setMemberClosesAt(formatToLocalDateTime(s.session.member_registration_closes_at));
    setClosesAt(formatToLocalDateTime(s.session.registration_closes_at));
    setMaxMembers(s.session.max_members || 20);
    setMaxNonMembers(s.session.max_non_members || 18);
    setMaxWaitingList(s.session.max_waiting_list || 3);
  }, [
    s.session.registration_opens_at,
    s.session.member_registration_closes_at,
    s.session.registration_closes_at,
    s.session.max_members,
    s.session.max_non_members,
    s.session.max_waiting_list,
  ]);

  const dirty =
    formatToLocalDateTime(s.session.registration_opens_at) !== opensAt ||
    formatToLocalDateTime(s.session.member_registration_closes_at) !== memberClosesAt ||
    formatToLocalDateTime(s.session.registration_closes_at) !== closesAt ||
    (s.session.max_members || 20) !== maxMembers ||
    (s.session.max_non_members || 18) !== maxNonMembers ||
    (s.session.max_waiting_list || 3) !== maxWaitingList;

  async function submit() {
    try {
      await update({
        id: sessionId,
        body: {
          type: s.session.type,
          date: s.session.date,
          period_id: s.session.period_id,
          venue_id: s.session.venue_id,
          start_time: s.session.start_time,
          end_time: s.session.end_time,
          description: s.session.description,
          venue_description: s.session.venue_description,
          pricing_mode: s.session.pricing_mode,
          status: s.session.status,
          court_cost: s.session.court_cost,
          shuttlecock_price: s.session.shuttlecock_price,
          shuttle_pack_price: s.session.shuttle_pack_price,
          shuttle_units_per_pack: s.session.shuttle_units_per_pack,
          registration_opens_at: formatToISO(opensAt),
          member_registration_closes_at: formatToISO(memberClosesAt),
          registration_closes_at: formatToISO(closesAt),
          max_members: Number(maxMembers),
          max_non_members: Number(maxNonMembers),
          max_waiting_list: Number(maxWaitingList),
        },
      }).unwrap();
      setError("");
      onSaved();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not save registration settings.");
    }
  }

  const openPlayUrl = `${window.location.origin}/open-play/${sessionId}`;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(openPlayUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleCopyWA = () => {
    const waText = [
      `🏸 *PENDAFTARAN OPEN PLAY PB KECEBONG* 🏸`,
      `📅 Tanggal: ${s.session.date}`,
      `⏰ Waktu: ${s.session.start_time || "13:00"} - ${s.session.end_time || "16:00"} WIB`,
      s.session.venue_description ? `📍 Lokasi: ${s.session.venue_description}` : "",
      `👥 Kuota: Member (${maxMembers}), Non-Member (${maxNonMembers}), Waiting List (${maxWaitingList})`,
      opensAt ? `🟢 Buka Pendaftaran: ${opensAt.replace("T", " ")} WIB` : "",
      memberClosesAt ? `⏳ Batas Khusus Member: ${memberClosesAt.replace("T", " ")} WIB (Setelah itu slot sisa dibuka untuk umum)` : "",
      closesAt ? `🔴 Tutup Pendaftaran: ${closesAt.replace("T", " ")} WIB` : "",
      ``,
      `👉 *Daftar Sekarang melalui link berikut:*`,
      openPlayUrl,
    ].filter(Boolean).join("\n");

    navigator.clipboard.writeText(waText);
    setCopiedWA(true);
    setTimeout(() => setCopiedWA(false), 2000);
  };

  return (
    <section aria-label="Registration" className="opd-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-[18px] font-semibold leading-6 tracking-[-0.01em] text-[var(--opd-primary)]">Pengaturan Pendaftaran Open Play</h2>
          <p className="mt-1 text-[13px] leading-[18px] text-[var(--opd-ink-soft)]">
            Atur jendela waktu (WIB) & kuota slot. Link pendaftaran dapat dibagikan langsung ke grup WhatsApp.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleCopyLink}
            className="opd-btn opd-btn-soft opd-tap px-3"
          >
            {copiedLink ? "✓ Link Tersalin!" : "Salin Link Web"}
          </button>
          <button
            type="button"
            onClick={handleCopyWA}
            className="opd-btn opd-btn-lime opd-tap px-3"
          >
            {copiedWA ? "✓ Teks WA Tersalin!" : "Salin Format WA"}
          </button>
        </div>
      </div>
      {error && <p role="alert" className="mt-3 rounded-2xl bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>}
      <div className="mt-4 space-y-4">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--opd-ink-soft)] mb-2">Jadwal Pendaftaran (WIB)</h3>
          <div className="grid gap-2 sm:grid-cols-3">
            <Field label="1. Buka Pendaftaran">
              <input
                type="datetime-local"
                className="w-full text-xs"
                value={opensAt}
                onChange={(e) => setOpensAt(e.target.value)}
              />
            </Field>
            <Field label="2. Batas Khusus Member (Cutoff)">
              <input
                type="datetime-local"
                className="w-full text-xs"
                value={memberClosesAt}
                onChange={(e) => setMemberClosesAt(e.target.value)}
              />
            </Field>
            <Field label="3. Tutup Semua Pendaftaran">
              <input
                type="datetime-local"
                className="w-full text-xs"
                value={closesAt}
                onChange={(e) => setClosesAt(e.target.value)}
              />
            </Field>
          </div>
          <p className="text-[11px] text-[var(--opd-ink-soft)] mt-1.5">
            💡 Sebelum cutoff member, member dan non-member sama-sama dapat mendaftar sesuai kuota masing-masing. Setelah cutoff member lewat, pendaftaran member ditutup dan sisa slot member yang belum diisi otomatis ditambahkan ke kuota non-member hingga pendaftaran ditutup.
          </p>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--opd-ink-soft)] mb-2">Batas Kuota Pemain</h3>
          <div className="grid gap-2 sm:grid-cols-3">
            <Field label="Max Member (Prioritas)">
              <input
                type="number"
                min="0"
                className="w-full text-xs"
                value={maxMembers}
                onChange={(e) => setMaxMembers(Number(e.target.value))}
              />
            </Field>
            <Field label="Max Non-Member">
              <input
                type="number"
                min="0"
                className="w-full text-xs"
                value={maxNonMembers}
                onChange={(e) => setMaxNonMembers(Number(e.target.value))}
              />
            </Field>
            <Field label="Max Waiting List">
              <input
                type="number"
                min="0"
                className="w-full text-xs"
                value={maxWaitingList}
                onChange={(e) => setMaxWaitingList(Number(e.target.value))}
              />
            </Field>
          </div>
        </div>

        <div>
          <button type="button" disabled={!dirty || updateState.isLoading} onClick={submit} className="opd-btn opd-btn-primary">
            {updateState.isLoading ? "Menyimpan…" : "Simpan Pengaturan Pendaftaran"}
          </button>
        </div>
      </div>
    </section>
  );
}

function CancellationsPanel({ sessionId }: { sessionId: string }) {
  const { data: cancellations = [], isLoading, refetch } = useMabarCancellationsQuery(sessionId);
  const [approve, approveState] = useApproveMabarCancellationMutation();
  const [reject, rejectState] = useRejectMabarCancellationMutation();
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  const handleApprove = async (id: string, playerName: string) => {
    if (!window.confirm(`Setujui pengajuan pembatalan untuk ${playerName}?`)) return;
    try {
      const res = await approve({ sessionId, cancellationId: id }).unwrap();
      setNotice(res.message);
      setError("");
      refetch();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Gagal menyetujui pembatalan.");
    }
  };

  const handleReject = async (id: string) => {
    try {
      const res = await reject({ sessionId, cancellationId: id, admin_notes: rejectReason }).unwrap();
      setNotice(res.message);
      setError("");
      setRejectingId(null);
      setRejectReason("");
      refetch();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Gagal menolak pembatalan.");
    }
  };

  if (cancellations.length === 0 && !isLoading) {
    return null;
  }

  return (
    <section aria-label="Pengajuan Pembatalan" className="opd-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-[18px] font-semibold leading-6 tracking-[-0.01em] text-[var(--opd-primary)]">Pengajuan Pembatalan Open Play</h2>
          <p className="mt-1 max-w-2xl text-[13px] leading-[18px] text-[var(--opd-ink-soft)]">
            Review alasan pembatalan pemain. Jika disetujui, pemain waiting list teratas akan otomatis mengisi slot kosong.
          </p>
        </div>
        <span className="text-xs bg-amber-100 text-amber-800 font-medium px-2 py-0.5 rounded-full">
          {cancellations.filter((c) => c.status === "PENDING").length} Menunggu Review
        </span>
      </div>
      {notice && <p role="status" className="mt-3 rounded-2xl bg-emerald-50 px-4 py-2 text-sm text-emerald-900">{notice}</p>}
      {error && <p role="alert" className="mt-3 rounded-2xl bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>}

      <div className="mt-4 space-y-2.5 md:hidden">
        {cancellations.map((c) => (
          <div key={c.id} className="rounded-2xl bg-[var(--opd-low)] p-3.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[var(--opd-ink)]">{c.player_name}</p>
                <p className="mt-0.5 text-[11px] leading-[14px] text-[var(--opd-ink-soft)]">
                  {c.is_member ? "Member" : "Non-Member"} · {new Date(c.created_at).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })} WIB
                </p>
              </div>
              <span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold leading-[14px] ${
                c.status === "PENDING" ? "bg-amber-100 text-amber-800" :
                c.status === "APPROVED" ? "bg-emerald-100 text-emerald-800" :
                "bg-rose-100 text-rose-800"
              }`}>
                {c.status}
              </span>
            </div>
            <p className="mt-2 text-[13px] leading-[18px] text-[var(--opd-ink)]">{c.reason}</p>
            {c.status === "PENDING" ? (
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => handleApprove(c.id, c.player_name)}
                  disabled={approveState.isLoading}
                  className="opd-btn opd-btn-primary min-h-[44px] flex-1"
                >
                  Setujui
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRejectingId(c.id);
                    setRejectReason("");
                  }}
                  disabled={rejectState.isLoading}
                  className="opd-btn min-h-[44px] flex-1 bg-rose-600 text-white disabled:opacity-50"
                >
                  Tolak
                </button>
              </div>
            ) : (
              <p className="mt-2 text-[11px] text-[var(--opd-ink-soft)]">
                {c.reviewed_at ? `Direview ${new Date(c.reviewed_at).toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta" })}` : "-"}
              </p>
            )}
          </div>
        ))}
      </div>

      <div className="mt-4 hidden overflow-x-auto md:block">
        <table className="data">
          <thead>
            <tr>
              <th>Pemain</th>
              <th>Tipe</th>
              <th>Alasan</th>
              <th>Waktu Pengajuan</th>
              <th>Status</th>
              <th className="text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {cancellations.map((c) => (
              <tr key={c.id}>
                <td className="font-medium text-[var(--opd-ink)]">{c.player_name}</td>
                <td>
                  <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${c.is_member ? "bg-blue-100 text-blue-700" : "bg-gray-100 text-gray-700"}`}>
                    {c.is_member ? "Member" : "Non-Member"}
                  </span>
                </td>
                <td className="max-w-[240px] truncate" title={c.reason}>
                  {c.reason}
                </td>
                <td className="whitespace-nowrap text-[var(--opd-ink-soft)]">
                  {new Date(c.created_at).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })} WIB
                </td>
                <td>
                  <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    c.status === "PENDING" ? "bg-amber-100 text-amber-800" :
                    c.status === "APPROVED" ? "bg-emerald-100 text-emerald-800" :
                    "bg-rose-100 text-rose-800"
                  }`}>
                    {c.status}
                  </span>
                </td>
                <td className="whitespace-nowrap text-right">
                  {c.status === "PENDING" ? (
                    <span className="inline-flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleApprove(c.id, c.player_name)}
                        disabled={approveState.isLoading}
                        className="opd-btn opd-btn-primary opd-tap px-3"
                      >
                        Setujui
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRejectingId(c.id);
                          setRejectReason("");
                        }}
                        disabled={rejectState.isLoading}
                        className="opd-btn opd-tap bg-rose-600 px-3 text-white disabled:opacity-50"
                      >
                        Tolak
                      </button>
                    </span>
                  ) : (
                    <span className="text-[11px] text-[var(--opd-ink-soft)]">
                      {c.reviewed_at ? `Direview ${new Date(c.reviewed_at).toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta" })}` : "-"}
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {rejectingId && (
        <div className="mt-4 rounded-2xl bg-red-50 p-3.5">
          <p className="mb-2 text-xs font-semibold text-red-900">Alasan Penolakan Pembatalan:</p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              placeholder="Masukkan catatan penolakan..."
              className="min-w-0 flex-1 text-sm"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => handleReject(rejectingId)}
                disabled={rejectState.isLoading}
                className="opd-btn min-h-[44px] flex-1 bg-rose-600 text-white disabled:opacity-50 sm:flex-none"
              >
                Kirim Penolakan
              </button>
              <button
                type="button"
                onClick={() => setRejectingId(null)}
                className="opd-btn opd-btn-soft min-h-[44px] flex-1 sm:flex-none"
              >
                Batal
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

type AttendanceFilter = "present" | "noshow" | "paid";
const ATTENDANCE_FILTERS: Array<{ id: AttendanceFilter; label: string }> = [
  { id: "present", label: "Present" },
  { id: "noshow", label: "No-show" },
  { id: "paid", label: "Paid" },
];

function attendanceStatusClass(status: string) {
  if (status === "PRESENT" || status === "CONFIRMED") return "bg-[var(--opd-lime)] text-[var(--opd-on-lime)]";
  if (status === "CANCELLED" || status === "NO_SHOW") return "bg-rose-50 text-rose-700";
  return "bg-[var(--opd-container)] text-[var(--opd-ink-soft)]";
}

function AttendancePanel({
  sessionId,
  session,
  sessionType,
  periodId,
}: {
  sessionId: string;
  session: MabarSession;
  sessionType: string;
  periodId: string | null;
}) {
  const { t } = useI18n();
  const reduce = useReducedMotion();
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pdfModalOpen, setPdfModalOpen] = useState(false);
  const [filter, setFilter] = useState<AttendanceFilter>("present");
  const attendance = useAttendanceQuery(sessionId);
  const bills = useBillingQuery(sessionId);
  const players = usePlayersAllQuery();
  const periodMembers = usePeriodMembersQuery(periodId ?? skipToken);
  const [setAttendance, saveState] = useSetAttendanceMutation();
  const [removeRow, removeState] = useRemoveAttendanceMutation();
  const [createPlayer, createState] = useCreatePlayerMutation();
  const [pick, setPick] = useState("");
  const [newName, setNewName] = useState("");
  const [pendingRemove, setPendingRemove] = useState<{ playerId: string; playerName: string } | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkStatus, setBulkStatus] = useState("PRESENT");

  const rows = useMemo(
    () =>
      [...(attendance.data ?? [])].sort(
        (a, b) => Number(b.is_member) - Number(a.is_member) || a.player_name.localeCompare(b.player_name),
      ),
    [attendance.data],
  );
  const byId = useMemo(() => new Map(rows.map((r) => [r.player_id, r])), [rows]);
  // True period members. In PERIOD sessions is_member must follow this:
  // a guest is never a member just because the session belongs to a period.
  const memberIds = useMemo(
    () => new Set((periodMembers.data ?? []).map((m) => m.player_id)),
    [periodMembers.data],
  );
  const paidIds = useMemo(
    () => new Set((bills.data ?? []).filter((b) => b.payment_status === "PAID").map((b) => b.player_id)),
    [bills.data],
  );
  const visibleRows = useMemo(() => {
    if (filter === "noshow") return rows.filter((r) => ["ABSENT", "NO_SHOW", "CANCELLED"].includes(r.status));
    if (filter === "paid") return rows.filter((r) => paidIds.has(r.player_id));
    return rows.filter((r) => !["ABSENT", "NO_SHOW", "CANCELLED"].includes(r.status));
  }, [filter, paidIds, rows]);

  const membersLoading = sessionType === "PERIOD" && !!periodId && periodMembers.isFetching && !periodMembers.data;
  const defaultIsMember = (playerId: string) => sessionType === "PERIOD" && memberIds.has(playerId);
  const selectedCount = rows.filter((r) => selected.has(r.player_id)).length;
  const filteredSelected = visibleRows.filter((r) => selected.has(r.player_id)).length;
  const allVisibleChecked = visibleRows.length > 0 && filteredSelected === visibleRows.length;
  const someVisibleChecked = filteredSelected > 0 && filteredSelected < visibleRows.length;

  function toggle(playerId: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(playerId)) next.delete(playerId);
      else next.add(playerId);
      return next;
    });
  }

  function toggleVisible() {
    if (allVisibleChecked) {
      setSelected((prev) => {
        const next = new Set(prev);
        for (const r of visibleRows) next.delete(r.player_id);
        return next;
      });
    } else {
      setSelected((prev) => {
        const next = new Set(prev);
        for (const r of visibleRows) next.add(r.player_id);
        return next;
      });
    }
  }

  async function setStatus(playerId: string, status: string) {
    const cur = byId.get(playerId);
    try {
      await setAttendance({
        sessionId,
        players: [{ player_id: playerId, status, is_member: cur?.is_member ?? defaultIsMember(playerId) }],
      }).unwrap();
      setError("");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not save attendance.");
    }
  }

  async function flipMember(playerId: string) {
    const cur = byId.get(playerId);
    if (!cur) return;
    try {
      await setAttendance({
        sessionId,
        players: [{ player_id: playerId, status: cur.status, is_member: !cur.is_member }],
      }).unwrap();
      setError("");
      setNotice("");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not save attendance.");
    }
  }

  async function applyBulk(status: string) {
    const ids = rows.filter((r) => selected.has(r.player_id)).map((r) => r.player_id);
    if (ids.length === 0) return;
    try {
      await setAttendance({
        sessionId,
        players: ids.map((player_id) => ({
          player_id,
          status,
          is_member: byId.get(player_id)?.is_member ?? defaultIsMember(player_id),
        })),
      }).unwrap();
      setError("");
      setSelected(new Set());
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not save attendance.");
    }
  }

  const candidates = (players.data ?? []).filter((p) => !byId.has(p.id) && p.status !== "ARCHIVED");
  const busy = saveState.isLoading || createState.isLoading || removeState.isLoading;

  async function addPicked() {
    if (saveState.isLoading || membersLoading) return;
    if (!pick) {
      const trigger = document.getElementById("add-present");
      if (trigger?.getAttribute("aria-expanded") === "true") {
        document.querySelector<HTMLInputElement>(".opd-attendance-picker input[role='combobox']")?.focus();
      } else {
        trigger?.click();
      }
      return;
    }
    try {
      await setAttendance({
        sessionId,
        players: [{ player_id: pick, status: "LISTED", is_member: defaultIsMember(pick) }],
      }).unwrap();
      setPick("");
      setError("");
      setNotice("");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not save.");
    }
  }

  async function removePlayer() {
    if (!pendingRemove || removeState.isLoading) return;
    const { playerId, playerName } = pendingRemove;
    try {
      const res = await removeRow({ sessionId, playerId }).unwrap();
      setError("");
      setPendingRemove(null);
      setNotice(
        res.player_deleted
          ? `Removed "${playerName}" from this session and permanently deleted the player (no other history).`
          : `Removed "${playerName}" from this session.`,
      );
      setSelected((prev) => {
        const next = new Set(prev);
        next.delete(playerId);
        return next;
      });
    } catch (e) {
      setNotice("");
      setError(e instanceof ApiError ? e.message : "Could not remove player.");
    }
  }

  async function addNewPlayer() {
    const name = newName.trim();
    if (!name || busy) return;
    const alreadyListed = rows.find((r) => r.player_name.toLowerCase() === name.toLowerCase());
    if (alreadyListed) {
      setError(`"${alreadyListed.player_name}" is already on the attendance list.`);
      return;
    }
    try {
      const existing = (players.data ?? []).find(
        (p) => p.name.toLowerCase() === name.toLowerCase() && p.status !== "ARCHIVED" && !byId.has(p.id),
      );
      if (existing) {
        await setAttendance({
          sessionId,
          players: [{ player_id: existing.id, status: "PRESENT", is_member: defaultIsMember(existing.id) }],
        }).unwrap();
      } else {
        const created = await createPlayer({ name, phone: null, notes: null }).unwrap();
        await setAttendance({
          sessionId,
          players: [{ player_id: created.id, status: "PRESENT", is_member: defaultIsMember(created.id) }],
        }).unwrap();
      }
      setNewName("");
      setError("");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not add new player.");
    }
  }

  function renderFilters(className: string) {
    return (
      <div className={`flex items-center gap-1.5 ${className}`} role="group" aria-label="Attendance filter">
        {ATTENDANCE_FILTERS.map((item) => {
          const active = filter === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={active}
              onClick={() => setFilter(item.id)}
              className={`opd-tap shrink-0 whitespace-nowrap rounded-full px-4 text-[13px] font-semibold leading-4 transition-all ${
                active
                  ? "bg-[var(--opd-primary-container)] text-white shadow-sm"
                  : "bg-[var(--opd-container)] text-[var(--opd-ink-soft)] hover:bg-[var(--opd-high)] hover:text-[var(--opd-ink)]"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    );
  }

  const emptyLabel =
    rows.length === 0
      ? "No players yet"
      : filter === "paid"
        ? "No paid players yet"
        : filter === "noshow"
          ? "No absences recorded"
          : "No players in this view";

  return (
    <section aria-label="Attendance" className="opd-card min-w-0 p-5 sm:p-6">
      <div className="mb-5 flex items-center justify-between gap-3">
        <h2 className="font-display text-[22px] font-bold leading-[28px] tracking-[-0.015em] text-[var(--opd-primary)] sm:text-[24px] sm:leading-[30px]">
          Attendance
        </h2>
        {renderFilters("hidden sm:flex")}
      </div>

      <div className="opd-attendance-picker mb-5">
        <PlayerPicker
          variant="editorial"
          id="add-present"
          value={pick}
          onChange={setPick}
          pool={candidates.map((p) => ({ player_id: p.id, name: p.name, grade: p.grade ?? null }))}
          placeholder="Add player to attendance"
          action={
            <button
              type="button"
              disabled={saveState.isLoading || membersLoading}
              onClick={addPicked}
              className="opd-btn opd-btn-primary shrink-0 px-5"
              aria-label="Add selected player to attendance"
            >
              {saveState.isLoading ? "Adding…" : "Add"}
            </button>
          }
        />
      </div>

      {renderFilters("no-scrollbar mb-4 flex overflow-x-auto pb-0.5 sm:hidden")}

      {error && (
        <p role="alert" className="mb-3 rounded-2xl bg-red-50 px-4 py-2 text-sm text-red-800">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="mb-3 rounded-2xl bg-emerald-50 px-4 py-2 text-sm text-emerald-900">
          {notice}
        </p>
      )}

      <div className="mb-5 flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          disabled={attendance.isFetching && !attendance.data}
          onClick={() => setPdfModalOpen(true)}
          className="opd-btn opd-btn-soft opd-tap px-3 text-[11px] uppercase tracking-[0.04em]"
        >
          {t("mabar.btnPreviewPdf")}
        </button>
        {sessionType === "PERIOD" && !!periodId && (
          <button
            type="button"
            disabled={saveState.isLoading}
            onClick={() =>
              setAttendance({ sessionId, seed_members: true })
                .unwrap()
                .then(() => setError(""))
                .catch((e: unknown) => setError(e instanceof ApiError ? e.message : "Could not save."))
            }
            className="opd-btn opd-btn-soft opd-tap px-3 text-[11px] uppercase tracking-[0.04em]"
          >
            Fill period members
          </button>
        )}
        <button
          type="button"
          disabled={saveState.isLoading}
          onClick={() =>
            setAttendance({ sessionId, present_all: true })
              .unwrap()
              .catch((e: unknown) => setError(e instanceof ApiError ? e.message : "Could not save."))
          }
          className="opd-btn opd-btn-lime opd-tap px-3 text-[11px] uppercase tracking-[0.04em]"
        >
          Mark all listed as present
        </button>
      </div>

      <AnimatePresence initial={false}>
        {selectedCount > 0 && (
          <motion.div
            initial={reduce ? false : { height: 0, opacity: 0 }}
            animate={reduce ? undefined : { height: "auto", opacity: 1 }}
            exit={reduce ? undefined : { height: 0, opacity: 0 }}
            transition={reduce ? undefined : { duration: 0.22, ease: EASE_OUT }}
            className="overflow-hidden"
          >
            <div className="mb-3 flex flex-wrap items-center gap-2 rounded-2xl bg-[var(--opd-low)] px-3 py-2.5">
              <span className="text-[13px] font-semibold text-[var(--opd-ink)]">{selectedCount} selected</span>
              <label htmlFor="bulk-status" className="sr-only">Bulk status</label>
              <select
                id="bulk-status"
                value={bulkStatus}
                disabled={saveState.isLoading}
                onChange={(e) => setBulkStatus(e.target.value)}
                className="h-9 py-1 text-xs"
              >
                {STATUSES.map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
              <button type="button" disabled={saveState.isLoading} onClick={() => applyBulk(bulkStatus)} className="opd-btn opd-btn-primary opd-tap px-3">
                {saveState.isLoading ? "Saving…" : `Apply → ${bulkStatus}`}
              </button>
              <button
                type="button"
                className="opd-btn opd-btn-soft opd-tap px-3"
                onClick={() => setSelected(new Set())}
              >
                Cancel
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {attendance.isFetching && !attendance.data ? (
        <Loading />
      ) : rows.length === 0 || visibleRows.length === 0 ? (
        <div className="rounded-2xl bg-[var(--opd-low)]/70 px-4 py-10 text-center">
          <div className="mx-auto mb-2.5 flex h-10 w-10 items-center justify-center rounded-full bg-[var(--opd-container)] text-[var(--opd-ink-soft)]">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
          </div>
          <p className="text-[15px] font-semibold leading-5 text-[var(--opd-ink-soft)]">{emptyLabel}</p>
        </div>
      ) : (
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={filter}
            initial={reduce ? false : { opacity: 0, x: 10 }}
            animate={reduce ? undefined : { opacity: 1, x: 0 }}
            exit={reduce ? undefined : { opacity: 0, x: -10 }}
            transition={reduce ? undefined : { duration: 0.22, ease: EASE_OUT }}
          >
            <div className="hidden overflow-x-auto rounded-2xl bg-[var(--opd-low)] md:block">
              <table className="data w-full">
                <thead>
                  <tr>
                    <th className="w-8">
                      <input
                        type="checkbox"
                        aria-label="Select all players in this view"
                        checked={allVisibleChecked}
                        ref={(el) => { if (el) el.indeterminate = someVisibleChecked; }}
                        disabled={saveState.isLoading}
                        onChange={toggleVisible}
                      />
                    </th>
                    <th className="w-10">NO</th>
                    <th>PLAYER</th>
                    <th>TYPE</th>
                    <th>STATUS</th>
                    <th><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {visibleRows.map((r, i) => (
                    <tr key={r.id} className="bg-[var(--opd-card)]">
                      <td>
                        <input
                          type="checkbox"
                          aria-label={`Select ${r.player_name}`}
                          checked={selected.has(r.player_id)}
                          disabled={saveState.isLoading}
                          onChange={() => toggle(r.player_id)}
                        />
                      </td>
                      <td className="tabular-nums text-[var(--opd-ink-soft)]">{i + 1}</td>
                      <td className="font-medium text-[var(--opd-ink)]">{r.player_name}</td>
                      <td>
                        <button
                          type="button"
                          title={r.is_member ? "Member rate: click to switch to non-member rate" : "Non-member rate: click to switch to member rate"}
                          disabled={saveState.isLoading}
                          onClick={() => flipMember(r.player_id)}
                          className={`whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-semibold leading-[14px] disabled:opacity-50 ${
                            r.is_member
                              ? "bg-[var(--opd-lime)] text-[var(--opd-on-lime)]"
                              : "bg-amber-100 text-amber-900"
                          }`}
                        >
                          {r.is_member ? "Member" : "Non-member"}
                        </button>
                      </td>
                      <td>
                        <select
                          aria-label={`Status for ${r.player_name}`}
                          value={r.status}
                          disabled={saveState.isLoading}
                          onChange={(e) => setStatus(r.player_id, e.target.value)}
                          className={`opd-status cursor-pointer rounded-full border-transparent px-2.5 py-1 text-[11px] font-semibold ${attendanceStatusClass(r.status)}`}
                        >
                          {STATUSES.map((st) => (
                            <option key={st} value={st}>{statusLabel(st)}</option>
                          ))}
                        </select>
                      </td>
                      <td className="text-right">
                        <button
                          type="button"
                          aria-label={`Remove ${r.player_name} from session`}
                          title={`Remove ${r.player_name} from session`}
                          disabled={removeState.isLoading}
                          onClick={() => { setNotice(""); setError(""); setPendingRemove({ playerId: r.player_id, playerName: r.player_name }); }}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full text-red-700 transition-colors hover:bg-red-50 disabled:opacity-50"
                        >
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="h-4 w-4" aria-hidden="true">
                            <path d="M6 6l12 12M18 6 6 18" />
                          </svg>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="space-y-2 md:hidden">
              {visibleRows.map((r) => (
                <div key={r.id} className="rounded-2xl bg-[var(--opd-low)] p-3">
                  <div className="flex items-center gap-2">
                    <label className="-my-2 -ml-2 flex h-11 w-11 shrink-0 items-center justify-center">
                      <input
                        type="checkbox"
                        aria-label={`Select ${r.player_name}`}
                        checked={selected.has(r.player_id)}
                        disabled={saveState.isLoading}
                        onChange={() => toggle(r.player_id)}
                      />
                    </label>
                    <span className="min-w-0 flex-1 truncate text-sm font-semibold text-[var(--opd-ink)]">{r.player_name}</span>
                    <button
                      type="button"
                      aria-label={`Remove ${r.player_name} from session`}
                      disabled={removeState.isLoading}
                      onClick={() => { setNotice(""); setError(""); setPendingRemove({ playerId: r.player_id, playerName: r.player_name }); }}
                      className="-my-2 -mr-2 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-red-700 transition-colors hover:bg-red-50 disabled:opacity-50"
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="h-4 w-4" aria-hidden="true">
                        <path d="M6 6l12 12M18 6 6 18" />
                      </svg>
                    </button>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2 pl-1">
                    <button
                      type="button"
                      disabled={saveState.isLoading}
                      onClick={() => flipMember(r.player_id)}
                      className={`min-h-[44px] whitespace-nowrap rounded-full px-3 text-[11px] font-semibold leading-[14px] disabled:opacity-50 ${
                        r.is_member
                          ? "bg-[var(--opd-lime)] text-[var(--opd-on-lime)]"
                          : "bg-amber-100 text-amber-900"
                      }`}
                    >
                      {r.is_member ? "Member" : "Non-member"}
                    </button>
                    <select
                      aria-label={`Status for ${r.player_name}`}
                      value={r.status}
                      disabled={saveState.isLoading}
                      onChange={(e) => setStatus(r.player_id, e.target.value)}
                      className={`opd-status min-w-0 flex-1 cursor-pointer rounded-full border-transparent px-3 text-[11px] font-semibold ${attendanceStatusClass(r.status)}`}
                    >
                      {STATUSES.map((st) => (
                        <option key={st} value={st}>{statusLabel(st)}</option>
                      ))}
                    </select>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </AnimatePresence>
      )}

      <div className="mt-4 space-y-2.5 border-t border-black/5 pt-4">
        <div className="flex gap-2">
          <label htmlFor="add-new-player" className="sr-only">New player name</label>
          <input
            id="add-new-player"
            className="min-w-0 flex-1"
            placeholder="New player name…"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") addNewPlayer(); }}
          />
          <button type="button" disabled={!newName.trim() || busy || membersLoading} onClick={addNewPlayer} className="opd-btn opd-btn-soft shrink-0">
            {createState.isLoading ? "Saving…" : "Add new"}
          </button>
        </div>
        <p className="text-xs leading-[18px] text-[var(--opd-ink-soft)]">
          If the name is not in the list, type a new name and click Add new, and it will be registered and added to attendance as PRESENT. Open play needs at least {MIN_PRESENT} PRESENT players before bills and charges can be calculated.
        </p>
      </div>

      {pendingRemove && (
        <ConfirmModal
          title={`Remove ${pendingRemove.playerName} from this session?`}
          body={
            <>
              <p>
                <strong>{pendingRemove.playerName}</strong> will be removed from this session&apos;s attendance list.
              </p>
              <p className="mt-2">
                If the player has no other history, they are permanently deleted too and disappear from every list.
                Players with bills here cannot be removed. Set their status to CANCELLED instead.
              </p>
            </>
          }
          confirmLabel="Yes, remove"
          busy={removeState.isLoading}
          onConfirm={removePlayer}
          onCancel={() => setPendingRemove(null)}
        />
      )}
      <OpenPlayPdfModal
        open={pdfModalOpen}
        session={session}
        attendanceRows={attendance.data ?? []}
        onClose={() => setPdfModalOpen(false)}
      />
    </section>
  );
}

function SimpleRecapPanel({ sessionId, onRetry }: { sessionId: string; onRetry: () => void }) {
  const [error, setError] = useState("");
  const attendance = useAttendanceQuery(sessionId);
  const simple = useSimpleStatsQuery(sessionId);
  const [save, saveState] = useSaveSimpleStatsMutation();
  const [draft, setDraft] = useState<Record<string, { plays: number; cocks: number }>>({});
  const [initializedFor, setInitializedFor] = useState("");

  const present = useMemo(
    () => (attendance.data ?? []).filter((r) => r.status === "PRESENT"),
    [attendance.data],
  );

  useEffect(() => {
    if (!simple.data || initializedFor === sessionId + JSON.stringify(simple.data)) return;
    const next: Record<string, { plays: number; cocks: number }> = {};
    for (const row of simple.data) {
      next[row.player_id] = { plays: row.play_count, cocks: row.shuttlecock_used };
    }
    setDraft((prev) => ({ ...next, ...prev }));
    setInitializedFor(sessionId + JSON.stringify(simple.data));
  }, [simple.data, sessionId, initializedFor]);

  const get = (playerId: string) => draft[playerId] ?? { plays: 0, cocks: 0 };
  const set = (playerId: string, patch: Partial<{ plays: number; cocks: number }>) =>
    setDraft((d) => ({ ...d, [playerId]: { ...get(playerId), ...patch } }));

  const totalPlays = present.reduce((a, p) => a + get(p.player_id).plays, 0);
  const totalCocks = present.reduce((a, p) => a + get(p.player_id).cocks, 0);
  const dirty = useMemo(() => {
    const base = new Map((simple.data ?? []).map((r) => [r.player_id, r]));
    return present.some((p) => {
      const b = base.get(p.player_id);
      const g = get(p.player_id);
      return (b?.play_count ?? 0) !== g.plays || (b?.shuttlecock_used ?? 0) !== g.cocks;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft, simple.data, present]);

  async function submit() {
    try {
      await save({
        sessionId,
        rows: present.map((p) => ({
          player_id: p.player_id,
          play_count: Math.max(0, get(p.player_id).plays),
          shuttlecock_used: Math.max(0, get(p.player_id).cocks),
        })),
      }).unwrap();
      setError("");
      onRetry();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not save recap.");
    }
  }

  return (
    <section aria-label="Simple recap" className="opd-card h-fit p-5">
      <div>
        <h2 className="font-display text-[18px] font-semibold leading-6 tracking-[-0.01em] text-[var(--opd-primary)]">
          Simple recap · {present.length} present · {totalPlays / 4} plays · {totalCocks / 4} shuttles
        </h2>
        <p className="mt-1 text-[13px] leading-[18px] text-[var(--opd-ink-soft)]">
          Only this is required: present names + total plays + total shuttles. No need to enter 2 vs 2 per match. Stock &amp; billing follow these numbers.
        </p>
      </div>
      {error && <p role="alert" className="mt-3 rounded-2xl bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>}
      {attendance.isFetching && !attendance.data ? (
        <Loading />
      ) : present.length === 0 ? (
        <div className="mt-4 rounded-2xl bg-[var(--opd-low)]/70 px-4 py-6 text-center">
          <p className="text-sm text-[var(--opd-ink-soft)]">Nobody marked PRESENT yet. Mark attendance first.</p>
        </div>
      ) : (
        <>
        <div className="mt-4 space-y-2 md:hidden">
          {present.map((p) => {
            const v = get(p.player_id);
            const stepBtn = "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--opd-card)] text-[var(--opd-ink)] transition-colors active:scale-95";
            return (
              <div key={p.player_id} className="rounded-2xl bg-[var(--opd-low)] p-3">
                <p className="truncate text-sm font-semibold text-[var(--opd-ink)]">{p.player_name}</p>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <div>
                    <span className="text-[11px] font-semibold uppercase leading-[14px] tracking-[0.04em] text-[var(--opd-ink-soft)]">Plays</span>
                    <div className="mt-1 flex items-center gap-1">
                      <button type="button" aria-label={`Decrease plays for ${p.player_name}`} className={stepBtn} onClick={() => set(p.player_id, { plays: Math.max(0, v.plays - 1) })}>−</button>
                      <input aria-label={`Total plays for ${p.player_name}`} className="w-10 min-w-0 shrink px-0 text-center tabular-nums" inputMode="numeric" value={v.plays} onChange={(e) => set(p.player_id, { plays: Math.max(0, Number(e.target.value) || 0) })} />
                      <button type="button" aria-label={`Increase plays for ${p.player_name}`} className={stepBtn} onClick={() => set(p.player_id, { plays: v.plays + 1 })}>+</button>
                    </div>
                  </div>
                  <div>
                    <span className="text-[11px] font-semibold uppercase leading-[14px] tracking-[0.04em] text-[var(--opd-ink-soft)]">Shuttles</span>
                    <div className="mt-1 flex items-center gap-1">
                      <button type="button" aria-label={`Decrease shuttles for ${p.player_name}`} className={stepBtn} onClick={() => set(p.player_id, { cocks: Math.max(0, v.cocks - 1) })}>−</button>
                      <input aria-label={`Total shuttles for ${p.player_name}`} className="w-10 min-w-0 shrink px-0 text-center tabular-nums" inputMode="numeric" value={v.cocks} onChange={(e) => set(p.player_id, { cocks: Math.max(0, Number(e.target.value) || 0) })} />
                      <button type="button" aria-label={`Increase shuttles for ${p.player_name}`} className={stepBtn} onClick={() => set(p.player_id, { cocks: v.cocks + 1 })}>+</button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
          <div className="flex items-center justify-between gap-2 px-1 pt-1 text-xs font-semibold text-[var(--opd-ink-soft)]">
            <span>{present.length} players</span>
            <span className="tabular-nums">{totalPlays / 4} plays · {totalCocks / 4} shuttles</span>
          </div>
        </div>
        <div className="hidden w-full overflow-x-auto md:block">
          <table className="data">
            <thead>
              <tr><th>Player</th><th className="text-right">Plays</th><th className="text-right">Shuttles</th></tr>
            </thead>
            <tbody>
              {present.map((p) => {
                const v = get(p.player_id);
                return (
                  <tr key={p.player_id}>
                    <td className="font-medium">{p.player_name}</td>
                    <td className="text-right">
                      <span className="inline-flex items-center gap-1">
                        <button type="button" aria-label={`Decrease plays for ${p.player_name}`} className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--opd-low)] text-[var(--opd-ink)] transition-colors hover:bg-[var(--opd-container)]" onClick={() => set(p.player_id, { plays: Math.max(0, v.plays - 1) })}>−</button>
                        <input aria-label={`Total plays for ${p.player_name}`} className="w-14 text-center tabular-nums" inputMode="numeric" value={v.plays} onChange={(e) => set(p.player_id, { plays: Math.max(0, Number(e.target.value) || 0) })} />
                        <button type="button" aria-label={`Increase plays for ${p.player_name}`} className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--opd-low)] text-[var(--opd-ink)] transition-colors hover:bg-[var(--opd-container)]" onClick={() => set(p.player_id, { plays: v.plays + 1 })}>+</button>
                      </span>
                    </td>
                    <td className="text-right">
                      <span className="inline-flex items-center gap-1">
                        <button type="button" aria-label={`Decrease shuttles for ${p.player_name}`} className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--opd-low)] text-[var(--opd-ink)] transition-colors hover:bg-[var(--opd-container)]" onClick={() => set(p.player_id, { cocks: Math.max(0, v.cocks - 1) })}>−</button>
                        <input aria-label={`Total shuttles for ${p.player_name}`} className="w-14 text-center tabular-nums" inputMode="numeric" value={v.cocks} onChange={(e) => set(p.player_id, { cocks: Math.max(0, Number(e.target.value) || 0) })} />
                        <button type="button" aria-label={`Increase shuttles for ${p.player_name}`} className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--opd-low)] text-[var(--opd-ink)] transition-colors hover:bg-[var(--opd-container)]" onClick={() => set(p.player_id, { cocks: v.cocks + 1 })}>+</button>
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr>
                <td className="px-3 py-2 text-xs font-semibold text-[var(--opd-ink-soft)]">{present.length} players</td>
                <td className="px-3 py-2 text-right text-xs font-semibold tabular-nums" title={`Total: ${totalPlays} (÷4 = ${totalPlays / 4})`}>
                  {totalPlays / 4}
                </td>
                <td className="px-3 py-2 text-right text-xs font-semibold tabular-nums" title={`Total: ${totalCocks} (÷4 = ${totalCocks / 4})`}>
                  {totalCocks / 4}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
        </>
      )}
      <div className="mt-4 flex items-center gap-2 border-t border-black/5 pt-4">
        <button
          type="button"
          disabled={!dirty || saveState.isLoading || present.length === 0}
          onClick={submit}
          className="opd-btn opd-btn-primary"
        >
          {saveState.isLoading ? "Saving…" : "Save simple recap"}
        </button>
        {simple.isFetching && <span className="text-xs text-[var(--opd-ink-soft)]">Loading…</span>}
      </div>
    </section>
  );
}

function MatchesPanel({ sessionId }: { sessionId: string }) {
  const [error, setError] = useState("");
  const matches = useMatchesQuery(sessionId);
  const players = usePlayersAllQuery();
  const [create, createState] = useCreateMatchMutation();
  const [remove, removeState] = useDeleteMatchMutation();

  const [slots, setSlots] = useState(["", "", "", ""]);
  const [shuttles, setShuttles] = useState(1);

  const nameOf = useMemo(() => {
    const m = new Map((players.data ?? []).map((p) => [p.id, p.name]));
    return (id: string) => m.get(id) ?? id.slice(0, 8);
  }, [players.data]);

  const namedCount = slots.filter(Boolean).length;
  const usage = useMemo(() => {
    const plays = new Map<string, number>();
    const cock = new Map<string, number>();
    for (const m of matches.data ?? []) {
      for (const id of m.players) {
        plays.set(id, (plays.get(id) ?? 0) + 1);
        cock.set(id, (cock.get(id) ?? 0) + m.shuttlecock_used);
      }
    }
    return [...plays.entries()]
      .map(([id, playCount]) => ({ id, playCount, shuttles: cock.get(id) ?? 0 }))
      .sort((a, b) => b.playCount - a.playCount || b.shuttles - a.shuttles);
  }, [matches.data]);

  const totalPlays = usage.reduce((a, u) => a + u.playCount, 0);
  const totalShuttles = (matches.data ?? []).reduce((a, m) => a + m.shuttlecock_used, 0);

  async function submit() {
    try {
      await create({
        sessionId,
        shuttlecock_used: shuttles,
        players: slots.filter(Boolean).map((player_id) => ({ player_id })),
      }).unwrap();
      setError("");
      setSlots(["", "", "", ""]);
      setShuttles(1);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not save match.");
    }
  }

  return (
    <section aria-label="Matches" className="opd-card min-w-0 p-5">
      <h2 className="font-display text-[18px] font-semibold leading-6 tracking-[-0.01em] text-[var(--opd-primary)]">
        Detailed 2v2 (optional) · {matches.data?.length ?? 0} · {totalShuttles} shuttles used
      </h2>
      <p className="mt-1 text-[13px] leading-[18px] text-[var(--opd-ink-soft)]">
        Optional. For a quick daily session the Simple tab is enough. Use this only to record 2 vs 2 lineups per game.
      </p>
      {matches.isFetching && !matches.data ? (
        <Loading />
      ) : (matches.data ?? []).length === 0 ? (
        <div className="mt-4 rounded-2xl bg-[var(--opd-low)]/70 px-4 py-6 text-center">
          <p className="text-sm text-[var(--opd-ink-soft)]">No matches yet. Record the first one below.</p>
        </div>
      ) : (
        <div className="overflow-x-auto w-full">
          <table className="data">
            <thead>
              <tr><th>#</th><th>Players</th><th className="text-right">Shuttles</th><th></th></tr>
            </thead>
            <tbody>
              {(matches.data ?? []).map((m) => (
                <tr key={m.id}>
                  <td className="tabular-nums">{m.sequence}</td>
                  <td>{m.players.length ? m.players.map(nameOf).join(" · ") : "No names recorded"}</td>
                  <td className="text-right tabular-nums">{m.shuttlecock_used}</td>
                  <td className="text-right">
                    <button type="button" className="inline-flex min-h-[44px] items-center whitespace-nowrap rounded-full px-3 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50 sm:min-h-0 sm:px-2.5 sm:py-1" disabled={removeState.isLoading} onClick={() => remove({ matchId: m.id, sessionId })}>
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {usage.length > 0 && (
        <div className="overflow-x-auto w-full">
          <table className="data border-t border-line">
            <thead>
              <tr><th>Player</th><th className="text-right">Plays</th><th className="text-right">Shuttles</th></tr>
            </thead>
            <tbody>
              {usage.map((u) => (
                <tr key={u.id}>
                  <td className="whitespace-nowrap font-medium">{nameOf(u.id)}</td>
                  <td className="text-right tabular-nums">{u.playCount}</td>
                  <td className="text-right tabular-nums">{u.shuttles}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td className="px-3 py-2 text-xs font-semibold text-[var(--opd-ink-soft)]">{usage.length} named players</td>
                <td className="px-3 py-2 text-right text-xs font-semibold tabular-nums" title={`Total: ${totalPlays} (÷4 = ${totalPlays / 4})`}>
                  {totalPlays / 4}
                </td>
                <td className="px-3 py-2 text-right text-xs font-semibold tabular-nums">{totalShuttles}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
      <div className="mt-4 border-t border-black/5 pt-4">
        <h3 className="mb-2 font-display text-[15px] font-semibold leading-5 text-[var(--opd-primary)]">New match</h3>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {slots.map((v, i) => (
            <select key={i} aria-label={`Player ${i + 1} (optional)`} value={v} onChange={(e) => setSlots(slots.map((s, j) => (j === i ? e.target.value : s)))}>
              <option value="">Any player (optional)</option>
              {(players.data ?? []).filter((p) => p.status !== "ARCHIVED").map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          ))}
        </div>
        <p className="mt-1.5 text-xs text-[var(--opd-ink-soft)]">
          Names are optional. Leave every slot on Any player to log a bare 2 vs 2, and only pick names when you want per-player totals.
        </p>
        <div className="mt-2 flex items-center gap-2">
          <Field label="Shuttles used" error={shuttles < 0 ? "Shuttle count must not be negative." : undefined}>
            <span className="flex items-center gap-1">
              <button type="button" aria-label="Decrease" className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[var(--opd-low)] text-[var(--opd-ink)] sm:h-8 sm:w-8" onClick={() => setShuttles(Math.max(0, shuttles - 1))}>−</button>
              <input id="shuttlecock" className="w-14 text-center tabular-nums" inputMode="numeric" value={shuttles} onChange={(e) => setShuttles(Math.max(0, Number(e.target.value) || 0))} />
              <button type="button" aria-label="Increase" className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[var(--opd-low)] text-[var(--opd-ink)] sm:h-8 sm:w-8" onClick={() => setShuttles(shuttles + 1)}>+</button>
            </span>
          </Field>
          <div className="pt-5">
            <button type="button" disabled={createState.isLoading} onClick={submit} className="opd-btn opd-btn-primary">
              {createState.isLoading ? "Saving…" : "Save match"}
            </button>
          </div>
        </div>
        {namedCount > 0 && namedCount < 2 && (
          <p className="mt-1 text-xs text-[var(--opd-ink-soft)]">Only {namedCount} name picked. The match still saves, it just attributes play to that one name.</p>
        )}
        {error && <p role="alert" className="mt-1 text-sm text-red-700">{error}</p>}
      </div>
    </section>
  );
}

function BillStatusCell({ playerName, status, disabled, onChange }: { playerName: string; status: string; disabled: boolean; onChange: (v: string) => void }) {
  return (
    <select
      aria-label={`Payment status for ${playerName}`}
      value={status}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
      className={`opd-status cursor-pointer rounded-full border-transparent px-2.5 py-1 text-[11px] font-semibold leading-[14px] ${statusClass(status)}`}
    >
      {["UNPAID", "PAID"].map((st) => (
        <option key={st} value={st}>{statusLabel(st)}</option>
      ))}
    </select>
  );
}

function BillMethodCell({ playerName, status, method, disabled, onChange }: { playerName: string; status: string; method: string; disabled: boolean; onChange: (v: string) => void }) {
  if (status !== "PAID") return <span className="text-[var(--opd-ink-soft)]">-</span>;
  return (
    <select
      aria-label={`Payment method for ${playerName}`}
      value={method ?? "CASH"}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
      className="cursor-pointer rounded-full border-transparent bg-[var(--opd-low)] px-2.5 py-1 text-[11px] font-semibold leading-[14px] text-[var(--opd-ink)]"
    >
      {["CASH", "QRIS", "BCA"].map((m) => (
        <option key={m} value={m}>{m === "CASH" ? "Cash" : m}</option>
      ))}
    </select>
  );
}

function PeriodRateHint({ periodId }: { periodId: string }) {
  const q = usePeriodSummaryQuery(periodId);
  if (!q.data) return null;
  return (
    <span>
      {" "}· members {rupiah(q.data.period.member_contribution)} · non-members {rupiah(q.data.period.non_member_fee)} (change in Period settings)
    </span>
  );
}

function ShuttleSources({ sessionId, usageTotal, purpose }: { sessionId: string; usageTotal: number; purpose: string }) {
  const products = useProductsQuery();
  const tx = useInventoryTxQuery();
  const [save, saveState] = useSaveAllocationMutation();
  const [error, setError] = useState("");
  const [rows, setRows] = useState<Array<{ product_id: string; units: string }>>([]);
  const [ready, setReady] = useState(false);

  const active = (products.data ?? []).filter(
    (p) => p.active && (p.purpose === purpose || p.purpose === "GENERAL"),
  );
  const current = useMemo(() => {
    const m = new Map<string, number>();
    for (const t of tx.data ?? []) {
      if (t.session_id === sessionId && t.type === "USAGE") m.set(t.product_id, (m.get(t.product_id) ?? 0) + t.units);
    }
    return [...m.entries()].map(([product_id, units]) => ({ product_id, units }));
  }, [tx.data, sessionId]);

  useEffect(() => {
    if (ready || !products.data || tx.isFetching) return;
    if (current.length > 0) {
      setRows(current.map((r) => ({ product_id: r.product_id, units: String(r.units) })));
    } else if (usageTotal > 0 && active.length > 0) {
      const first =
        active.find((p) => p.purpose === purpose) ??
        active.find((p) => p.purpose === "GENERAL") ??
        active[0];
      setRows([{ product_id: first.id, units: String(usageTotal) }]);
    }
    setReady(true);
  }, [ready, products.data, tx.isFetching, current, usageTotal, active]);

  if (usageTotal <= 0) return null;

  const suitableIds = new Set(active.map((p) => p.id));
  const mismatched = current.filter((r) => r.units > 0 && !suitableIds.has(r.product_id));
  const mismatchNames = mismatched.map((r) => {
    const found = (products.data ?? []).find((p) => p.id === r.product_id);
    return `${found?.name ?? "Unknown product"}${found ? ` (${found.purpose === "GENERAL" ? "shared" : found.purpose.toLowerCase()})` : ""}`;
  });

  const parsed = rows.map((r) => ({ product_id: r.product_id, units: Math.max(0, Number(r.units) || 0) }));
  const allocated = parsed.reduce((a, r) => a + r.units, 0);
  const balanced = allocated === usageTotal && parsed.every((r) => r.product_id && r.units > 0);
  const nameOf = (id: string) => active.find((p) => p.id === id)?.name ?? "Unknown product";
  const stockOf = (id: string) => active.find((p) => p.id === id)?.stock ?? 0;

  async function submit() {
    try {
      const res = await save({ sessionId, items: parsed }).unwrap();
      setRows(res.map((r) => ({ product_id: r.product_id, units: String(r.units) })));
      setError("");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not save allocation.");
    }
  }

  return (
    <div className="mb-3 border-b border-black/5 pb-4">
      <h3 className="mb-2 font-display text-[15px] font-semibold leading-5 text-[var(--opd-primary)]">
        Shuttle sources · {allocated}/{usageTotal} pcs
        {allocated === usageTotal ? (
          <span className="ml-2 font-normal text-[var(--opd-primary)]">covered</span>
        ) : (
          <span className="ml-2 font-normal text-amber-700">not fully allocated</span>
        )}
      </h3>
      {mismatched.length > 0 && (
        <p className="mb-2 border border-amber-300 bg-amber-50 px-2 py-1.5 text-xs text-amber-900">
          {mismatchNames.join(", ")} {mismatched.length === 1 ? "is" : "are"} not for {purpose === "DAILY" ? "daily" : "period"} sessions
          and cannot be used here. Replace {mismatched.length === 1 ? "it" : "them"} below.
        </p>
      )}
      {active.length === 0 && (
        <p className="mb-2 border border-amber-300 bg-amber-50 px-2 py-1.5 text-xs text-amber-900">
          No {purpose === "DAILY" ? "daily" : "period"} shuttlecock in inventory yet. Add one in Inventory
          (New product → Used for: {purpose === "DAILY" ? "Daily open play" : "Period"}), then buy tubes.
        </p>
      )}
      <div className="space-y-2">
        {rows.map((r, i) => (
          <div key={i} className="flex items-center gap-2">
            <select
              aria-label={`Source product ${i + 1}`}
              className="min-w-0 flex-1"
              value={r.product_id}
              onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, product_id: e.target.value } : x)))}
            >
              <option value="">- Select product -</option>
              {active.map((p) => (
                <option key={p.id} value={p.id}>{p.name} ({p.stock} left)</option>
              ))}
            </select>
            <input
              aria-label={`Units from source ${i + 1}`}
              className="w-20 text-center tabular-nums"
              inputMode="numeric"
              value={r.units}
              onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, units: e.target.value.replace(/[^0-9]/g, "") } : x)))}
            />
            <span className="text-xs text-[var(--opd-ink-soft)]">pcs</span>
            <button
              type="button"
              aria-label={`Remove source ${i + 1} (${nameOf(r.product_id)})`}
              disabled={rows.length <= 1}
              onClick={() => setRows(rows.filter((_, j) => j !== i))}
              className="rounded px-1.5 py-0.5 text-sm font-bold text-red-700 hover:bg-red-50 disabled:opacity-30"
            >
              ×
            </button>
          </div>
        ))}
      </div>
      {rows.length > 0 && (
        <p className="mt-1 text-xs text-[var(--opd-ink-soft)]">
          Stock now: {rows.map((r) => `${nameOf(r.product_id)} ${stockOf(r.product_id)}`).join(" · ") || "-"}
        </p>
      )}
      <div className="mt-2 flex items-center gap-2">
        <button
          type="button"
          disabled={saveState.isLoading || active.length === 0}
          onClick={() => setRows([...rows, { product_id: active[0]?.id ?? "", units: "" }])}
          className="opd-btn opd-btn-ghost opd-tap px-3"
        >
          Add source
        </button>
        <button type="button" disabled={!balanced || saveState.isLoading} onClick={submit} className="opd-btn opd-btn-primary opd-tap px-3">
          {saveState.isLoading ? "Saving…" : "Save sources"}
        </button>
      </div>
      {error && <p role="alert" className="mt-1 text-sm text-red-700">{error}</p>}
      <p className="mt-1 text-xs text-[var(--opd-ink-soft)]">
        Split usage across inventory products (e.g. 12 + 1). Must add up to {usageTotal} pcs. Saving replaces this session's stock records.
      </p>
    </div>
  );
}

function BillingPanel({ sessionId, sessionType, periodId }: { sessionId: string; sessionType: string; periodId: string | null }) {
  const { t } = useI18n();
  const [error, setError] = useState("");
  const bills = useBillingQuery(sessionId);
  const expenses = useSessionExpensesQuery(sessionId);
  const attendance = useAttendanceQuery(sessionId);
  const simple = useSimpleStatsQuery(sessionId);
  const matchList = useMatchesQuery(sessionId);
  const products = useProductsQuery();
  const [generate, generateState] = useGenerateBillingMutation();
  const [setStatus, statusState] = useUpdateBillingStatusMutation();

  const billRows = bills.data ?? [];
  const expenseList = expenses.data ?? [];
  const totalExpenses = expenseList.reduce((acc, item) => acc + item.amount, 0);
  // Tagihan belum lunas bukan pemasukan, jadi tidak ikut dihitung ke total.
  const paidBills = billRows.filter((b) => b.payment_status === "PAID");
  const unpaidBills = billRows.filter((b) => b.payment_status !== "PAID");
  const totalBills = paidBills.reduce((a, b) => a + b.total, 0);
  const unpaidTotal = unpaidBills.reduce((a, b) => a + b.total, 0);
  const netTotal = totalBills - totalExpenses;

  const isDaily = sessionType === "DAILY_EVENT";
  const memberOf = useMemo(
    () => new Map((attendance.data ?? []).map((r) => [r.player_id, r.is_member] as const)),
    [attendance.data],
  );
  // Per-player shuttle usage from both recap modes (same summing as billing).
  const shuttleOf = useMemo(() => {
    const m = new Map<string, number>();
    for (const row of simple.data ?? []) m.set(row.player_id, (m.get(row.player_id) ?? 0) + row.shuttlecock_used);
    for (const mt of matchList.data ?? []) {
      for (const pid of mt.players) m.set(pid, (m.get(pid) ?? 0) + mt.shuttlecock_used);
    }
    return m;
  }, [simple.data, matchList.data]);

  const presentCount = (attendance.data ?? []).filter((r) => r.status === "PRESENT").length;
  const enoughPlayers = presentCount >= MIN_PRESENT;

  // Session-level shuttle usage vs inventory, mirroring the backend bucket
  // pick (matching purpose → GENERAL → first active). Warns before stock
  // would go negative; saving is blocked server-side until a purchase covers it.
  const sessionUsage = useMemo(
    () =>
      (matchList.data ?? []).reduce((a, m) => a + m.shuttlecock_used, 0) +
      Math.round((simple.data ?? []).reduce((a, r) => a + r.shuttlecock_used, 0) / 4),
    [matchList.data, simple.data],
  );
  const stockPick = useMemo(() => {
    const list = (products.data ?? []).filter(
      (p) => p.active && (p.purpose === (isDaily ? "DAILY" : "PERIOD") || p.purpose === "GENERAL"),
    );
    const want = isDaily ? "DAILY" : "PERIOD";
    return list.find((p) => p.purpose === want) ?? list.find((p) => p.purpose === "GENERAL") ?? list[0];
  }, [products.data, isDaily]);
  const shortfall = stockPick ? sessionUsage - stockPick.stock : 0;

  async function changeStatus(playerId: string, payment_status: string) {
    try {
      await setStatus({
        sessionId,
        playerId,
        payment_status,
        ...(payment_status === "UNPAID" ? { payment_method: "CASH" } : {}),
      }).unwrap();
      setError("");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not update payment status.");
    }
  }

  async function changeMethod(playerId: string, payment_method: string) {
    try {
      await setStatus({ sessionId, playerId, payment_method }).unwrap();
      setError("");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : e instanceof Error ? e.message : "Could not update payment method.");
    }
  }

  return (
    <section aria-label="Player bills" className="opd-card min-w-0 p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-[18px] font-semibold leading-6 tracking-[-0.01em] text-[var(--opd-primary)]">
          Player bills
        </h2>
        <button
          type="button"
          disabled={generateState.isLoading || !enoughPlayers}
          title={enoughPlayers ? undefined : `Need at least ${MIN_PRESENT} present players (${presentCount}/${MIN_PRESENT})`}
          onClick={() => generate(sessionId).unwrap().catch((e: unknown) => setError(e instanceof ApiError ? e.message : "Could not generate bills."))}
          className="opd-btn opd-btn-soft opd-tap"
        >
          {generateState.isLoading ? "Calculating…" : "Recalculate bills"}
        </button>
      </div>
      {!enoughPlayers && (
        <p className="mb-3 rounded-2xl bg-[var(--opd-low)] px-4 py-2.5 text-xs leading-[18px] text-[var(--opd-ink-soft)]">
          Need at least {MIN_PRESENT} present players ({presentCount}/{MIN_PRESENT}) to calculate bills. Badminton needs 4 on court.
        </p>
      )}
      <ShuttleSources sessionId={sessionId} usageTotal={sessionUsage} purpose={isDaily ? "DAILY" : "PERIOD"} />
      {stockPick && shortfall > 0 && (
        <p className="mb-3 rounded-2xl bg-amber-50 px-4 py-2.5 text-xs leading-[18px] text-amber-900">
          This session uses {sessionUsage} shuttles but &apos;{stockPick.name}&apos; has only {stockPick.stock} in stock, so stock would go −{shortfall} on auto-pick. Split across products in Shuttle sources above, or record a purchase (Inventory → Buy tubes).
        </p>
      )}
      {!stockPick && sessionUsage > 0 && (
        <p className="mb-3 rounded-2xl bg-amber-50 px-4 py-2.5 text-xs leading-[18px] text-amber-900">
          No {isDaily ? "daily" : "period"} shuttlecock in inventory yet. Usage cannot be recorded.
          Add one in Inventory (New product → Used for: {isDaily ? "Daily open play" : "Period"}), then buy tubes.
        </p>
      )}
      {error && <p role="alert" className="mb-3 rounded-2xl bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>}
      {!isDaily && (
        <p className="mb-3 rounded-2xl bg-[var(--opd-low)] px-4 py-2.5 text-xs leading-[18px] text-[var(--opd-ink-soft)]">
          Period rates apply here
          {periodId && <PeriodRateHint periodId={periodId} />}.
          Marking PAID here (Cash/QRIS/BCA) feeds the member balance on the Period page.
        </p>
      )}
      {bills.isFetching && !bills.data ? (
        <Loading />
      ) : (bills.data ?? []).length === 0 ? (
        <div className="rounded-2xl bg-[var(--opd-low)]/70 px-4 py-6 text-center">
          <p className="text-[13px] leading-[18px] text-[var(--opd-ink-soft)]">
            {isDaily ? "No bills yet. Make sure players are present, then recalculate." : "No bills yet. Mark at least 4 players PRESENT, then recalculate."}
          </p>
        </div>
      ) : (
        <>
          <div className="space-y-2.5 md:hidden">
            {billRows.map((b, i) => (
              <div key={b.player_id} className="rounded-2xl bg-[var(--opd-low)] p-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[var(--opd-ink)]">{b.player_name}</p>
                    <p className="mt-0.5 text-[11px] leading-[14px] text-[var(--opd-ink-soft)]">
                      {i + 1} · {memberOf.get(b.player_id) ? "Member" : "Non-member"} · {shuttleOf.get(b.player_id) ?? 0} shuttles
                    </p>
                  </div>
                  <span className="shrink-0 whitespace-nowrap font-display text-[16px] font-bold leading-5 tabular-nums text-[var(--opd-ink)]">
                    {rupiah(b.total)}
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <BillStatusCell playerName={b.player_name} status={b.payment_status} disabled={statusState.isLoading} onChange={(v) => changeStatus(b.player_id, v)} />
                  <BillMethodCell playerName={b.player_name} status={b.payment_status} method={b.payment_method} disabled={statusState.isLoading} onChange={(v) => changeMethod(b.player_id, v)} />
                </div>
              </div>
            ))}
            <div className="rounded-2xl border border-black/5 p-3.5 text-xs leading-[18px]">
              <div className="flex justify-between gap-2">
                <span className="text-[var(--opd-ink-soft)]">{billRows.length} players · {paidBills.length} paid</span>
                <span className="shrink-0 font-semibold tabular-nums">{rupiah(totalBills)}</span>
              </div>
              {unpaidBills.length > 0 && (
                <div className="mt-2 flex justify-between gap-2 text-rose-700">
                  <span className="min-w-0 font-semibold">Belum lunas (tidak dihitung): {unpaidBills.map((b) => b.player_name).join(", ")}</span>
                  <span className="shrink-0 font-bold tabular-nums">{rupiah(unpaidTotal)}</span>
                </div>
              )}
              {expenseList.map((exp) => (
                <div key={exp.id} className="mt-1.5 flex justify-between gap-2 text-rose-700">
                  <span className="min-w-0">{t("mabar.otherExpensesDeduction")}: {exp.note || exp.category}</span>
                  <span className="shrink-0 font-semibold tabular-nums">−{rupiah(exp.amount)}</span>
                </div>
              ))}
              {expenseList.length > 0 && (
                <div className="mt-2 flex justify-between gap-2 border-t border-black/5 pt-2">
                  <span className="font-bold uppercase tracking-wide text-[var(--opd-ink)]">{t("mabar.finalNetTotal")}</span>
                  <span className={`shrink-0 text-sm font-extrabold tabular-nums ${netTotal >= 0 ? "text-[var(--opd-primary)]" : "text-rose-700"}`}>
                    {rupiah(netTotal)}
                  </span>
                </div>
              )}
            </div>
          </div>

          {isDaily ? (
        <div className="hidden overflow-x-auto md:block">
          <table className="data">
            <thead>
              <tr>
                <th className="w-10">No</th>
                <th>Player</th>
                <th className="text-right">Court</th>
                <th className="text-right">Shuttles</th>
                <th className="text-right">Shuttle</th>
                <th className="text-right">Total</th>
                <th>Status</th>
                <th>Method</th>
              </tr>
            </thead>
            <tbody>
              {(bills.data ?? []).map((b, i) => {
                return (
                  <tr key={b.player_id}>
                    <td className="tabular-nums text-[var(--opd-ink-soft)]">{i + 1}</td>
                    <td className="font-medium">{b.player_name}</td>
                    <td className="whitespace-nowrap text-right tabular-nums">{rupiah(b.court_share)}</td>
                    <td className="whitespace-nowrap text-right tabular-nums">{b.shuttlecock_count}</td>
                    <td className="whitespace-nowrap text-right tabular-nums">{rupiah(b.shuttlecock_contribution)}</td>
                    <td className="whitespace-nowrap text-right font-semibold tabular-nums">{rupiah(b.total)}</td>
                    <td>
                      <BillStatusCell playerName={b.player_name} status={b.payment_status} disabled={statusState.isLoading} onChange={(v) => changeStatus(b.player_id, v)} />
                    </td>
                    <td>
                      <BillMethodCell playerName={b.player_name} status={b.payment_status} method={b.payment_method} disabled={statusState.isLoading} onChange={(v) => changeMethod(b.player_id, v)} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr>
                <td className="px-3 py-2 text-xs font-semibold text-[var(--opd-ink-soft)]" colSpan={2}>
                  {billRows.length} players · {paidBills.length} paid
                </td>
                <td className="whitespace-nowrap px-3 py-2 text-right text-xs font-semibold tabular-nums">
                  {rupiah(paidBills.reduce((a, b) => a + b.court_share, 0))}
                </td>
                <td className="whitespace-nowrap px-3 py-2 text-right text-xs font-semibold tabular-nums" title={`Total: ${billRows.reduce((a, b) => a + b.shuttlecock_count, 0)} (÷4)`}>
                  {(billRows.reduce((a, b) => a + b.shuttlecock_count, 0)) / 4}
                </td>
                <td className="whitespace-nowrap px-3 py-2 text-right text-xs font-semibold tabular-nums">
                  {rupiah(paidBills.reduce((a, b) => a + b.shuttlecock_contribution, 0))}
                </td>
                <td className="whitespace-nowrap px-3 py-2 text-right text-xs font-semibold tabular-nums">
                  {rupiah(totalBills)}
                </td>
                <td />
                <td />
              </tr>
              {unpaidBills.length > 0 && (
                <tr className="bg-rose-50 text-rose-700">
                  <td className="px-3 py-2 text-xs font-bold uppercase tracking-wide" colSpan={5}>
                    Belum lunas (tidak dihitung): {unpaidBills.map((b) => b.player_name).join(", ")}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-right text-xs font-bold tabular-nums">
                    {rupiah(unpaidTotal)}
                  </td>
                  <td />
                  <td />
                </tr>
              )}
              {expenseList.length > 0 && (
                <>
                  {expenseList.map((exp) => (
                    <tr key={exp.id} className="bg-rose-50/50 text-rose">
                      <td className="px-3 py-1.5 text-xs font-medium" colSpan={5}>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="text-rose-600 font-bold">−</span>
                          <span>{t("mabar.otherExpensesDeduction")}: {exp.note || exp.category}</span>
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-1.5 text-right text-xs font-semibold tabular-nums text-rose-700">
                        −{rupiah(exp.amount)}
                      </td>
                      <td colSpan={2} />
                    </tr>
                  ))}
                  <tr className="bg-[var(--opd-low)] border-t border-black/5">
                    <td className="px-3 py-2 text-xs font-bold text-[var(--opd-ink)] uppercase tracking-wide" colSpan={5}>
                      {t("mabar.finalNetTotal")}
                    </td>
                    <td className={`whitespace-nowrap px-3 py-2 text-right text-sm font-extrabold tabular-nums ${netTotal >= 0 ? "text-[var(--opd-primary)]" : "text-rose-700"}`}>
                      {rupiah(netTotal)}
                    </td>
                    <td colSpan={2} />
                  </tr>
                </>
              )}
            </tfoot>
          </table>
        </div>
          ) : (
        <div className="hidden overflow-x-auto md:block">
          <table className="data">
            <thead>
              <tr>
                <th className="w-10">No</th>
                <th>Player</th>
                <th>Type</th>
                <th className="text-right">Charge</th>
                <th className="text-right">Shuttles</th>
                <th>Status</th>
                <th>Method</th>
              </tr>
            </thead>
            <tbody>
              {(bills.data ?? []).map((b, i) => (
                <tr key={b.player_id}>
                  <td className="tabular-nums text-[var(--opd-ink-soft)]">{i + 1}</td>
                  <td className="font-medium">{b.player_name}</td>
                  <td>{memberOf.get(b.player_id) ? "Member" : "Non-member"}</td>
                  <td className="whitespace-nowrap text-right font-semibold tabular-nums">{rupiah(b.total)}</td>
                  <td className="whitespace-nowrap text-right tabular-nums">{shuttleOf.get(b.player_id) ?? 0}</td>
                  <td>
                    <BillStatusCell playerName={b.player_name} status={b.payment_status} disabled={statusState.isLoading} onChange={(v) => changeStatus(b.player_id, v)} />
                  </td>
                  <td>
                    <BillMethodCell playerName={b.player_name} status={b.payment_status} method={b.payment_method} disabled={statusState.isLoading} onChange={(v) => changeMethod(b.player_id, v)} />
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td className="px-3 py-2 text-xs font-semibold text-[var(--opd-ink-soft)]" colSpan={3}>
                  {billRows.length} players · {paidBills.length} paid
                </td>
                <td className="whitespace-nowrap px-3 py-2 text-right text-xs font-semibold tabular-nums">
                  {rupiah(totalBills)}
                </td>
                <td className="whitespace-nowrap px-3 py-2 text-right text-xs font-semibold tabular-nums" title={`Total: ${billRows.reduce((a, b) => a + (shuttleOf.get(b.player_id) ?? 0), 0)} (÷4)`}>
                  {(billRows.reduce((a, b) => a + (shuttleOf.get(b.player_id) ?? 0), 0)) / 4}
                </td>
                <td />
                <td />
              </tr>
              {unpaidBills.length > 0 && (
                <tr className="bg-rose-50 text-rose-700">
                  <td className="px-3 py-2 text-xs font-bold uppercase tracking-wide" colSpan={3}>
                    Belum lunas (tidak dihitung): {unpaidBills.map((b) => b.player_name).join(", ")}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-right text-xs font-bold tabular-nums">
                    {rupiah(unpaidTotal)}
                  </td>
                  <td />
                  <td />
                  <td />
                </tr>
              )}
              {expenseList.length > 0 && (
                <>
                  {expenseList.map((exp) => (
                    <tr key={exp.id} className="bg-rose-50/50 text-rose">
                      <td className="px-3 py-1.5 text-xs font-medium" colSpan={3}>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="text-rose-600 font-bold">−</span>
                          <span>{t("mabar.otherExpensesDeduction")}: {exp.note || exp.category}</span>
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-1.5 text-right text-xs font-semibold tabular-nums text-rose-700">
                        −{rupiah(exp.amount)}
                      </td>
                      <td colSpan={3} />
                    </tr>
                  ))}
                  <tr className="bg-[var(--opd-low)] border-t border-black/5">
                    <td className="px-3 py-2 text-xs font-bold text-[var(--opd-ink)] uppercase tracking-wide" colSpan={3}>
                      {t("mabar.finalNetTotal")}
                    </td>
                    <td className={`whitespace-nowrap px-3 py-2 text-right text-sm font-extrabold tabular-nums ${netTotal >= 0 ? "text-[var(--opd-primary)]" : "text-rose-700"}`}>
                      {rupiah(netTotal)}
                    </td>
                    <td colSpan={3} />
                  </tr>
                </>
              )}
            </tfoot>
          </table>
        </div>
          )}
        </>
      )}
    </section>
  );
}
