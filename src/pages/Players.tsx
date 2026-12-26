import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  useDeletePlayerMutation,
  useCreatePlayerMutation,
  usePlayersQuery,
  useUpdatePlayerMutation,
} from "../store/services";
import { ApiError } from "../store/baseApi";
import { useI18n } from "../i18n";
import { Badge, ConfirmModal, Empty, ErrorBox, Field, GenderChip, GradeChip, Loading, Pagination } from "../ui";
import type { Player } from "../types";
import { GRADES } from "../types";

export function PlayersPage() {
  const { t } = useI18n();
  const [q, setQ] = useState("");
  const [fStatus, setFStatus] = useState("");
  const [fGrade, setFGrade] = useState("");
  const [fGender, setFGender] = useState("");
  const [form, setForm] = useState({ name: "", phone: "", notes: "", grade: "", gender: "" });
  const [formError, setFormError] = useState("");
  const [pendingDelete, setPendingDelete] = useState<Player | null>(null);
  const [actionError, setActionError] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const [perPageOpen, setPerPageOpen] = useState(false);
  const listTopRef = useRef<HTMLDivElement>(null);
  const list = usePlayersQuery({ q, status: fStatus || undefined, grade: fGrade || undefined, gender: fGender || undefined });
  const [create, createState] = useCreatePlayerMutation();
  const [removePlayer, removeState] = useDeletePlayerMutation();

  async function confirmDelete() {
    if (!pendingDelete) return;
    try {
      await removePlayer(pendingDelete.id).unwrap();
      setPendingDelete(null);
      setActionError("");
    } catch (e) {
      setPendingDelete(null);
      setActionError(e instanceof ApiError ? e.message : t("players.errorDelete"));
    }
  }

  async function submit() {
    try {
      await create({
        name: form.name.trim(),
        phone: form.phone.trim() || null,
        notes: form.notes.trim() || null,
        grade: form.grade || null,
        gender: form.gender || null,
      }).unwrap();
      setForm({ name: "", phone: "", notes: "", grade: "", gender: "" });
      setFormError("");
    } catch (e) {
      setFormError(e instanceof ApiError ? e.message : t("players.errorSave"));
    }
  }

  const playersList = Array.isArray(list.data) ? list.data : [];
  const valid = !!form.name.trim();
  const pages = Math.max(1, Math.ceil(playersList.length / pageSize));
  const safePage = Math.min(page, pages - 1);
  const pageRows = playersList.slice(safePage * pageSize, safePage * pageSize + pageSize);

  useEffect(() => { setPage(0); }, [q, fStatus, fGrade, fGender, pageSize]);
  useEffect(() => { setPage((p) => Math.min(p, pages - 1)); }, [pages]);

  function goPage(next: number) {
    setPage(next);
    listTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const paginationBar = (sticky: boolean) => (
    <div
      className={
        sticky
          ? "sticky bottom-3 z-20 mt-4 hidden overflow-hidden rounded-3xl border border-line bg-white/95 shadow-card backdrop-blur sm:block"
          : "mt-3 hidden overflow-hidden rounded-2xl border border-line bg-white sm:block"
      }
    >
      <Pagination
        page={safePage}
        pages={pages}
        onPageChange={goPage}
        summary={t("players.pageOf", {
          from: playersList.length === 0 ? 0 : safePage * pageSize + 1,
          to: Math.min(playersList.length, safePage * pageSize + pageSize),
          total: playersList.length,
        })}
        prevLabel={t("mabar.prev")}
        nextLabel={t("mabar.next")}
        navLabel={t("players.pagesLabel")}
        pageAriaLabel={(n) => t("mabar.pageAria", { n })}
        pageSize={pageSize}
        pageSizeOptions={[10, 20, 50, 100]}
        onPageSizeChange={setPageSize}
        pageSizeLabel={t("mabar.pageSizeLabel")}
        jumpLabel={t("mabar.jumpToPage")}
        goLabel={t("mabar.goToPage")}
      />
    </div>
  );

  const mobilePagination = (
    <div className="sticky bottom-3 z-20 mt-4 rounded-full border border-line bg-pine-deep/95 px-2 py-2 text-paper shadow-card backdrop-blur sm:hidden">
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={safePage === 0}
          onClick={() => goPage(Math.max(0, safePage - 1))}
          aria-label={t("mabar.prev")}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/10 text-lg font-bold transition active:scale-95 disabled:opacity-35"
        >
          ‹
        </button>
        <div className="min-w-0 flex-1 text-center">
          <div className="text-sm font-extrabold leading-tight">
            {safePage + 1} / {pages}
          </div>
          <div className="truncate text-[11px] leading-tight text-paper/70">
            {playersList.length === 0 ? 0 : safePage * pageSize + 1}–
            {Math.min(playersList.length, safePage * pageSize + pageSize)} · {playersList.length}
          </div>
        </div>
        <div className="relative shrink-0">
          <button
            type="button"
            aria-label={t("mabar.pageSizeLabel")}
            aria-expanded={perPageOpen}
            onClick={() => setPerPageOpen((v) => !v)}
            className="flex h-11 items-center gap-1 rounded-full bg-white/10 px-3 text-sm font-bold text-paper transition active:scale-95"
          >
            {pageSize}/page
            <span aria-hidden className={`text-[10px] transition-transform ${perPageOpen ? "rotate-180" : ""}`}>▾</span>
          </button>
          <AnimatePresence>
            {perPageOpen && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.96 }}
                transition={{ type: "spring", stiffness: 380, damping: 26 }}
                className="absolute bottom-full left-1/2 z-30 mb-2 w-32 -translate-x-1/2 overflow-hidden rounded-2xl border border-line bg-white p-1.5 shadow-card"
              >
                {[10, 20, 50, 100].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => {
                      setPageSize(n);
                      setPerPageOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-bold transition ${
                      n === pageSize ? "bg-pine text-lime" : "text-ink hover:bg-court/60"
                    }`}
                  >
                    {n}/page
                    {n === pageSize && <span aria-hidden>✓</span>}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <form
          className="flex shrink-0 items-center gap-1"
          onSubmit={(e) => {
            e.preventDefault();
            const input = e.currentTarget.elements.namedItem("jump") as HTMLInputElement;
            const n = Number(input.value);
            if (Number.isInteger(n) && n >= 1 && n <= pages) goPage(n - 1);
            input.value = "";
          }}
        >
          <input
            name="jump"
            aria-label={t("mabar.jumpToPage")}
            inputMode="numeric"
            placeholder="Go"
            className="h-11 w-14 rounded-full border-0 bg-white/10 px-2 text-center text-sm font-bold text-paper placeholder:text-paper/60"
          />
        </form>
        <button
          type="button"
          disabled={safePage + 1 >= pages}
          onClick={() => goPage(safePage + 1)}
          aria-label={t("mabar.next")}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-lime text-lg font-bold text-pine-deep transition active:scale-95 disabled:opacity-35"
        >
          ›
        </button>
      </div>
    </div>
  );

  return (
    <div className="mabar-list w-full min-w-0 space-y-4 overflow-x-clip">
      <header className="mabar-rise flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
            {t("players.pageTitle")}
          </h1>
          <p className="mt-1.5 max-w-xl text-sm text-ink-soft">
            {t("players.pageSubtitle", { count: playersList.length })}
          </p>
        </div>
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
          {t("players.newPlayer")}
        </button>
      </header>

      <div
        className={`grid w-full min-w-0 items-start gap-5 transition-all duration-500 ${
          showCreate ? "lg:grid-cols-[340px_minmax(0,1fr)]" : "lg:grid-cols-[minmax(0,1fr)]"
        }`}
      >
        <AnimatePresence initial={false}>
        {showCreate && (
          <motion.section
            initial={{ opacity: 0, x: -28, scale: 0.98 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: -20, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 260, damping: 26 }}
            aria-label={t("players.newPlayer")}
            className="mabar-dark-panel min-w-0 rounded-3xl bg-pine-deep p-5 text-paper shadow-card lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto"
          >
            <div className="text-xs font-bold uppercase tracking-widest text-lime">
              {t("players.newPlayer")}
            </div>
            <h2 className="mt-1 text-xl font-extrabold">{t("players.newPlayer")}</h2>
            <div className="mt-2.5 h-1 w-12 rounded-full bg-lime" />
            <div className="mt-4 space-y-3.5">
              <Field label={t("players.nameLabel")} error={!form.name.trim() && formError ? t("players.nameRequired") : undefined}>
                <input
                  id="nama"
                  className="w-full"
                  placeholder={t("players.nameLabel")}
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </Field>
              <Field label={t("players.phoneLabel")} hint={t("players.phoneHint")}>
                <input
                  id="whatsapp"
                  className="w-full"
                  placeholder="0812..."
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </Field>
              <Field label={t("players.notesLabel")} hint={t("players.notesHint")}>
                <input
                  id="catatan"
                  className="w-full"
                  placeholder={t("players.notesHint")}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                />
              </Field>
              <Field label={t("players.colGrade")} hint="A1–C3.">
                <select
                  id="grade"
                  className="w-full"
                  value={form.grade}
                  onChange={(e) => setForm({ ...form, grade: e.target.value })}
                >
                  <option value="">—</option>
                  {GRADES.map((g) => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
              </Field>
              <Field label={t("players.colGender")}>
                <select
                  id="gender"
                  className="w-full"
                  value={form.gender}
                  onChange={(e) => setForm({ ...form, gender: e.target.value })}
                >
                  <option value="">—</option>
                  <option value="L">♂ {t("players.genderMale")}</option>
                  <option value="P">♀ {t("players.genderFemale")}</option>
                </select>
              </Field>
              {formError && form.name.trim() && (
                <p role="alert" className="text-sm font-semibold text-red-300">{formError}</p>
              )}
              <button
                type="button"
                disabled={createState.isLoading || !valid}
                onClick={submit}
                className={`min-h-[50px] w-full rounded-2xl text-base font-bold transition-all duration-200 ${
                  valid && !createState.isLoading
                    ? "bg-lime text-pine-deep shadow-card hover:brightness-105 active:scale-[0.99]"
                    : "cursor-not-allowed bg-white/15 text-paper/60"
                }`}
              >
                {createState.isLoading ? t("players.btnSaving") : t("players.btnAddPlayer")}
              </button>
              {!valid && (
                <p className="text-center text-[13px] text-paper/70">{t("players.hintFillName")}</p>
              )}
            </div>
          </motion.section>
        )}
        </AnimatePresence>

        <section aria-label={t("players.pageTitle")} className="mabar-rise mabar-delay-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative min-w-[220px] flex-1 sm:max-w-sm">
              <label htmlFor="cari" className="sr-only">{t("players.searchPlaceholder")}</label>
              <input
                id="cari"
                className="min-h-[48px] w-full rounded-full border border-line bg-white pl-5 pr-4 text-[15px] shadow-2xs focus:border-pine"
                placeholder={t("players.searchPlaceholder")}
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
            <label className="sr-only" htmlFor="filter-status">{t("players.colStatus")}</label>
            <select
              id="filter-status"
              className="min-h-[46px] rounded-full border border-line bg-white px-4 text-sm font-semibold shadow-2xs focus:border-pine"
              value={fStatus}
              onChange={(e) => setFStatus(e.target.value)}
            >
              <option value="">{t("players.colStatus")}: {t("players.filterAll")}</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>
            <label className="sr-only" htmlFor="filter-grade">{t("players.colGrade")}</label>
            <select
              id="filter-grade"
              className="min-h-[46px] rounded-full border border-line bg-white px-4 text-sm font-semibold shadow-2xs focus:border-pine"
              value={fGrade}
              onChange={(e) => setFGrade(e.target.value)}
            >
              <option value="">{t("players.colGrade")}: {t("players.filterAll")}</option>
              <option value="none">{t("players.filterNoGrade")}</option>
              {GRADES.map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
            <label className="sr-only" htmlFor="filter-gender">{t("players.colGender")}</label>
            <select
              id="filter-gender"
              className="min-h-[46px] rounded-full border border-line bg-white px-4 text-sm font-semibold shadow-2xs focus:border-pine"
              value={fGender}
              onChange={(e) => setFGender(e.target.value)}
            >
              <option value="">{t("players.colGender")}: {t("players.filterAll")}</option>
              <option value="L">♂ {t("players.genderMale")}</option>
              <option value="P">♀ {t("players.genderFemale")}</option>
            </select>
          </div>

          <div ref={listTopRef} className="mt-4 scroll-mt-28 text-base font-bold text-ink">
            {t("players.playersCount", { count: playersList.length })}
          </div>
          {actionError && <p role="alert" className="mt-2 text-sm font-semibold text-red-700">{actionError}</p>}
          {playersList.length > 0 && paginationBar(false)}

          <div className="mt-3 min-w-0">
            {list.isFetching && !list.data ? (
              <Loading />
            ) : list.isError ? (
              <ErrorBox message={t("players.errorLoad")} onRetry={() => list.refetch()} />
            ) : playersList.length === 0 ? (
              <Empty text={q ? t("players.emptyMatching") : t("players.emptyNone")} />
            ) : (
              <div key={`${q}-${fStatus}-${fGrade}-${fGender}-${safePage}-${pageSize}`} className="space-y-2.5">
                {pageRows.map((p, i) => (
                  <PlayerCard
                    key={p.id}
                    index={safePage * pageSize + i + 1}
                    player={p}
                    onDelete={() => setPendingDelete(p)}
                  />
                ))}
              </div>
            )}
            {playersList.length > 0 && paginationBar(true)}
            {playersList.length > 0 && mobilePagination}
          </div>
        </section>
      </div>

      {pendingDelete && (
        <ConfirmModal
          title={t("players.deleteModalTitle", { name: pendingDelete.name })}
          body={<p>{t("players.deleteModalBody", { name: pendingDelete.name })}</p>}
          confirmLabel={t("players.btnConfirmDelete")}
          busy={removeState.isLoading}
          onConfirm={confirmDelete}
          onCancel={() => setPendingDelete(null)}
        />
      )}
    </div>
  );
}

function PlayerCard({ index, player, onDelete }: { index: number; player: Player; onDelete: () => void }) {
  const { t } = useI18n();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(player.name);
  const [phone, setPhone] = useState(player.phone ?? "");
  const [grade, setGrade] = useState(player.grade ?? "");
  const [gender, setGender] = useState(player.gender ?? "");
  const [error, setError] = useState("");
  const [update, updateState] = useUpdatePlayerMutation();

  async function save() {
    try {
      await update({
        id: player.id,
        name: name.trim(),
        phone: phone.trim() || null,
        notes: player.notes,
        grade: grade === (player.grade ?? "") ? undefined : grade || null,
        gender: gender === (player.gender ?? "") ? undefined : gender || null,
      }).unwrap();
      setEditing(false);
      setError("");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t("players.errorSave"));
    }
  }

  const initial = player.name.trim().slice(0, 1).toUpperCase();

  const reduceMotion = useReducedMotion();
  return (
    <motion.article
      layout={!reduceMotion}
      initial={reduceMotion ? false : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        delay: Math.min(index - 1, 8) * 0.05,
        type: "spring",
        stiffness: 320,
        damping: 28,
      }}
      whileHover={reduceMotion ? undefined : { y: -4, scale: 1.008 }}
      whileTap={reduceMotion ? undefined : { scale: 0.995 }}
      className="player-card group relative min-w-0 overflow-hidden rounded-2xl border border-line bg-white p-3.5 shadow-2xs hover:shadow-card sm:p-4"
    >
      <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-3">
        <span className="w-7 shrink-0 text-center text-sm font-bold tabular-nums text-ink-soft">
          {index}
        </span>
        <span className="flex h-11 w-11 shrink-0 items-center justify-center player-avatar rounded-full bg-pine text-base font-extrabold text-lime">
          {initial}
        </span>
        <div className="min-w-[140px] flex-1">
          <div className="player-name truncate text-base font-bold text-ink transition-colors duration-200">{player.name}</div>
          {player.phone ? (
            <a
              href={`https://wa.me/${player.phone.replace(/^0/, "62").replace(/[^0-9]/g, "")}`}
              target="_blank"
              rel="noreferrer"
              className="text-sm tabular-nums text-ink-soft hover:text-pine hover:underline"
            >
              {player.phone}
            </a>
          ) : (
            <span className="text-sm text-ink-soft">{t("players.waNone")}</span>
          )}
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {player.grade && <GradeChip grade={player.grade} />}
          {player.gender && <GenderChip gender={player.gender} />}
          <Badge status={player.status} />
        </div>
        <div className="flex w-full shrink-0 items-center gap-2.5 sm:w-auto">
          <button
            type="button"
            onClick={() => setEditing((v) => !v)}
            className="min-h-[44px] flex-1 rounded-full border border-line bg-paper px-4 text-sm font-bold text-pine transition-all hover:bg-court active:scale-[0.98] sm:flex-none"
          >
            {t("players.btnEdit")}
          </button>
          <button
            type="button"
            onClick={onDelete}
            className="min-h-[44px] flex-1 rounded-full bg-rose-50 px-4 text-sm font-bold text-rose-700 transition-all hover:bg-rose-100 active:scale-[0.98] sm:flex-none"
          >
            {t("players.btnDelete")}
          </button>
        </div>
      </div>

      {editing && (
        <div className="mabar-panel-in mt-4 space-y-3 border-t border-line pt-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Field label={t("players.colName")}>
              <input className="w-full" value={name} onChange={(e) => setName(e.target.value)} />
            </Field>
            <Field label={t("players.colPhone")}>
              <input className="w-full" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="08..." />
            </Field>
            <Field label={t("players.colGrade")}>
              <select className="w-full" value={grade} onChange={(e) => setGrade(e.target.value)}>
                <option value="">—</option>
                {GRADES.map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
            </Field>
            <Field label={t("players.colGender")}>
              <select className="w-full" value={gender} onChange={(e) => setGender(e.target.value)}>
                <option value="">—</option>
                <option value="L">♂ {t("players.genderMale")}</option>
                <option value="P">♀ {t("players.genderFemale")}</option>
              </select>
            </Field>
          </div>
          {error && <p role="alert" className="text-sm font-semibold text-red-700">{error}</p>}
          <div className="flex gap-2.5">
            <button
              type="button"
              disabled={updateState.isLoading || !name.trim()}
              onClick={save}
              className="min-h-[44px] rounded-full bg-pine px-5 text-sm font-bold text-paper transition-all hover:brightness-110 active:scale-[0.98] disabled:opacity-50"
            >
              {t("players.btnSave")}
            </button>
            <button
              type="button"
              onClick={() => {
                setEditing(false);
                setName(player.name);
                setPhone(player.phone ?? "");
                setGrade(player.grade ?? "");
                setGender(player.gender ?? "");
              }}
              className="min-h-[44px] rounded-full border border-line bg-white px-5 text-sm font-bold text-ink transition-all hover:bg-court active:scale-[0.98]"
            >
              {t("players.btnCancel")}
            </button>
          </div>
        </div>
      )}
    </motion.article>
  );
}
