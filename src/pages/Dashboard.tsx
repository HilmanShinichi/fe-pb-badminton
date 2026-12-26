import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useDashboardQuery, useDeleteMabarMutation, type DashboardData, type DashboardSession } from "../store/services";
import { ApiError } from "../store/baseApi";
import { rupiah } from "../format";
import { useI18n } from "../i18n";
import { Btn, ConfirmModal, Empty, ErrorBox, Loading, PageHead, ProfitDetailModal } from "../ui";

const RECENT_PAGE_SIZE = 5;

export function DashboardPage() {
  const { t, dateFormatted } = useI18n();
  const [pending, setPending] = useState<DashboardSession | null>(null);
  const [activeProfitSession, setActiveProfitSession] = useState<DashboardSession | null>(null);
  const [error, setError] = useState("");
  const [typeFilter, setTypeFilter] = useState<"ALL" | "PERIOD" | "DAILY_EVENT">("ALL");
  const [recentPage, setRecentPage] = useState(0);
  const [searchInput, setSearchInput] = useState("");
  const [recentQ, setRecentQ] = useState("");
  const [remove, removeState] = useDeleteMabarMutation();

  useEffect(() => {
    const timer = setTimeout(() => {
      setRecentQ(searchInput.trim());
      setRecentPage(0);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    setRecentPage(0);
  }, [typeFilter]);

  const q = useDashboardQuery({
    recent_limit: RECENT_PAGE_SIZE,
    recent_offset: recentPage * RECENT_PAGE_SIZE,
    recent_type: typeFilter,
    recent_q: recentQ,
  }, { pollingInterval: 30000 });

  // Hero cash figure counts up once the data arrives (and eases toward new
  // values on later polls). prefers-reduced-motion snaps straight to the target.
  const cashTarget = q.data?.month_cash_flow ?? 0;
  const cashShown = useCountUp(cashTarget);

  if (q.isFetching && !q.data) return <Loading />;
  if (q.isError || !q.data) return <ErrorBox message={t("dashboard.errorLoad")} onRetry={() => q.refetch()} />;

  const d = q.data;
  const daily = d.month_daily ?? { revenue: 0, expense: 0, cash_flow: 0 };
  const period = d.month_period ?? { revenue: 0, expense: 0, cash_flow: 0 };
  const general = d.month_general ?? { revenue: d.month_revenue, expense: d.month_expense, cash_flow: d.month_cash_flow };

  const upcoming = d.upcoming_sessions.filter((s) => typeFilter === "ALL" || s.type === typeFilter);
  const recent = d.recent_sessions;
  const recentTotal = d.recent_total ?? recent.length;
  const recentPages = Math.max(1, Math.ceil(recentTotal / RECENT_PAGE_SIZE));
  if (recentPage >= recentPages) setRecentPage(recentPages - 1);

  function typeStats(type: "PERIOD" | "DAILY_EVENT") {
    const up = d.upcoming_sessions.filter((s) => s.type === type).length;
    const rec = d.recent_sessions.filter((s) => s.type === type);
    const profit = rec.reduce((a, s) => a + s.profit, 0);
    const billsTotal = rec.reduce((a, s) => a + (s.bills_total ?? 0), 0);
    const billsPaid = rec.reduce((a, s) => a + (s.bills_paid ?? 0), 0);
    return { up, sessions: rec.length, profit, billsTotal, billsPaid };
  }
  const periodStats = typeStats("PERIOD");
  const dailyStats = typeStats("DAILY_EVENT");

  const profitTip = (session: DashboardSession) => {
    if (session.type === "PERIOD") {
      const step = d.court_fund?.sessions?.find((cs) => cs.date === session.date);
      if (step) {
        return `${t("dashboard.courtFundStep", {
          date: dateFormatted(step.date),
          profit: `${step.profit >= 0 ? "+" : ""}${rupiah(step.profit)}`,
          remainder: rupiah(step.remainder),
        })} · ${t("dashboard.clickForDetails")}`;
      }
      return `${t("dashboard.profitTipPeriod")} · ${t("dashboard.clickForDetails")}`;
    }
    return `${t("dashboard.profitTipDaily")} · ${t("dashboard.clickForDetails")}`;
  };

  function sessionDisplay(s: DashboardSession) {
    if (s.type === "PERIOD" && d.court_fund && (d.court_fund.gap ?? 0) < 0) {
      const step = d.court_fund.sessions?.find((cs) => cs.date === s.date);
      if (step) {
        return {
          profit: step.remainder,
          status: step.remainder < 0 ? "LOSS" : step.remainder > 0 ? "PROFIT" : "BREAK_EVEN",
          opProfit: step.profit,
        };
      }
    }
    return {
      profit: s.profit,
      status: s.status || (s.profit < 0 ? "LOSS" : s.profit > 0 ? "PROFIT" : "BREAK_EVEN"),
      opProfit: s.operational_profit ?? s.profit,
    };
  }

  async function confirmDelete() {
    if (!pending) return;
    try {
      await remove({ id: pending.id, force: true }).unwrap();
      setPending(null);
      setError("");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t("dashboard.errorDelete"));
    }
  }

  function openProfit(s: DashboardSession) {
    const disp = sessionDisplay(s);
    setActiveProfitSession({ ...s, profit: disp.profit, operational_profit: disp.opProfit, status: disp.status });
  }

  const stockBar =
    d.shuttlecock_stock < 0 ? 100 : Math.min(100, Math.max(0, d.shuttlecock_stock));

  return (
    <div className="w-full min-w-0 space-y-5">
      <PageHead
        title={t("dashboard.pageTitle")}
        sub={t("dashboard.pageSubtitle")}
        titleClassName="text-[28px] sm:text-[34px]"
      />
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}

      {/* Hero arus kas */}
      <section
        aria-label={t("dashboard.heroEyebrow")}
        className="dash-rise relative overflow-hidden rounded-[24px] bg-pine-deep text-paper shadow-card"
      >
        <CourtDeco />
        <div className="relative px-5 py-5 sm:px-8 sm:py-7">
          <p className="text-[13px] font-bold uppercase tracking-wider text-lime">{t("dashboard.heroEyebrow")}</p>
          <p className="mt-1.5 text-[40px] font-bold tabular-nums tracking-tight text-paper sm:text-[52px] sm:leading-none">
            {rupiah(cashShown)}
          </p>
          <p className="mt-1.5 text-sm text-paper/70">{t("dashboard.heroSub")}</p>
          <dl className="mt-4 grid gap-2.5 sm:mt-5 sm:grid-cols-3 sm:gap-3">
            <ScopeCard
              label={t("dashboard.daily")}
              value={rupiah(daily.cash_flow)}
              sub={`${t("dashboard.in")} ${rupiah(daily.revenue)} · ${t("dashboard.out")} ${rupiah(daily.expense)}`}
            />
            <ScopeCard
              label={t("dashboard.period")}
              value={rupiah(period.cash_flow)}
              sub={`${t("dashboard.in")} ${rupiah(period.revenue)} · ${t("dashboard.out")} ${rupiah(period.expense)}`}
            />
            <ScopeCard
              label={t("dashboard.general")}
              value={rupiah(general.cash_flow)}
              sub={`${t("dashboard.in")} ${rupiah(general.revenue)} · ${t("dashboard.out")} ${rupiah(general.expense)}`}
            />
          </dl>
        </div>
      </section>

      {/* KPI row */}
      <section className="grid grid-cols-2 gap-3 xl:grid-cols-3">
        <KpiCard
          className="order-3 col-span-2 xl:order-1 xl:col-span-1"
          delay={120}
          label={t("dashboard.activePeriod")}
          value={d.active_period.name ?? t("dashboard.noActivePeriod")}
          sub={d.active_period.name ? t("dashboard.membersCount", { count: d.active_period.members }) : t("dashboard.noActivePeriod")}
          dot
        />
        <KpiCard
          className="order-2 xl:order-2"
          delay={240}
          label={t("dashboard.shuttlecockStock")}
          value={`${d.shuttlecock_stock} pcs`}
          sub={
            d.shuttlecock_stock < 0
              ? t("dashboard.usageExceeds")
              : stockBreakdown(d.stock_by_purpose, t)
          }
          bar={stockBar}
        />
        <KpiCard
          className="order-1 xl:order-3"
          delay={360}
          label={t("dashboard.nextSession")}
          value={d.upcoming_sessions.length ? dateFormatted(d.upcoming_sessions[0].date) : "—"}
          sub={
            d.upcoming_sessions.length
              ? t("dashboard.upcomingCount", { count: d.upcoming_sessions.length })
              : t("dashboard.nothingScheduled")
          }
          dot
        />
      </section>

      {/* Type cards */}
      <section className="grid gap-3 sm:grid-cols-2 min-w-0 w-full">
        <TypeCard
          title={t("dashboard.periodOpenPlay")}
          sub={t("dashboard.upcomingAndRecent", { up: periodStats.up, recent: periodStats.sessions })}
          leftLabel={t("dashboard.recentProfit")}
          leftValue={rupiah(periodStats.profit)}
          rightLabel={t("dashboard.members")}
          rightValue={String(d.active_period.members)}
          bar={pct(periodStats.billsTotal > 0 ? periodStats.billsPaid / periodStats.billsTotal : 0)}
        />
        <TypeCard
          title={t("dashboard.dailyOpenPlay")}
          sub={t("dashboard.upcomingAndRecent", { up: dailyStats.up, recent: dailyStats.sessions })}
          leftLabel={t("dashboard.recentProfit")}
          leftValue={rupiah(dailyStats.profit)}
          rightLabel={t("dashboard.billsPaid")}
          rightValue={
            dailyStats.billsTotal > 0
              ? t("dashboard.billsPaidCount", { paid: dailyStats.billsPaid, total: dailyStats.billsTotal })
              : "—"
          }
          bar={pct(dailyStats.billsTotal > 0 ? dailyStats.billsPaid / dailyStats.billsTotal : 0)}
        />
      </section>

      {/* Filter + hint */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <FilterTabs
          value={typeFilter}
          onChange={(v) => setTypeFilter(v)}
          options={[
            { value: "ALL", label: t("dashboard.filterAll") },
            { value: "PERIOD", label: t("dashboard.period") },
            { value: "DAILY_EVENT", label: t("dashboard.daily") },
          ]}
        />
        <p className="text-sm text-ink-soft">{t("dashboard.filterHint")}</p>
      </div>

      {/* Session lists */}
      <div className="grid gap-5 xl:grid-cols-2 min-w-0 w-full items-start">
        <UpcomingCard
          sessions={upcoming}
          count={upcoming.length}
          emptyText={
            typeFilter === "ALL"
              ? t("dashboard.noSessionsScheduled")
              : t("dashboard.noTypeSessionsScheduled", {
                  type: typeFilter === "PERIOD" ? t("dashboard.period") : t("dashboard.daily"),
                })
          }
          onDelete={setPending}
          onOpen={(id) => `/mabar/${id}`}
          manageTo="/mabar"
        />
        <RecentCard
          sessions={recent}
          count={recentTotal}
          searchValue={searchInput}
          onSearch={setSearchInput}
          page={recentPage}
          pages={recentPages}
          busy={q.isFetching}
          onPage={setRecentPage}
          emptyText={
            recentQ || typeFilter !== "ALL"
              ? t("dashboard.noSessionsMatch")
              : t("dashboard.noFinishedSessions")
          }
          displayOf={sessionDisplay}
          onOpenProfit={openProfit}
          onDelete={setPending}
          profitTip={profitTip}
        />
      </div>

      {/* Dana lapangan */}
      {(d.court_fund?.planned ?? 0) > 0 && (
        <CourtFundCard
          courtFund={d.court_fund}
          onStep={(s) => {
            const matchSession = d.recent_sessions.find((x) => x.date === s.date);
            if (matchSession) {
              const disp = sessionDisplay(matchSession);
              setActiveProfitSession({
                ...matchSession,
                profit: disp.profit,
                operational_profit: disp.opProfit,
                status: disp.status,
              });
            } else {
              setActiveProfitSession({
                id: `fund-${s.date}`,
                date: s.date,
                type: "PERIOD",
                period_name: d.court_fund?.period_name ?? null,
                venue_name: null,
                court_cost: 0,
                revenue: s.profit,
                shuttlecock_used: 0,
                shuttlecock_cost: 0,
                profit: s.remainder,
                operational_profit: s.profit,
                status: s.remainder < 0 ? "LOSS" : s.remainder > 0 ? "PROFIT" : "BREAK_EVEN",
                bills_total: 0,
                bills_paid: 0,
                payment_status: "SETTLED",
              });
            }
          }}
          dateFormatted={dateFormatted}
        />
      )}

      <p className="mt-4 text-[13.5px] leading-relaxed text-ink-soft">
        {t("dashboard.profitDisclaimer")}
      </p>

      {activeProfitSession && (
        <ProfitDetailModal
          session={activeProfitSession}
          courtFund={d.court_fund}
          onClose={() => setActiveProfitSession(null)}
        />
      )}

      {pending && (
        <ConfirmModal
          title={t("dashboard.deleteModalTitle")}
          body={
            <>
              <p>
                <strong>
                  {(pending.type === "PERIOD" ? t("dashboard.periodOpenPlay") : t("dashboard.dailyOpenPlay"))} · {dateFormatted(pending.date)}
                </strong>{" "}
                {t("dashboard.deleteModalSessionIntro")}
              </p>
              <ul className="mt-2 list-disc pl-5">
                <li>{t("dashboard.deleteModalList1")}</li>
                <li>{t("dashboard.deleteModalList2")}</li>
                <li>{t("dashboard.deleteModalList3")}</li>
              </ul>
              <p className="mt-2">{t("dashboard.deleteModalConfirm")}</p>
            </>
          }
          busy={removeState.isLoading}
          onConfirm={confirmDelete}
          onCancel={() => setPending(null)}
        />
      )}
    </div>
  );
}

/* ---------------------------------------------------------------------------
 * Helpers
 * ------------------------------------------------------------------------- */

// Staged count-up for the hero cash figure; reduced-motion jumps to the target.
function useCountUp(target: number, duration = 900): number {
  const [value, setValue] = useState(0);
  const current = useRef(0);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      current.current = target;
      setValue(target);
      return;
    }
    const from = current.current;
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      const v = Math.round(from + (target - from) * eased);
      current.current = v;
      setValue(v);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);

  return value;
}

