import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useI18n } from "../../../i18n";

export interface PickerPlayer {
  player_id: string;
  name: string;
  grade: string | null;
  gender?: string | null;
  // Times played in the current event, when the caller has it. Only used
  // when showPlayedFilter is on.
  played?: number;
  // True while the player is on court in a live match. Only used when
  // showNotPlayingFilter is on.
  playing?: boolean;
}

interface PlayerPickerProps {
  id?: string;
  value: string;
  onChange: (playerId: string) => void;
  pool: PickerPlayer[];
  placeholder?: string;
  allowClear?: boolean;
  clearLabel?: string;
  // Show played-count chips (0x, 1x, …) above the list so a manual card can
  // be balanced by picking from one play-count level at a time.
  showPlayedFilter?: boolean;
  // Show an on/off filter that hides players currently on court in a live
  // match, so manual cards skip busy players by default.
  showNotPlayingFilter?: boolean;
  // "editorial" is the Stitch attendance search: pill trigger, full-width
  // inline dropdown with avatar initials, grade chips and a search field.
  variant?: "default" | "editorial";
  // Trailing action rendered beside the editorial trigger, inside the same
  // width as the dropdown (the attendance Add button).
  action?: ReactNode;
}

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

// Searchable player picker: replaces native <select> so a big roster stays
// usable. Button shows the pick; expanding reveals a search box plus a
// scrollable list. Inline expansion (no floating overlay) so it never gets
// clipped inside modals.
export function PlayerPicker(props: PlayerPickerProps) {
  if (props.variant === "editorial") return <EditorialPlayerPicker {...props} />;
  return <DefaultPlayerPicker {...props} />;
}

