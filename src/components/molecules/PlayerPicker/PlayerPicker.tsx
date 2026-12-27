import { useMemo, useState } from "react";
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

// Searchable player picker: replaces native <select> so a big roster stays
// usable. Button shows the pick; expanding reveals a search box plus a
// scrollable list. Inline expansion (no floating overlay) so it never gets
// clipped inside modals.
export function PlayerPicker({
  id,
  value,
  onChange,
  pool,
  placeholder,
  allowClear,
  clearLabel,
  showPlayedFilter,
  showNotPlayingFilter,
}: {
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
}) {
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