function pct(ratio: number): number {
  return Math.round(Math.max(0, Math.min(1, ratio)) * 100);
}

function ScopeCard({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-2xl bg-pine px-4 py-3">
      <dt className="text-sm font-bold text-lime">{label}</dt>
      <dd className="mt-1 text-[22px] font-bold tabular-nums tracking-tight text-paper">{value}</dd>
      <dd className="mt-0.5 text-[12.5px] text-paper/70">{sub}</dd>
    </div>
  );
}

function KpiCard({
  label,
  value,
  sub,
  dot,
  bar,
  className = "",
  delay = 0,
}: {
  label: string;
  value: string;
  sub: string;
  dot?: boolean;
  bar?: number;
  className?: string;
  delay?: number;
}) {
  return (
    <div
      className={`dash-pop rounded-[18px] border border-line bg-white px-4 py-3.5 shadow-card min-w-0 ${className}`}
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-[13px] font-bold uppercase tracking-wide text-ink-soft">{label}</p>
        {dot && <span aria-hidden className="h-3 w-3 shrink-0 rounded-full bg-lime" />}
      </div>
      <p className="mt-1.5 truncate text-[26px] font-bold leading-none tracking-tight text-ink">{value}</p>
      <p className="mt-1 text-[13.5px] text-ink-soft">{sub}</p>
      {bar !== undefined && (
        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-track">
          <div className="dash-grow h-full rounded-full bg-lime" style={{ width: `${bar}%` }} />
        </div>
      )}
    </div>
  );
}

