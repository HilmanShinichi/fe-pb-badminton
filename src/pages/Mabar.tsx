import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ApiError } from "../store/baseApi";
import { useCreateMabarMutation, useMabarListPageQuery, usePeriodsQuery } from "../store/services";
import { dateId } from "../format";
import { Empty, ErrorBox, Field, Loading, MoneyInput, OpenPlayPdfModal, Pagination } from "../ui";
import type { MabarSession } from "../types";
import { useI18n } from "../i18n";

const DEFAULT_PAGE_SIZE = 10;
const PAGE_SIZE_OPTIONS = [5, 8, 10, 20, 50];

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

export function MabarListPage() {
  const { t, lang } = useI18n();
  const [typeFilter, setTypeFilter] = useState("");
  const [periodFilter, setPeriodFilter] = useState("");
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [form, setForm] = useState({
    type: "PERIOD",
    period_id: "",
    date: today(),
    venue_description: "",
    court_cost: 90000,
    shuttle_pack_price: 125000,
    shuttle_units_per_pack: 12,
    shuttlecock_price: 3000,
  });
  const [error, setError] = useState("");
  const [pdfSession, setPdfSession] = useState<MabarSession | null>(null);
  const [showCreate, setShowCreate] = useState(false);

  // Paging and filters run on the API so each page is a bounded query.
  const list = useMabarListPageQuery({
    page: page + 1,
    pageSize,
    type: typeFilter,
    periodId: periodFilter,
  });
  const periods = usePeriodsQuery();
  const [create, createState] = useCreateMabarMutation();

  const pageRows = list.data?.items ?? [];
  const total = list.data?.total ?? 0;
  const pages = Math.max(1, list.data?.total_pages ?? 1);
  const safePage = Math.min(page, pages - 1);

  useEffect(() => {
    const data = list.data;
    if (!data) return;
    setPage((p) => Math.min(p, Math.max(0, data.total_pages - 1)));
  }, [list.data]);

  function changePageSize(size: number) {
    setPageSize(size);
    setPage(0);
  }

  const valid =
    !!form.date &&
    (form.type === "DAILY_EVENT" ? !!form.venue_description.trim() : !!form.period_id);

  // Per-session court share of a period: venue total split evenly, same rule
  // the backend uses when generating sessions. Auto-filled on creation so a
  // period session never starts at Rp0 court cost.
  function courtShare(periodId: string): number {
    const p = (periods.data ?? []).find((x) => x.id === periodId);
    if (!p) return 0;
    return Math.floor((p.venue_cost_total ?? 0) / Math.max(1, p.number_of_sessions || 1));
  }

  function pickPeriod(periodId: string) {
    const p = (periods.data ?? []).find((x) => x.id === periodId);
    setForm({
      ...form,
      period_id: periodId,
      court_cost: courtShare(periodId),
      shuttle_pack_price: p?.shuttle_pack_price ?? form.shuttle_pack_price,
      shuttle_units_per_pack: p?.shuttle_units_per_pack || form.shuttle_units_per_pack,
    });
  }

  function setPack(v: number) {
    setForm({ ...form, shuttle_pack_price: Math.max(0, v || 0) });
  }

  function setUnits(v: number) {
    setForm({ ...form, shuttle_units_per_pack: Math.max(1, v || 1) });
  }

  async function submit() {
    try {
      await create({
        type: form.type,
        period_id: form.type === "PERIOD" ? form.period_id || null : null,
        date: form.date,
        venue_description: form.type === "DAILY_EVENT" ? form.venue_description.trim() || null : null,
        court_cost: Number(form.court_cost) || 0,
        shuttlecock_price: form.type === "DAILY_EVENT" ? Number(form.shuttlecock_price) || 0 : 0,
        shuttle_pack_price: Number(form.shuttle_pack_price) || 0,
        shuttle_units_per_pack: Number(form.shuttle_units_per_pack) || 12,
      }).unwrap();
      setError("");
      setForm({ ...form, venue_description: "" });
    } catch (e) {
      setError(
        e instanceof ApiError && (e.code === "SESSION_EXISTS" || e.code === "SESSION_DATE_EXISTS")
          ? t("mabar.errorDuplicateSession")
          : e instanceof ApiError
            ? e.message
            : t("mabar.errorCreateSession"),
      );
    }
  }

  const todayIso = today();
  const nextSession = pageRows
    .filter((s) => s.date >= todayIso)
    .sort((a, b) => a.date.localeCompare(b.date))[0];
  const monthLabel = (iso: string) =>
    new Date(iso + "T00:00:00").toLocaleDateString(lang === "en" ? "en-US" : "id-ID", {
      month: "long",
      year: "numeric",
    });
  const dayParts = (iso: string) => {
    const d = new Date(iso + "T00:00:00");
    return {
      day: d.getDate(),
      monthYear: d
        .toLocaleDateString(lang === "en" ? "en-US" : "id-ID", { month: "short", year: "numeric" })
        .toUpperCase(),
      weekday: d.toLocaleDateString(lang === "en" ? "en-US" : "id-ID", { weekday: "long" }),
    };
  };

  return (
    <div className="mabar-list w-full min-w-0 space-y-4 overflow-x-clip">
      <header className="mabar-rise flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
            {t("mabar.pageTitle")}
          </h1>
          <p className="mt-1.5 max-w-xl text-sm text-ink-soft">{t("mabar.pageSubtitle")}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            aria-expanded={showCreate}
            className={`min-h-[48px] rounded-full px-5 text-[15px] font-bold shadow-card transition-all duration-200 active:scale-[0.98] ${
              showCreate
                ? "bg-pine-deep text-paper hover:brightness-110"
                : "bg-lime text-pine-deep hover:brightness-105"
            }`}
          >
            {showCreate ? "✕ " : "+ "}
            {t("mabar.btnCreateSession")}
          </button>
        {nextSession && (
          <div className="rounded-2xl bg-pine-deep px-4 py-2.5 text-paper shadow-card">
            <div className="text-xs font-bold uppercase tracking-widest text-lime">
              {t("mabar.nextSession")}
            </div>
            <div className="mt-0.5 text-base font-bold">
              {dayParts(nextSession.date).weekday}, {dateId(nextSession.date, lang)}
              {nextSession.start_time ? ` · ${nextSession.start_time.slice(0, 5)}` : ""}
            </div>
          </div>
        )}
        </div>
      </header>

      <div
        className={`grid w-full min-w-0 items-start gap-5 transition-all duration-500 ${
          showCreate ? "lg:grid-cols-[340px_minmax(0,1fr)]" : "lg:grid-cols-[minmax(0,1fr)]"
        }`}
      >
        {/* Schedule form: dark pine panel, hidden until Create is clicked */}
        {showCreate && (
        <section
          aria-label="New session"
          className="mabar-create-in mabar-dark-panel min-w-0 rounded-3xl bg-pine-deep p-5 text-paper shadow-card lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto"
        >
          <div className="text-xs font-bold uppercase tracking-widest text-lime">
            {t("mabar.newSession")}
          </div>
          <h2 className="mt-1 text-xl font-extrabold">{t("mabar.scheduleTitle")}</h2>
          <div className="mt-2.5 h-1 w-12 rounded-full bg-lime" />

          <div className="mt-4 space-y-3.5">
            <div>
              <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-paper/70">
                {t("mabar.fieldSessionType")}
              </div>
              <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label={t("mabar.fieldSessionType")}>
                {([
                  ["PERIOD", t("mabar.filterPeriod"), t("mabar.typePeriodSub")],
                  ["DAILY_EVENT", t("mabar.filterDaily"), t("mabar.typeDailySub")],
                ] as const).map(([value, label, sub]) => {
                  const active = form.type === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setForm({ ...form, type: value })}
                      className={`min-h-[54px] rounded-2xl px-3.5 py-2.5 text-left transition-all duration-200 active:scale-[0.98] ${
                        active
                          ? "bg-lime text-pine-deep shadow-card"
                          : "bg-white/10 text-paper hover:bg-white/15"
                      }`}
                    >
                      <span className="block text-[15px] font-bold leading-tight">{label}</span>
                      <span className={`mt-0.5 block text-xs ${active ? "text-pine" : "text-paper/70"}`}>
                        {sub}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div key={form.type} className="mabar-panel-in space-y-3.5">
              {form.type === "PERIOD" ? (
                <>
                  <Field
                    label={t("mabar.fieldPeriod")}
                    error={!form.period_id && error ? t("mabar.errorPeriodRequired") : undefined}
                  >
                    <select id="period" className="w-full" value={form.period_id} onChange={(e) => pickPeriod(e.target.value)}>
                      <option value="">{t("mabar.selectPeriodPlaceholder")}</option>
                      {(periods.data ?? []).filter((p) => p.status !== "COMPLETED").map((p) => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>
                  </Field>
                  <Field label={t("mabar.fieldCourtCostPeriod")} hint={t("mabar.hintCourtCostPeriod")}>
                    <MoneyInput id="court-cost-period" value={form.court_cost} onChange={(n) => setForm({ ...form, court_cost: n })} />
                  </Field>
                </>
              ) : (
                <>
                  <Field
                    label={t("mabar.fieldVenueDescription")}
                    hint={t("mabar.hintVenueDescription")}
                    error={!form.venue_description.trim() && error ? t("mabar.errorVenueRequired") : undefined}
                  >
                    <input
                      id="venue-description"
                      className="w-full"
                      value={form.venue_description}
                      onChange={(e) => setForm({ ...form, venue_description: e.target.value })}
                    />
                  </Field>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Field label={t("mabar.fieldCourtCostDaily")} hint={t("mabar.hintCourtCostDaily")}>
                      <MoneyInput id="court-cost" value={form.court_cost} onChange={(n) => setForm({ ...form, court_cost: n })} />
                    </Field>
                    <Field label={t("mabar.fieldUnitsPack")} hint={t("mabar.hintUnitsPack")}>
                      <input id="units-pack" type="number" min={1} className="w-full" value={form.shuttle_units_per_pack} onChange={(e) => setUnits(Number(e.target.value))} />
                    </Field>
                  </div>
                  <Field label={t("mabar.fieldShuttlePackPrice")} hint={t("mabar.hintShuttlePackPrice")}>
                    <MoneyInput id="pack-price" value={form.shuttle_pack_price} onChange={(n) => setPack(n)} />
                  </Field>
                  <Field
                    label={t("mabar.fieldShuttlePrice")}
                    hint={`${t("mabar.hintShuttlePriceCalc")} ${Math.round(form.shuttle_pack_price / Math.max(1, form.shuttle_units_per_pack)).toLocaleString("id-ID")}.`}
                  >
                    <MoneyInput id="kok-price" value={form.shuttlecock_price} onChange={(n) => setForm({ ...form, shuttlecock_price: n })} />
                  </Field>
                  <p className="text-xs leading-relaxed text-paper/70">{t("mabar.courtCostSplitNote")}</p>
                </>
              )}

              <Field label={t("mabar.fieldDate")}>
                <input id="date" type="date" className="w-full" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
              </Field>
            </div>

            {error && <p role="alert" className="text-sm font-semibold text-red-300">{error}</p>}

            <button
              type="button"
              disabled={!valid || createState.isLoading}
              onClick={submit}
              className={`min-h-[50px] w-full rounded-2xl text-base font-bold transition-all duration-200 ${
                valid && !createState.isLoading
                  ? "bg-lime text-pine-deep shadow-card hover:brightness-105 active:scale-[0.99]"
                  : "cursor-not-allowed bg-white/15 text-paper/60"
              }`}
            >
              {createState.isLoading ? t("mabar.btnCreating") : t("mabar.btnCreateSession")}
            </button>
            {!valid && (
              <p className="text-center text-[13px] text-paper/70">
                {form.type === "PERIOD" ? t("mabar.hintSelectPeriod") : t("mabar.hintFillVenue")}
              </p>
            )}
          </div>
        </section>
        )}

        {/* Sessions list */}
        <section aria-label="Session list" className="mabar-rise mabar-delay-2 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-base font-bold text-ink">
              {t("mabar.sessionsCount", { total })}
            </div>
            <div className="flex flex-wrap gap-2.5">
              <select
                aria-label={t("mabar.filterPeriodLabel")}
                className="min-h-[44px] rounded-xl border border-line bg-white px-3.5 text-sm font-semibold text-ink shadow-2xs focus:border-pine"
                value={periodFilter}
                onChange={(e) => {
                  setPeriodFilter(e.target.value);
                  setPage(0);
                }}
              >
                <option value="">{t("mabar.filterAllPeriods")}</option>
                {(periods.data ?? []).map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
              <select
                aria-label={t("mabar.filterTypeLabel")}
                className="min-h-[44px] rounded-xl border border-line bg-white px-3.5 text-sm font-semibold text-ink shadow-2xs focus:border-pine"
                value={typeFilter}
                onChange={(e) => {
                  setTypeFilter(e.target.value);
                  setPage(0);
                }}
              >
                <option value="">{t("mabar.filterAll")}</option>
                <option value="PERIOD">{t("mabar.filterPeriod")}</option>
                <option value="DAILY_EVENT">{t("mabar.filterDaily")}</option>
              </select>
            </div>
          </div>

          <div className="mt-3 min-w-0">
            {list.isFetching && !list.data ? (
              <Loading />
            ) : list.isError ? (
              <ErrorBox message={t("mabar.errorLoadSessions")} onRetry={() => list.refetch()} />
            ) : total === 0 ? (
              <Empty text={t("mabar.emptySessions")} />
            ) : (
              <>
                <div key={`${safePage}-${typeFilter}-${periodFilter}`} className="space-y-2.5">
                  {pageRows.map((s, i) => {
                    const parts = dayParts(s.date);
                    const isNext = nextSession?.id === s.id;
                    const showMonth =
                      i === 0 || monthLabel(pageRows[i - 1].date) !== monthLabel(s.date);
                    return (
                      <div key={s.id}>
                        {showMonth && (
                          <div className="mb-2 mt-4 flex items-center gap-4 first:mt-0">
                            <span className="text-[13px] font-bold uppercase tracking-widest text-pine">
                              {monthLabel(s.date)}
                            </span>
                            <span className="relative h-0.5 flex-1 rounded bg-lime">
                              <span className="absolute left-1/2 top-1/2 h-4 w-0.5 -translate-x-1/2 -translate-y-1/2 rounded bg-lime" />
                            </span>
                          </div>
                        )}
                        <article
                          className={`mabar-row flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2.5 rounded-2xl border p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card sm:flex-nowrap sm:p-4 ${
                            isNext
                              ? "mabar-next border-transparent bg-lime text-pine-deep"
                              : "border-line bg-white text-ink"
                          }`}
                          style={{ animationDelay: `${Math.min(i, 8) * 0.06}s` }}
                        >
                          <div className="w-[62px] shrink-0">
                            <div className="text-4xl font-extrabold leading-none tracking-tight">
                              {parts.day}
                            </div>
                            <div
                              className={`mt-1 text-[11px] font-bold uppercase tracking-wide ${
                                isNext ? "text-pine" : "text-ink-soft"
                              }`}
                            >
                              {parts.monthYear}
                            </div>
                          </div>
                          <div
                            className={`hidden w-0.5 self-stretch rounded sm:block ${
                              isNext ? "bg-pine/40" : "bg-line"
                            }`}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-base font-bold">
                              {parts.weekday}
                              {s.start_time ? ` · ${s.start_time.slice(0, 5)}` : ""}
                            </div>
                            <div className={`truncate text-sm ${isNext ? "text-pine" : "text-ink-soft"}`}>
                              {s.period_name ?? s.venue_description ?? s.venue_name ?? "—"}
                            </div>
                            <div
                              className={`mt-0.5 text-[11px] font-bold uppercase tracking-widest ${
                                isNext ? "text-pine-deep" : "text-ink-soft"
                              }`}
                            >
                              {s.type === "PERIOD" ? t("mabar.filterPeriod") : t("mabar.filterDaily")}
                              {isNext ? ` · ${t("mabar.nextSession")}` : ""}
                            </div>
                          </div>
                          <div className="flex w-full shrink-0 items-center gap-2.5 sm:w-auto">
                            <button
                              type="button"
                              onClick={() => setPdfSession(s)}
                              title={t("mabar.btnPreviewPdf")}
                              className={`min-h-[44px] rounded-full px-4 text-sm font-bold transition-all active:scale-[0.98] ${
                                isNext
                                  ? "bg-white text-pine hover:brightness-95"
                                  : "border border-line bg-paper text-pine hover:bg-court"
                              }`}
                            >
                              {t("mabar.btnPdfShort")}
                            </button>
                            <Link
                              to={`/mabar/${s.id}`}
                              className={`flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-full px-4 text-sm font-bold text-paper transition-all hover:brightness-110 active:scale-[0.98] sm:flex-none ${
                                isNext ? "bg-pine-deep" : "bg-pine"
                              }`}
                            >
                              <span>{t("mabar.btnOpenSession")}</span>
                              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
                                <path d="M5 12h14M12 5l7 7-7 7" />
                              </svg>
                            </Link>
                          </div>
                        </article>
                      </div>
                    );
                  })}
                </div>

                {total > 0 && (
                  <div className="mt-5 overflow-hidden rounded-2xl border border-line bg-white">
                    <Pagination
                      page={safePage}
                      pages={pages}
                      onPageChange={setPage}
                      disabled={list.isFetching}
                      summary={t("mabar.pageOf", { page: safePage + 1, pages, total })}
                      prevLabel={t("mabar.prev")}
                      nextLabel={t("mabar.next")}
                      navLabel={t("mabar.pagesLabel")}
                      pageAriaLabel={(n) => t("mabar.pageAria", { n })}
                      pageSize={pageSize}
                      pageSizeOptions={PAGE_SIZE_OPTIONS}
                      onPageSizeChange={changePageSize}
                      pageSizeLabel={t("mabar.pageSizeLabel")}
                      jumpLabel={t("mabar.jumpToPage")}
                      goLabel={t("mabar.goToPage")}
                    />
                  </div>
                )}
              </>
            )}
          </div>
        </section>
      </div>
      <OpenPlayPdfModal
        open={!!pdfSession}
        session={pdfSession}
        onClose={() => setPdfSession(null)}
      />
    </div>
  );
}

export { MabarDetailPage } from "./MabarDetail";