function DefaultPlayerPicker({
  id,
  value,
  onChange,
  pool,
  placeholder,
  allowClear,
  clearLabel,
  showPlayedFilter,
  showNotPlayingFilter,
}: PlayerPickerProps) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [playedFilter, setPlayedFilter] = useState<number | "ALL">("ALL");
  const [notPlayingOnly, setNotPlayingOnly] = useState(true);
  const selected = pool.find((p) => p.player_id === value);
  const playedValues = useMemo(() => {
    const seen = new Set<number>();
    for (const p of pool) seen.add(p.played ?? 0);
    return [...seen].sort((a, b) => a - b);
  }, [pool]);
  const notPlayingCount = useMemo(() => pool.filter((p) => !p.playing).length, [pool]);
  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    let list = [...pool].sort((a, b) => a.name.localeCompare(b.name));
    if (showNotPlayingFilter && notPlayingOnly) {
      list = list.filter((p) => !p.playing);
    }
    if (showPlayedFilter && playedFilter !== "ALL") {
      list = list.filter((p) => (p.played ?? 0) === playedFilter);
    }
    if (!query) return list;
    return list.filter((p) => p.name.toLowerCase().includes(query));
  }, [pool, q, showPlayedFilter, showNotPlayingFilter, notPlayingOnly, playedFilter]);

  function pick(pid: string) {
    onChange(pid);
    setOpen(false);
    setQ("");
    setPlayedFilter("ALL");
    setNotPlayingOnly(true);
  }

  const sub = (p: PickerPlayer) => `${p.grade ? ` (${p.grade})` : ""}${p.gender ? ` [${p.gender}]` : ""}`;
  return (
    <div>
      <button
        type="button"
        id={id}
        onClick={() => {
          if (open) {
            setQ("");
            setPlayedFilter("ALL");
            setNotPlayingOnly(true);
          }
          setOpen((o) => !o);
        }}
        className="flex w-full items-center justify-between gap-2 rounded-lg border border-line bg-white px-3 py-2 text-sm focus:border-pine focus:outline-hidden"
      >
        <span className={`truncate ${selected ? "font-semibold text-ink" : "text-ink-faint"}`}>
          {selected
            ? `${selected.name}${sub(selected)}${showPlayedFilter && typeof selected.played === "number" ? ` · ${selected.played}x` : ""}`
            : (placeholder ?? t("matchmaker.playerPickPlaceholder"))}
        </span>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={`h-3.5 w-3.5 shrink-0 text-ink-faint transition-transform ${open ? "rotate-180" : ""}`}>
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      {open && (
        <div className="mt-1 overflow-hidden rounded-lg border border-line bg-white shadow-card">
          <div className="border-b border-line/60 p-1.5">
            <input
              autoFocus
              className="w-full rounded-md border border-line px-2.5 py-1.5 text-xs focus:border-pine focus:outline-hidden"
              placeholder={t("matchmaker.customSearchPlaceholder")}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }}
            />
            {showPlayedFilter && playedValues.length > 1 && (
              <div className="mt-1.5 flex flex-wrap gap-1" role="group" aria-label={t("matchmaker.filterByPlayed")}>
                {(["ALL", ...playedValues] as const).map((v) => {
                  const count = v === "ALL" ? pool.length : pool.filter((p) => (p.played ?? 0) === v).length;
                  const active = playedFilter === v;
                  return (
                    <button
                      key={String(v)}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setPlayedFilter(v)}
                      className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold transition-colors ${
                        active ? "bg-pine text-white" : "border border-line bg-white text-ink-soft hover:bg-court/60"
                      }`}
                    >
                      {v === "ALL" ? t("common.all") : `${v}x`} ({count})
                    </button>
                  );
                })}
              </div>
            )}
            {showNotPlayingFilter && (
              <button
                type="button"
                role="switch"
                aria-checked={notPlayingOnly}
                onClick={() => setNotPlayingOnly((v) => !v)}
                className="mt-1.5 flex w-full items-center justify-between gap-2 rounded-md border border-line bg-white px-2 py-1 text-left text-[10px] font-extrabold text-ink-soft transition-colors hover:bg-court/40 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-pine"
              >
                <span>{t("matchmaker.filterNotPlaying")} ({notPlayingCount})</span>
                <span
                  className={`relative inline-flex h-3.5 w-6 shrink-0 items-center rounded-full transition-colors ${notPlayingOnly ? "bg-pine" : "bg-slate-300"}`}
                  aria-hidden="true"
                >
                  <span
                    className={`h-2.5 w-2.5 rounded-full bg-white transition-transform ${notPlayingOnly ? "translate-x-3" : "translate-x-0.5"}`}
                  />
                </span>
              </button>
            )}
          </div>
          <div className="max-h-44 overflow-y-auto p-1">
            {allowClear && value && (
              <button
                type="button"
                onClick={() => pick("")}
                className="block w-full rounded-md px-2.5 py-1.5 text-left text-xs font-bold text-red-700 hover:bg-red-50"
              >
                ✕ {clearLabel ?? t("matchmaker.manualCardNoReferee")}
              </button>
            )}
            {filtered.length === 0 ? (
              <p className="p-2 text-center text-xs text-ink-faint">{t("matchmaker.noMatchingPlayers")}</p>
            ) : (
              filtered.map((p) => (
                <button
                  key={p.player_id}
                  type="button"
                  onClick={() => pick(p.player_id)}
                  className={`flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-xs hover:bg-court/60 ${p.player_id === value ? "bg-court/60 font-extrabold text-pine" : "text-ink"}`}
                >
                  <span className="truncate">{p.name}{sub(p)}</span>
                  <span className="flex shrink-0 items-center gap-1.5">
                    {showPlayedFilter && typeof p.played === "number" && (
                      <span className="rounded-full bg-court px-1.5 py-px text-[10px] font-black text-pine">{p.played}x</span>
                    )}
                    {p.player_id === value && <span aria-hidden>✓</span>}
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function EditorialPlayerPicker({
  id,
  value,
  onChange,
  pool,
  placeholder,
  action,
}: PlayerPickerProps) {
  const { t } = useI18n();
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const rawId = useId().replace(/:/g, "");
  const listId = `${rawId}-list`;

  const selected = pool.find((p) => p.player_id === value);
  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    const list = [...pool].sort((a, b) => a.name.localeCompare(b.name));
    if (!query) return list;
    return list.filter((p) => p.name.toLowerCase().includes(query));
  }, [pool, q]);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => searchRef.current?.focus(), 40);
    return () => window.clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [q]);

  useEffect(() => {
    if (!open) return;
    function handlePointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) closePicker();
    }
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const active = filtered[activeIndex];
    if (!active) return;
    document.getElementById(`${listId}-opt-${active.player_id}`)?.scrollIntoView({ block: "nearest" });
  }, [activeIndex, filtered, listId, open]);

  function closePicker(restoreFocus = false) {
    setOpen(false);
    setQ("");
    setActiveIndex(0);
    if (restoreFocus) triggerRef.current?.focus();
  }

  function pick(pid: string) {
    onChange(pid);
    closePicker(true);
  }

  function toggleOpen() {
    if (open) closePicker();
    else setOpen(true);
  }

  function handleSearchKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      closePicker(true);
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((index) => (filtered.length === 0 ? 0 : Math.min(filtered.length - 1, index + 1)));
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) => Math.max(0, index - 1));
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      const active = filtered[activeIndex];
      if (active) pick(active.player_id);
    }
  }

  const display = selected
    ? `${selected.name}${selected.grade ? ` (${selected.grade})` : ""}`
    : (placeholder ?? t("matchmaker.playerPickPlaceholder"));
  const activePlayer = filtered[activeIndex];

  return (
    <div ref={rootRef} className="relative">
      <div className="flex items-center gap-2 sm:gap-3">
        <div className="relative min-w-0 flex-1">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="pointer-events-none absolute left-4 top-1/2 z-10 h-[18px] w-[18px] -translate-y-1/2 text-[var(--opd-ink-soft)]"
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" x2="16.65" y1="21" y2="16.65" />
          </svg>
          <button
            ref={triggerRef}
            id={id}
            type="button"
            aria-haspopup="listbox"
            aria-expanded={open}
            aria-controls={open ? listId : undefined}
            onClick={toggleOpen}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown" && !open) {
                event.preventDefault();
                setOpen(true);
              } else if (event.key === "Escape" && open) {
                closePicker();
              }
            }}
            className="flex h-11 w-full items-center justify-between gap-2 rounded-full bg-[var(--opd-low)] pl-11 pr-3 text-left text-sm leading-5 text-[var(--opd-ink)] transition-colors hover:bg-[var(--opd-container)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--opd-primary-container)] sm:h-10 sm:pr-4"
          >
            <span className={`truncate ${selected ? "font-medium" : "text-[var(--opd-ink-soft)]"}`}>{display}</span>
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={`h-4 w-4 shrink-0 text-[var(--opd-ink-soft)] transition-transform duration-200 motion-reduce:transition-none ${open ? "rotate-180" : ""}`}
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>
        </div>
        {action}
      </div>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="editorial-picker-dropdown"
            initial={reduce ? false : { height: 0, opacity: 0 }}
            animate={reduce ? undefined : { height: "auto", opacity: 1 }}
            exit={
              reduce
                ? undefined
                : { height: 0, opacity: 0, transition: { duration: 0.16, ease: EASE_OUT } }
            }
            transition={
              reduce
                ? undefined
                : {
                    height: { type: "spring", stiffness: 420, damping: 34, mass: 0.8 },
                    opacity: { duration: 0.16, ease: EASE_OUT },
                  }
            }
            className="overflow-hidden"
          >
            <div className="opd-dropdown mt-2 rounded-2xl bg-[var(--opd-card)] p-3">
              <input
                ref={searchRef}
                type="text"
                role="combobox"
                aria-label={t("matchmaker.customSearchPlaceholder")}
                aria-expanded="true"
                aria-controls={listId}
                aria-activedescendant={activePlayer ? `${listId}-opt-${activePlayer.player_id}` : undefined}
                aria-autocomplete="list"
                placeholder={t("matchmaker.customSearchPlaceholder")}
                value={q}
                onChange={(event) => setQ(event.target.value)}
                onKeyDown={handleSearchKeyDown}
                className="h-11 w-full px-4 text-sm sm:h-9"
              />
              <div
                id={listId}
                role="listbox"
                aria-label={t("matchmaker.playerPickPlaceholder")}
                className="mt-1 max-h-72 overflow-y-auto"
              >
                {filtered.length === 0 ? (
                  <p className="px-3 py-6 text-center text-sm leading-5 text-[var(--opd-ink-soft)]">
                    {t("matchmaker.noMatchingPlayers")}
                  </p>
                ) : (
                  <div className="divide-y divide-black/5">
                    {filtered.map((p, index) => {
                      const active = index === activeIndex;
                      const initial = p.name.trim().charAt(0).toUpperCase() || "?";
                      return (
                        <motion.button
                          key={p.player_id}
                          id={`${listId}-opt-${p.player_id}`}
                          type="button"
                          role="option"
                          aria-selected={p.player_id === value}
                          tabIndex={-1}
                          onMouseEnter={() => setActiveIndex(index)}
                          onClick={() => pick(p.player_id)}
                          initial={reduce ? false : { opacity: 0, y: 6 }}
                          animate={reduce ? undefined : { opacity: 1, y: 0 }}
                          transition={
                            reduce
                              ? undefined
                              : { duration: 0.2, ease: EASE_OUT, delay: Math.min(0.24, 0.02 + index * 0.025) }
                          }
                          className={`flex min-h-[44px] w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition-colors sm:min-h-0 ${
                            active ? "bg-[var(--opd-mint)]" : "hover:bg-[var(--opd-mint-hover)]"
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-3">
                            <span
                              aria-hidden="true"
                              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold leading-none ${
                                active
                                  ? "bg-[var(--opd-primary-container)] text-white"
                                  : "bg-[var(--opd-high)] text-[var(--opd-primary)]"
                              }`}
                            >
                              {initial}
                            </span>
                            <span className={`truncate text-sm leading-5 text-[var(--opd-ink)] ${active ? "font-medium" : ""}`}>
                              {p.name}
                            </span>
                          </span>
                          {p.grade && (
                            <span
                              className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold leading-[14px] tabular-nums ${
                                active
                                  ? "bg-[var(--opd-card)] text-[var(--opd-primary)]"
                                  : "bg-[var(--opd-container)] text-[var(--opd-ink-soft)]"
                              }`}
                            >
                              {p.grade}
                            </span>
                          )}
                        </motion.button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