function TypeCard({
  title,
  sub,
  leftLabel,
  leftValue,
  rightLabel,
  rightValue,
  bar,
}: {
  title: string;
  sub: string;
  leftLabel: string;
  leftValue: string;
  rightLabel: string;
  rightValue: string;
  bar: number;
}) {
  return (
    <div className="dash-pop rounded-[18px] border border-line bg-white px-5 py-4 shadow-card min-w-0">
      <h3 className="text-lg font-bold text-ink">{title}</h3>
      <p className="mt-0.5 text-[13.5px] text-ink-soft">{sub}</p>
      <div className="my-3 h-px bg-line" />
      <dl className="grid grid-cols-2 gap-3">
        <div>
          <dt className="text-[12.5px] font-bold uppercase tracking-wide text-ink-soft">{leftLabel}</dt>
          <dd className="mt-0.5 text-[22px] font-bold tabular-nums tracking-tight text-pine">{leftValue}</dd>
        </div>
        <div>
          <dt className="text-[12.5px] font-bold uppercase tracking-wide text-ink-soft">{rightLabel}</dt>
          <dd className="mt-0.5 text-[22px] font-bold tabular-nums tracking-tight text-ink">{rightValue}</dd>
        </div>
      </dl>
      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-track">
        <div className="dash-grow h-full rounded-full bg-lime" style={{ width: `${bar}%` }} />
      </div>
    </div>
  );
}

function FilterTabs({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (v: "ALL" | "PERIOD" | "DAILY_EVENT") => void;
  options: Array<{ value: string; label: string }>;
}) {
  const activeIndex = Math.max(0, options.findIndex((o) => o.value === value));
  return (
    <div
      role="tablist"
      aria-label="Filter sessions by type"
      className="relative grid w-full max-w-[420px] grid-cols-3 rounded-2xl bg-track p-1"
    >
      <span
        aria-hidden
        className="absolute left-1 top-1 bottom-1 rounded-xl bg-pine shadow-2xs transition-all duration-300 ease-out"
        style={{ width: "calc((100% - 8px) / 3)", transform: `translateX(${activeIndex * 100}%)` }}
      />
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value as "ALL" | "PERIOD" | "DAILY_EVENT")}
          className={`relative z-10 rounded-xl py-2.5 text-[15px] font-semibold transition-colors duration-150 ${
            value === o.value ? "text-paper" : "text-ink hover:text-ink"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* ---------------------------------------------------------------------------
 * Session list cards
 * ------------------------------------------------------------------------- */

function UpcomingCard({
  sessions,
  count,
  emptyText,
  onDelete,
  onOpen,
  manageTo,
}: {
  sessions: DashboardSession[];
  count: number;
  emptyText: string;
  onDelete: (s: DashboardSession) => void;
  onOpen: (id: string) => string;
  manageTo: string;
}) {
  const { t, dateFormatted } = useI18n();
  return (
    <section
      aria-label={t("dashboard.upcomingSessions")}
      className="dash-pop rounded-[18px] border border-line bg-white shadow-card min-w-0 w-full overflow-hidden"
    >
      <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
        <h3 className="text-lg font-bold text-ink">{t("dashboard.upcomingSessions")}</h3>
        <CountPill label={t("dashboard.sessionsCount", { count })} />
      </div>
      {sessions.length === 0 ? (
        <div className="p-3">
          <Empty text={emptyText} />
        </div>
      ) : (
        <ul className="divide-y divide-line/70">
          {sessions.map((s) => (
            <li key={s.id}>
              <SessionRow
                icon={<CalendarIcon />}
                title={dateFormatted(s.date)}
                sub={s.venue_name ?? s.period_name ?? "—"}
                typePill={<TypePill type={s.type} />}
                action={
                  <Link to={onOpen(s.id)} className="shrink-0 text-[15px] font-bold text-pine hover:underline">
                    {t("dashboard.btnOpenSession")}
                  </Link>
                }
                onDelete={() => onDelete(s)}
              />
            </li>
          ))}
        </ul>
      )}
      <div className="border-t border-line/70 bg-court/60 px-4 py-3">
        <Link to={manageTo} className="text-sm font-bold text-pine hover:underline">
          {t("dashboard.manageHint")}
        </Link>
      </div>
    </section>
  );
}

function RecentCard({
  sessions,
  count,
  searchValue,
  onSearch,
  page,
  pages,
  busy,
  onPage,
  emptyText,
  displayOf,
  onOpenProfit,
  onDelete,
  profitTip,
}: {
  sessions: DashboardSession[];
  count: number;
  searchValue: string;
  onSearch: (v: string) => void;
  page: number;
  pages: number;
  busy: boolean;
  onPage: (p: number) => void;
  emptyText: string;
  displayOf: (s: DashboardSession) => { profit: number; status: string; opProfit: number };
  onOpenProfit: (s: DashboardSession) => void;
  onDelete: (s: DashboardSession) => void;
  profitTip: (s: DashboardSession) => string;
}) {
  const { t, dateFormatted } = useI18n();

  function display(s: DashboardSession) {
    if (s.type === "PERIOD") {
      return `${t("dashboard.periodOpenPlay")} · ${t("dashboard.billsDash")}`;
    }
    return `${t("dashboard.dailyOpenPlay")} · ${t("dashboard.billsPaidCount", { paid: s.bills_paid ?? 0, total: s.bills_total ?? 0 })}`;
  }

  return (
    <section
      aria-label={t("dashboard.recentSessionsTitle")}
      className="dash-pop rounded-[18px] border border-line bg-white shadow-card min-w-0 w-full overflow-hidden"
    >
      <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
        <h3 className="text-lg font-bold text-ink">{t("dashboard.recentSessionsTitle")}</h3>
        <CountPill label={t("dashboard.sessionsCount", { count })} />
      </div>

      <div className="border-b border-line/70 px-4 py-3">
        <div className="relative">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" />
            <line x1="21" y1="21" x2="16.5" y2="16.5" />
          </svg>
          <label htmlFor="cari-sesi" className="sr-only">{t("dashboard.searchSessionsPlaceholder")}</label>
          <input
            id="cari-sesi"
            className="w-full rounded-xl border border-line bg-white py-2.5 pl-10 pr-3 text-sm outline-none transition-colors focus:border-pine"
            placeholder={t("dashboard.searchSessionsPlaceholder")}
            value={searchValue}
            onChange={(e) => onSearch(e.target.value)}
          />
        </div>
      </div>

      {sessions.length === 0 ? (
        <div className="p-3">
          <Empty text={emptyText} />
        </div>
      ) : (
        <ul className="divide-y divide-line/70">
          {sessions.map((s) => {
            const disp = displayOf(s);
            return (
              <li key={s.id}>
                <SessionRow
                  icon={<CalendarIcon />}
                  title={dateFormatted(s.date)}
                  sub={display(s)}
                  typePill={<ResultPill status={disp.status} />}
                  action={
                    <button
                      type="button"
                      onClick={() => onOpenProfit(s)}
                      className="group/profit relative inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg px-1.5 py-0.5 transition-all hover:bg-court/60"
                      title={t("dashboard.clickForDetails")}
                    >
                      <span
                        className={`text-[15px] font-bold tabular-nums ${
                          disp.profit > 0 ? "text-pine" : disp.profit < 0 ? "text-[#B42318]" : "text-ink"
                        }`}
                      >
                        {disp.profit > 0 ? "+" : ""}{rupiah(disp.profit)}
                      </span>
                      <span aria-hidden className="text-[11px] font-bold text-pine">ⓘ</span>
                      <span
                        role="tooltip"
                        className="pointer-events-none absolute right-0 top-full z-20 mt-1 hidden w-64 rounded-lg bg-ink px-2.5 py-2 text-left text-[11px] font-normal leading-relaxed text-white shadow-lg group-hover/profit:block"
                      >
                        {profitTip(s)}
                      </span>
                    </button>
                  }
                  onDelete={() => onDelete(s)}
                />
              </li>
            );
          })}
        </ul>
      )}

      {/* Pagination hides when the list is empty (the empty state replaces it). */}
      {sessions.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/70 bg-court/60 px-4 py-2.5">
          <span className="text-xs text-ink-soft tabular-nums">
            {t("dashboard.pageOf", { page: page + 1, pages, total: count })}
          </span>
          <nav aria-label="Recent sessions pages" className="inline-flex flex-wrap items-center gap-1">
            <Btn variant="plain" disabled={page === 0 || busy} onClick={() => onPage(Math.max(0, page - 1))}>
              {t("dashboard.prev")}
            </Btn>
            {pageNumbers(page, pages).map((n, i) =>
              n === "…" ? (
                <span key={`gap-${i}`} aria-hidden className="px-1 text-xs text-ink-faint">…</span>
              ) : (
                <button
                  key={n}
                  type="button"
                  aria-label={`Go to page ${Number(n) + 1}`}
                  aria-current={n === page ? "page" : undefined}
                  disabled={busy}
                  onClick={() => onPage(Number(n))}
                  className={`min-w-8 rounded-lg px-2.5 py-2 text-sm font-semibold tabular-nums transition-colors disabled:opacity-50 ${
                    n === page ? "bg-pine text-paper" : "border border-line bg-white hover:bg-court/60"
                  }`}
                >
                  {Number(n) + 1}
                </button>
              ),
            )}
            <Btn variant="plain" disabled={page + 1 >= pages || busy} onClick={() => onPage(page + 1)}>
              {t("dashboard.next")}
            </Btn>
          </nav>
        </div>
      )}
    </section>
  );
}

function SessionRow({
  icon,
  title,
  sub,
  typePill,
  action,
  onDelete,
}: {
  icon: ReactNode;
  title: string;
  sub: string;
  typePill: ReactNode;
  action: ReactNode;
  onDelete: () => void;
}) {
  const { t } = useI18n();
  return (
    <div className="group flex items-center gap-3 px-3.5 py-2.5 transition-all duration-150 hover:-translate-y-0.5 hover:bg-court/40 hover:shadow-sm">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-court text-pine">
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-base font-bold text-ink">{title}</span>
        <span className="block truncate text-[13.5px] text-ink-soft">{sub}</span>
      </span>
      {typePill}
      <span className="shrink-0">{action}</span>
      <button
        type="button"
        onClick={onDelete}
        aria-label={t("dashboard.btnDelete")}
        title={t("dashboard.btnDelete")}
        className="shrink-0 rounded-lg p-1.5 text-ink-faint transition-colors hover:bg-red-50 hover:text-red-700"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
          <path d="M3 6h18" />
          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
          <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
          <line x1="10" y1="11" x2="10" y2="17" />
          <line x1="14" y1="11" x2="14" y2="17" />
        </svg>
      </button>
    </div>
  );
}

function CountPill({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center justify-center rounded-2xl bg-court px-3 py-1 text-[13px] font-bold text-pine">
      {label}
    </span>
  );
}

function TypePill({ type }: { type: string }) {
  const { t } = useI18n();
  const isPeriod = type === "PERIOD";
  return (
    <span
      className={`inline-flex h-[30px] shrink-0 items-center justify-center rounded-[15px] px-3 text-xs font-bold ${
        isPeriod ? "bg-court text-pine" : "bg-[#FDF3E0] text-ink"
      }`}
    >
      {isPeriod ? t("dashboard.period") : t("dashboard.daily")}
    </span>
  );
}

function ResultPill({ status }: { status: string }) {
  const { t } = useI18n();
  const isLoss = status === "LOSS";
  const isBreakEven = status === "BREAK_EVEN";
  const cls = isLoss
    ? "bg-[#FDECEA] text-[#B42318]"
    : isBreakEven
      ? "bg-court text-ink"
      : "bg-court text-pine";
  const label = isLoss
    ? t("dashboard.resultLoss")
    : isBreakEven
      ? t("dashboard.resultBreakEven")
      : t("dashboard.resultProfit");
  return (
    <span className={`inline-flex h-[30px] shrink-0 items-center justify-center rounded-[15px] px-3 text-xs font-bold ${cls}`}>
      {label}
    </span>
  );
}

function CalendarIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  );
}

/* Badminton court line decoration, drawn behind the hero content on the right. */
function CourtDeco() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 390 200"
      className="pointer-events-none absolute right-0 top-1/2 hidden h-[92%] w-[300px] -translate-y-1/2 sm:block xl:w-[360px]"
      fill="none"
    >
      <rect x="2" y="4" width="386" height="192" rx="8" stroke="currentColor" strokeOpacity="0.4" strokeWidth="2" />
      <line x1="2" y1="26" x2="388" y2="26" stroke="currentColor" strokeOpacity="0.4" strokeWidth="2" />
      <line x1="2" y1="174" x2="388" y2="174" stroke="currentColor" strokeOpacity="0.4" strokeWidth="2" />
      <line x1="120" y1="4" x2="120" y2="196" stroke="currentColor" strokeOpacity="0.4" strokeWidth="2" />
      <line x1="270" y1="4" x2="270" y2="196" stroke="currentColor" strokeOpacity="0.4" strokeWidth="2" />
      <line x1="2" y1="100" x2="120" y2="100" stroke="currentColor" strokeOpacity="0.4" strokeWidth="2" />
      <line x1="270" y1="100" x2="388" y2="100" stroke="currentColor" strokeOpacity="0.4" strokeWidth="2" />
      <line x1="195" y1="0" x2="195" y2="200" stroke="var(--theme-accent)" strokeWidth="3" />
    </svg>
  );
}

function CourtFundCard({
  courtFund,
  onStep,
  dateFormatted,
}: {
  courtFund: DashboardData["court_fund"];
  onStep: (s: { date: string; profit: number; remainder: number }) => void;
  dateFormatted: (iso: string | null | undefined) => string;
}) {
  const { t } = useI18n();
  const planned = courtFund?.planned ?? 0;
  const collected = courtFund?.collected ?? 0;
  const gap = courtFund?.gap ?? 0;
  const fundPct = pct(planned > 0 ? collected / planned : 0);
  return (
    <section aria-label={t("dashboard.courtFundTitle", { name: courtFund?.period_name ?? "" })} className="dash-pop rounded-[18px] border border-line bg-white px-5 py-4 shadow-card">
      <h3 className="text-[17px] font-bold text-ink">
        {t("dashboard.courtFundTitle", { name: courtFund?.period_name ?? "" })}
      </h3>
      <p className="mt-1 text-sm text-ink-soft">
        {t("dashboard.courtFundLine", { name: courtFund?.period_name ?? "", collected: rupiah(collected), planned: rupiah(planned), gap: rupiah(gap) })}
      </p>
      <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-track">
        <div className="dash-grow h-full rounded-full bg-pine" style={{ width: `${fundPct}%` }} />
      </div>
      {(courtFund?.sessions ?? []).length > 0 && (
        <ul className="mt-2 space-y-0.5 border-t border-line/60 pt-2">
          {(courtFund?.sessions ?? []).map((cs) => (
            <li key={cs.date}>
              <button
                type="button"
                onClick={() => onStep(cs)}
                className="group flex cursor-pointer items-center gap-1.5 rounded px-1 py-0.5 text-left text-xs text-ink-soft tabular-nums hover:text-pine hover:underline"
                title={t("dashboard.clickForDetails")}
              >
                <span>
                  {t("dashboard.courtFundStep", {
                    date: dateFormatted(cs.date),
                    profit: `${cs.profit >= 0 ? "+" : ""}${rupiah(cs.profit)}`,
                    remainder: rupiah(cs.remainder),
                  })}
                </span>
                <span className="text-[10px] text-pine opacity-60 group-hover:opacity-100 transition-opacity">ⓘ</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// Compact page list: all numbers when few, otherwise first/last plus a
// window around the current page with ellipsis gaps.
function pageNumbers(current: number, total: number): Array<number | "…"> {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i);
  const keep = new Set([0, total - 1, current - 1, current, current + 1]);
  const nums = [...keep].filter((n) => n >= 0 && n < total).sort((a, b) => a - b);
  const out: Array<number | "…"> = [];
  for (let i = 0; i < nums.length; i++) {
    if (i > 0 && nums[i] - nums[i - 1] > 1) out.push("…");
    out.push(nums[i]);
  }
  return out;
}

function stockBreakdown(by?: Record<string, number>, t?: (path: string, vars?: Record<string, string | number>) => string): string {
  if (!by) return t ? t("dashboard.allProducts") : "All products";
  const dailyText = t ? `${t("dashboard.daily")} ${by.DAILY ?? 0}` : `Daily ${by.DAILY ?? 0}`;
  const periodText = t ? `${t("dashboard.period")} ${by.PERIOD ?? 0}` : `Period ${by.PERIOD ?? 0}`;
  const parts = [dailyText, periodText];
  if (by.GENERAL) {
    parts.push(t ? t("dashboard.stockBreakdownShared", { count: by.GENERAL }) : `Shared ${by.GENERAL}`);
  }
  return parts.join(" · ");
}
