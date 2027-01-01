import { useState, useMemo, useEffect, useRef, useId } from "react";
import { Link, useParams } from "react-router-dom";
import { useI18n } from "../i18n";
import {
  useMabarRegistrationInfoQuery,
  useRecordMabarViewMutation,
  useRegisterMabarMutation,
  useCancelMabarMutation,
  useMarkMabarAbsentMutation,
  useMabarListQuery,
} from "../store/services";
import type { MabarSession } from "../types";
import { toApiError } from "../store/baseApi";
import { buildMabarShareListTemplate, formatGmt7DateTime, statusClass, statusLabel, calculateCountdown } from "../format";
import { LanguageSwitcher } from "../components/atoms/LanguageSwitcher/LanguageSwitcher";
import { ConfirmModal, GenderChip, RichTextContent } from "../components";
import { smashSprite } from "../assets/smashMascot";
import { fixMabarIcon } from "../assets/fixMabarIcon";
import { joinSuccessIcon } from "../assets/joinSuccessIcon";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

// ─── Semantic SVG Icons ───────────────────────────────────────────────────────

function IconCalendar({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
    </svg>
  );
}

function IconClock({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}

function IconLocation({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  );
}

function IconCheck({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
    </svg>
  );
}

function IconAlert({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
    </svg>
  );
}

function IconEye({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  );
}

function IconArrowLeft({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
    </svg>
  );
}

function IconCopy({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
    </svg>
  );
}

function IconInfo({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 16v-4m0-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}

/* Shuttlecock mark: cork base with fanned feathers, drawn for this page. */
function IconShuttle({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 15.5 4 4.5M10 16.5 9.5 4M12.5 16.8 15 4.2M14.8 15.8 19.8 6" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M5.8 18.2a4.6 4.6 0 0 0 9.2 1.2l.4-2.6-9-1.6-.6 3z" />
    </svg>
  );
}

/* Badminton court lines for the hero: outer boundary, service lines, net. */
function CourtLines({ className = "" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 360 240"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      aria-hidden="true"
      focusable="false"
      preserveAspectRatio="xMidYMid slice"
    >
      <rect x="10" y="10" width="340" height="220" rx="4" />
      <line x1="10" y1="42" x2="350" y2="42" />
      <line x1="10" y1="198" x2="350" y2="198" />
      <line x1="180" y1="10" x2="180" y2="230" strokeDasharray="7 7" />
      <line x1="118" y1="42" x2="118" y2="198" />
      <line x1="242" y1="42" x2="242" y2="198" />
      <line x1="118" y1="120" x2="242" y2="120" />
    </svg>
  );
}

function CountdownValue({
  days,
  hours,
  minutes,
  seconds,
}: {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}) {
  return (
    <span className="tabular-nums">
      {days > 0 && <span>{days}d </span>}
      {String(hours).padStart(2, "0")}:{String(minutes).padStart(2, "0")}:
      {String(seconds).padStart(2, "0")}
    </span>
  );
}

// ─── Status Badge Component ───────────────────────────────────────────────────

function WindowStatusBadge({
  status,
  hasMemberCutoff,
}: {
  status: string;
  hasMemberCutoff?: boolean;
}) {
  const { lang } = useI18n();
  const isId = lang === "id";

  /* Sits on the pine-deep hero: lime marks a live registration window,
     amber a window that has not opened, muted paper a closed one. */
  const base =
    "inline-flex min-h-9 items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-bold";
  switch (status) {
    case "UPCOMING":
      return (
        <span className={`${base} bg-amber-200 text-amber-950`}>
          <span className="h-2 w-2 shrink-0 rounded-full bg-amber-700" aria-hidden="true" />
          {isId ? "Pendaftaran Belum Dibuka" : "Registration Upcoming"}
        </span>
      );
    case "MEMBER_ONLY":
      return (
        <span className={`${base} bg-lime text-pine-deep`}>
          <span className="h-2 w-2 shrink-0 rounded-full bg-pine-deep animate-pulse" aria-hidden="true" />
          {isId ? "Terbuka (Member & Non-Member)" : "Open (Member & Non-Member)"}
        </span>
      );
    case "OPEN":
      return (
        <span className={`${base} bg-lime text-pine-deep`}>
          <span className="h-2 w-2 shrink-0 rounded-full bg-pine-deep animate-pulse" aria-hidden="true" />
          {hasMemberCutoff
            ? (isId ? "Terbuka (Non-Member)" : "Open (Non-Member Only)")
            : (isId ? "Pendaftaran Terbuka" : "Registration Open")}
        </span>
      );
    case "CLOSED":
      return (
        <span className={`${base} border border-white/30 bg-white/10 text-paper`}>
          <span className="h-2 w-2 shrink-0 rounded-full bg-paper/70" aria-hidden="true" />
          {isId ? "Pendaftaran Ditutup" : "Registration Closed"}
        </span>
      );
    default:
      return (
        <span className={`${base} border border-white/30 bg-white/10 text-paper`}>
          {isId ? "Belum Diatur" : "Not Configured"}
        </span>
      );
  }
}

// ─── Main Page Entry ──────────────────────────────────────────────────────────

export function OpenPlayPage() {
  const { id } = useParams<{ id?: string }>();

  if (id) {
    return <OpenPlayDetail sessionId={id} />;
  }

  return <OpenPlayList />;
}

// ─── Searchable Player Popover Picker ─────────────────────────────────────────

function PlayerPopPicker({
  value,
  onChange,
  players,
  placeholder,
  searchPlaceholder,
  emptyText,
  disabled,
  isId,
  ariaLabel,
  id,
}: {
  value: string;
  onChange: (id: string) => void;
  players: Array<{ id: string; name: string; suffix?: string; gender?: string | null }>;
  placeholder: string;
  searchPlaceholder?: string;
  emptyText?: string;
  disabled?: boolean;
  isId: boolean;
  ariaLabel?: string;
  id?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const popRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listId = useId();

  const selected = players.find((m) => m.id === value);
  const selectedLabel = selected
    ? `${selected.name}${selected.suffix ? ` (${selected.suffix})` : ""}`
    : placeholder;

  // Case-insensitive substring search (%LIKE%)
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return players;
    return players.filter((m) => m.name.toLowerCase().includes(q));
  }, [players, query]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (popRef.current && !popRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [open]);

  return (
    <div ref={popRef} className="relative w-full min-w-0 max-w-full">
      <div className="flex items-center gap-2">
        <button
          id={id}
          ref={triggerRef}
          type="button"
          disabled={disabled}
          aria-label={ariaLabel ? `${ariaLabel}: ${selectedLabel}` : undefined}
          aria-haspopup="true"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          onClick={() => {
            if (!disabled) {
              setOpen((prev) => !prev);
              setQuery("");
            }
          }}
          className={`flex min-h-12 w-full min-w-0 flex-1 items-center justify-between gap-2 rounded-xl border bg-white px-3.5 py-2.5 text-sm transition-colors ${
            open
              ? "border-pine ring-2 ring-pine/25"
              : "border-line hover:border-ink-faint active:bg-court"
          } ${disabled ? "opacity-50 cursor-not-allowed bg-court" : "cursor-pointer"}`}
        >
          <span className={`flex min-w-0 items-center gap-1.5 font-medium ${selected ? "text-ink font-semibold" : "text-ink-soft"}`}>
            <span className="truncate">{selectedLabel}</span>
            {selected?.gender && <GenderChip gender={selected.gender} />}
          </span>
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className={`h-4 w-4 text-ink-soft transition-transform ${open ? "rotate-180" : ""}`}
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
        {selected && !disabled && (
          <button
            type="button"
            onClick={() => {
              onChange("");
              setOpen(false);
              setQuery("");
              triggerRef.current?.focus();
            }}
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-line bg-court/70 text-2xl font-bold leading-none text-ink transition-colors hover:border-red-700 hover:bg-red-50 hover:text-red-700 active:bg-court"
            aria-label={isId ? "Hapus pilihan" : "Clear selection"}
            title={isId ? "Hapus pilihan" : "Clear selection"}
          >
            <span aria-hidden="true">×</span>
          </button>
        )}
      </div>

      {open && (
        <div className="absolute top-full left-0 right-0 mt-1.5 z-40 overflow-hidden rounded-xl border border-line bg-white shadow-xl">
          <div className="p-2 border-b border-line bg-court/60">
            <input
              type="text"
              autoFocus
              aria-label={searchPlaceholder || (isId ? "Cari nama pemain..." : "Search player name...")}
              placeholder={searchPlaceholder || (isId ? "Cari nama pemain..." : "Search player name...")}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  e.preventDefault();
                  setOpen(false);
                  setQuery("");
                  triggerRef.current?.focus();
                } else if (e.key === "Enter") {
                  e.preventDefault();
                }
              }}
              className="min-h-12 w-full rounded-lg border border-line bg-white px-3 py-2 text-base text-ink placeholder:text-ink-soft focus:border-pine sm:text-sm"
            />
          </div>
          <div id={listId} className="max-h-56 overflow-y-auto p-1 divide-y divide-line/40">
            {filtered.length === 0 ? (
              <p className="p-3 text-center text-sm text-ink-soft">
                {emptyText || (isId ? "Tidak ada nama pemain yang cocok." : "No matching player name.")}
              </p>
            ) : (
              filtered.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    onChange(m.id);
                    setOpen(false);
                    setQuery("");
                    triggerRef.current?.focus();
                  }}
                  aria-current={m.id === value ? "true" : undefined}
                  className={`flex min-h-12 w-full items-center justify-between px-3 py-2.5 text-left text-base rounded-lg transition-colors active:bg-pine/20 sm:text-sm ${
                    m.id === value
                      ? "bg-court font-bold text-pine-deep"
                      : "text-ink hover:bg-court/70"
                  }`}
                >
                  <span className="flex min-w-0 flex-1 items-center gap-1.5">
                    <span className="truncate">{m.name}</span>
                    {m.gender && <GenderChip gender={m.gender} />}
                  </span>
                  {m.suffix && (
                    <span className="ml-2 shrink-0 text-xs text-ink-soft">
                      {m.suffix}
                    </span>
                  )}
                  {m.id === value && <IconCheck className="ml-2 h-4 w-4 shrink-0 text-pine" />}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}


// ─── Scroll Smash Mascot (mobile) ───────────────────────────────────────────
// User-supplied 9-frame smash sequence (sprite sheet, src/assets/
// smashMascot.ts) pinned to the right edge on mobile. Scrolling scrubs
// the frames: ready, wind-up, crouch, jump, contact, follow-through,
// landing. Frames switch cleanly with no crossfade (blending two poses
// reads as ghosting), and the body rises and falls slightly with the
// jump arc. Scrolling back up plays it in
// reverse. Pure decoration: pointer-events-none, aria-hidden, first
// frame static under reduced motion.
const MASCOT_FRAMES = 9;
function ScrollSmashMascot() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const layerARef = useRef<HTMLDivElement>(null);
  const layerBRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = wrapRef.current;
    const a = layerARef.current;
    const b = layerBRef.current;
    if (!el || !a || !b) return;
    const pos = (frame: number) =>
      `${(frame % 3) * 50}% ${Math.floor(frame / 3) * 50}%`;
    a.style.backgroundPosition = pos(0);
    b.style.opacity = "0";
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const y = window.scrollY;
      // One full smash cycle per ~720px of scroll.
      const phase = (y % 720) / 720;
      const frame = Math.round(phase * (MASCOT_FRAMES - 1));
      a.style.backgroundPosition = pos(frame);
      b.style.opacity = "0";
      const jump = Math.sin(phase * Math.PI);
      el.style.setProperty("--mascot-lift", `${-jump * 14}px`);
      el.style.setProperty("--mascot-shadow", `${1 - jump * 0.45}`);
      el.style.setProperty("--mascot-shadow-o", `${0.28 - jump * 0.14}`);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { window.removeEventListener("scroll", onScroll); if (raf) cancelAnimationFrame(raf); };
  }, []);

  const layerStyle = {
    backgroundImage: `url(${smashSprite})`,
    backgroundSize: "300% 300%",
  } as const;
  return (
    <div
      ref={wrapRef}
      aria-hidden="true"
      className="pointer-events-none fixed bottom-24 right-0 z-20 w-[104px] lg:hidden"
    >
      <div className="openplay-mascot-body relative aspect-[220/307] w-full drop-shadow-[0_12px_18px_rgba(20,55,40,0.28)]">
        <div ref={layerARef} className="absolute inset-0" style={layerStyle} />
        <div ref={layerBRef} className="absolute inset-0" style={layerStyle} />
      </div>
      <div className="openplay-mascot-shadow mx-auto -mt-1 h-2 w-16 rounded-full bg-pine-deep" />
    </div>
  );
}

// ─── Detail Session Registration View ─────────────────────────────────────────

function OpenPlayDetail({ sessionId }: { sessionId: string }) {
  const { lang, t } = useI18n();
  const isId = lang === "id";

  const { data: regInfo, isLoading, isError, refetch } = useMabarRegistrationInfoQuery(sessionId, {
    pollingInterval: 10000,
  });

  const [registerMabar, { isLoading: isRegistering }] = useRegisterMabarMutation();
  const [cancelMabar, { isLoading: isCancelling }] = useCancelMabarMutation();
  const [markMabarAbsent, { isLoading: isMarkingAbsent }] = useMarkMabarAbsentMutation();

  // Form states — ALL HOOKS BEFORE EARLY RETURNS
  const [activeTab, setActiveTab] = useState<"register" | "cancel" | "absent">("register");
  const [participantType, setParticipantType] = useState<"MEMBER" | "NON_MEMBER">("MEMBER");
  const [selectedMemberId, setSelectedMemberId] = useState("");
  const [selectedNonMemberId, setSelectedNonMemberId] = useState("");
  const [absentPlayerId, setAbsentPlayerId] = useState("");
  const [isAbsentConfirmOpen, setIsAbsentConfirmOpen] = useState(false);
  const [isJoinConfirmOpen, setIsJoinConfirmOpen] = useState(false);
  const [isJoinSuccessOpen, setIsJoinSuccessOpen] = useState(false);
  const [joinSuccessType, setJoinSuccessType] = useState<"MEMBER" | "NON_MEMBER">("MEMBER");
  const reduceMotion = useReducedMotion();
  const joinConfirmTitleId = useId();
  const joinSuccessTitleId = useId();
  const [cancelPlayerId, setCancelPlayerId] = useState("");
  const [cancelReason, setCancelReason] = useState("");
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [rosterFilter, setRosterFilter] = useState<"ALL" | "MEMBER" | "ABSENT" | "NON_MEMBER" | "WAITING">("ALL");
  const [templateLang, setTemplateLang] = useState<"id" | "en">(lang === "en" ? "en" : "id");
  const [copiedTemplate, setCopiedTemplate] = useState(false);
  const [isActionPanelVisible, setIsActionPanelVisible] = useState(false);
  const templateTextareaRef = useRef<HTMLTextAreaElement>(null);
  
  // Countdown timers — force re-render every second
  const [countdownTick, setCountdownTick] = useState(0);

  useEffect(() => {
    setTemplateLang(lang === "en" ? "en" : "id");
  }, [lang]);

  useEffect(() => {
    if (!isJoinConfirmOpen && !isJoinSuccessOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (isJoinConfirmOpen && !isRegistering) setIsJoinConfirmOpen(false);
      if (isJoinSuccessOpen) setIsJoinSuccessOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isJoinConfirmOpen, isJoinSuccessOpen, isRegistering]);

  // Mobile sticky bar steps aside while the action panel itself is on
  // screen, so it never covers the form CTA it points to.
  useEffect(() => {
    const panel = document.getElementById("open-play-action");
    if (!panel || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => setIsActionPanelVisible(entry.isIntersecting),
      { threshold: 0.12 },
    );
    observer.observe(panel);
    return () => observer.disconnect();
  }, [regInfo]);

  // Tick every second to trigger countdown recalculation
  useEffect(() => {
    const interval = setInterval(() => {
      setCountdownTick(tick => tick + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  // Calculate countdowns at render time
  const memberCountdown = useMemo(
    () => calculateCountdown(regInfo?.session?.member_registration_closes_at),
    [regInfo?.session?.member_registration_closes_at, countdownTick]
  );

  const overallCountdown = useMemo(
    () => calculateCountdown(regInfo?.session?.registration_closes_at),
    [regInfo?.session?.registration_closes_at, countdownTick]
  );

  const opensCountdown = useMemo(
    () => calculateCountdown(regInfo?.session?.registration_opens_at),
    [regInfo?.session?.registration_opens_at, countdownTick]
  );

  const isMemberWindowClosedByDeadline = Boolean(
    regInfo &&
      regInfo.session.status === "OPEN" &&
      regInfo.session.member_registration_closes_at &&
      regInfo.session.member_registration_open === false,
  );

  // Switch off the Member tab automatically if member registration deadline has passed
  useEffect(() => {
    if (isMemberWindowClosedByDeadline && participantType === "MEMBER") {
      setParticipantType("NON_MEMBER");
    }
  }, [isMemberWindowClosedByDeadline, participantType]);

  // Extract from regInfo early (before early returns and before useMemo)
  const pMembersData = regInfo?.period_members ?? [];
  const nonMemberPlayersData = regInfo?.non_member_players ?? [];
  const partsData = regInfo?.participants ?? {
    members: [],
    non_members: [],
    waiting_list: [],
    absent_members: [],
  };

  const shareTemplateText = useMemo(
    () =>
      buildMabarShareListTemplate({
        date: regInfo?.session.date,
        participants: [...(partsData.members ?? []), ...(partsData.non_members ?? [])],
        waitingList: partsData.waiting_list ?? [],
        lang: templateLang,
      }),
    [regInfo?.session.date, partsData.members, partsData.non_members, partsData.waiting_list, templateLang],
  );

  // Filtered members for dropdown (commitment_fee > 0, not registered)
  const eligibleMembers = useMemo(() => {
    return (pMembersData || [])
      .filter((pm: any) => pm.commitment_fee > 0 && !pm.is_registered && !pm.is_absent)
      .map((pm: any) => ({ id: pm.id, name: pm.name, gender: pm.gender }))
      .sort((a: any, b: any) => a.name.localeCompare(b.name));
  }, [pMembersData]);

  // Existing non-member players (not period commitment-fee members, not already registered)
  const eligibleNonMembers = useMemo(() => {
    return (nonMemberPlayersData || [])
      .filter((nm) => !nm.is_registered)
      .map((nm) => ({ id: nm.id, name: nm.name, gender: nm.gender }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [nonMemberPlayersData]);

  const eligibleAbsentMembers = useMemo(() => {
    return pMembersData
      .filter((member) => member.attendance_status === "NOT_LISTED" && !member.is_absent)
      .map((member) => ({ id: member.id, name: member.name, gender: member.gender }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [pMembersData]);
  const selectedAbsentMember = eligibleAbsentMembers.find((member) => member.id === absentPlayerId);

  // Participants payload has no gender; period members and non-member
  // players in the same response do, so cancel picker can show the
  // same gender chip as register/absent.
  const genderByPlayerId = useMemo(() => {
    const map = new Map<string, string | null>();
    (pMembersData || []).forEach((pm: any) => map.set(pm.id, pm.gender ?? null));
    (nonMemberPlayersData || []).forEach((nm) => map.set(nm.id, nm.gender ?? null));
    return map;
  }, [pMembersData, nonMemberPlayersData]);

  // Memoized roster items — before early returns
  const allRosterItems = useMemo(() => {
    const list: Array<{
      id: string;
      player_id: string;
      name: string;
      isMember: boolean;
      status: string;
      time: string;
      isWaiting: boolean;
      waitingPos?: number;
    }> = [];

    regInfo?.participants?.members?.forEach((m: any) => {
      list.push({
        id: m.attendance_id,
        player_id: m.player_id,
        name: m.player_name,
        isMember: true,
        status: m.status,
        time: m.listed_at,
        isWaiting: false,
      });
    });

    regInfo?.participants?.non_members?.forEach((nm: any) => {
      list.push({
        id: nm.attendance_id,
        player_id: nm.player_id,
        name: nm.player_name,
        isMember: false,
        status: nm.status,
        time: nm.listed_at,
        isWaiting: false,
      });
    });

    regInfo?.participants?.waiting_list?.forEach((w: any, wIdx: number) => {
      list.push({
        id: w.attendance_id,
        player_id: w.player_id,
        name: w.player_name,
        isMember: w.is_member,
        status: "WAITING",
        time: w.listed_at,
        isWaiting: true,
        waitingPos: wIdx + 1,
      });
    });

    regInfo?.participants?.absent_members?.forEach((m: any) => {
      list.push({
        id: m.attendance_id,
        player_id: m.player_id,
        name: m.player_name,
        isMember: true,
        status: "ABSENT",
        time: m.listed_at,
        isWaiting: false,
      });
    });

    return list;
  }, [regInfo?.participants]);

  const rosterItems = useMemo(() => {
    if (rosterFilter === "MEMBER") return allRosterItems.filter((i) => i.isMember && !i.isWaiting && i.status !== "ABSENT");
    if (rosterFilter === "ABSENT") return allRosterItems.filter((i) => i.status === "ABSENT");
    if (rosterFilter === "NON_MEMBER") return allRosterItems.filter((i) => !i.isMember && !i.isWaiting);
    if (rosterFilter === "WAITING") return allRosterItems.filter((i) => i.isWaiting);
    return allRosterItems;
  }, [allRosterItems, rosterFilter]);

  // Count one visit per tab: sessionStorage survives reload, clears on close.
  const [recordView] = useRecordMabarViewMutation();
  useEffect(() => {
    const key = `viewed:open-play:${sessionId}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      return;
    }
    recordView(sessionId).unwrap().catch(() => {});
  }, [sessionId, recordView]);

  // NOW early returns are safe
  if (isLoading) {
    return (
      <div className="min-h-screen bg-paper flex items-center justify-center p-4">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-pine border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-medium text-ink-soft">
            {isId ? "Memuat informasi open play..." : "Loading open play details..."}
          </p>
        </div>
      </div>
    );
  }

  if (isError || !regInfo) {
    return (
      <div className="min-h-screen bg-paper flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl border border-line p-6 text-center space-y-4 shadow-card">
          <div className="w-12 h-12 bg-red-100 text-red-700 rounded-full flex items-center justify-center mx-auto">
            <IconAlert className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-bold text-ink">
            {isId ? "Sesi Tidak Ditemukan" : "Session Not Found"}
          </h2>
          <p className="text-sm text-ink-soft">
            {isId
              ? "Sesi open play tidak ditemukan atau link yang Anda tuju sudah tidak valid."
              : "The open play session could not be found or the link has expired."}
          </p>
          <Link
            to="/open-play"
            className="inline-flex min-h-11 items-center gap-2 px-4 py-2 bg-pine text-paper text-sm font-bold rounded-xl hover:bg-pine-deep transition-colors"
          >
            <IconArrowLeft className="w-4 h-4" />
            {isId ? "Lihat Jadwal Tersedia" : "View Available Sessions"}
          </Link>
        </div>
      </div>
    );
  }

  // Now regInfo is guaranteed to exist
  const sess = regInfo.session;
  const quot = regInfo.quotas;

  const isClosed = sess.status === "CLOSED" || sess.status === "NOT_CONFIGURED";
  const isUpcoming = sess.status === "UPCOMING";
  const isMemberClosed =
    isClosed ||
    isUpcoming ||
    (sess.member_registration_open !== undefined
      ? !sess.member_registration_open
      : Boolean(sess.status === "OPEN" && sess.member_registration_closes_at));
  const isNonMemberClosed =
    isClosed ||
    isUpcoming ||
    (sess.non_member_registration_open !== undefined ? !sess.non_member_registration_open : false);
  const isRegistrationOpen = sess.status === "MEMBER_ONLY" || sess.status === "OPEN";

  const effectiveMaxNonMembers = quot.effective_max_non_members ?? quot.max_non_members;
  const bonusNonMemberSlots = quot.bonus_non_member_slots ?? 0;

  const totalActive = quot.member_count + quot.non_member_count;
  const maxActive = quot.max_members + quot.max_non_members;
  const isSelectedSlotFull =
    participantType === "MEMBER"
      ? quot.available_member_slots <= 0
      : quot.available_non_member_slots <= 0;
  const isWaitingAvailable = quot.waiting_count < quot.max_waiting_list;

  /* Session time is optional in the data. Show a chip only when a real
     time exists; when it is empty the hero points at the admin note,
     where court hours are written, instead of showing a blank clock. */
  const sessionTimeLabel =
    sess.start_time && sess.end_time
      ? `${sess.start_time.slice(0, 5)} - ${sess.end_time.slice(0, 5)} WIB`
      : sess.start_time
        ? `${sess.start_time.slice(0, 5)} WIB`
        : sess.end_time
          ? `${sess.end_time.slice(0, 5)} WIB`
          : null;

  /* One countdown carries the urgency: the next deadline that still
     changes what the visitor can do. The other points keep their date. */
  const relevantCountdown: "opens" | "member" | "closes" | null = isUpcoming
    ? sess.registration_opens_at && !opensCountdown.isExpired
      ? "opens"
      : null
    : sess.member_registration_closes_at && !memberCountdown.isExpired && !isMemberClosed
      ? "member"
      : sess.registration_closes_at && !overallCountdown.isExpired
        ? "closes"
        : null;

  const slotPercent = (count: number, max: number) =>
    Math.min(100, (count / Math.max(1, max)) * 100);

  const allActiveParticipants = [
    ...(partsData.members?.map((m: any) => ({ ...m, type: "MEMBER" })) ?? []),
    ...(partsData.non_members?.map((nm: any) => ({ ...nm, type: "NON_MEMBER" })) ?? []),
    ...(partsData.waiting_list?.map((w: any) => ({ ...w, type: "WAITING" })) ?? []),
  ];

  function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    if (participantType === "MEMBER" && !selectedMemberId) {
      setMessage({
        type: "error",
        text: isId ? "Silakan pilih nama member terlebih dahulu." : "Please select your member name.",
      });
      return;
    }
    if (participantType === "NON_MEMBER" && !selectedNonMemberId) {
      setMessage({
        type: "error",
        text: isId ? "Silakan pilih nama pemain terlebih dahulu." : "Please select your player name.",
      });
      return;
    }
    setIsJoinConfirmOpen(true);
  }

  async function confirmRegister() {
    setMessage(null);

    try {
      if (participantType === "MEMBER") {
        if (!selectedMemberId) {
          setMessage({
            type: "error",
            text: isId ? "Silakan pilih nama member terlebih dahulu." : "Please select your member name.",
          });
          return;
        }
        const res = await registerMabar({
          sessionId,
          participant_type: "MEMBER",
          player_id: selectedMemberId,
        }).unwrap();

        setMessage({
          type: "success",
          text: res.message || (isId ? "Pendaftaran berhasil!" : "Registration successful!"),
        });
        setJoinSuccessType("MEMBER");
        setIsJoinSuccessOpen(true);
        setSelectedMemberId("");
      } else {
        if (!selectedNonMemberId) {
          setMessage({
            type: "error",
            text: isId ? "Silakan pilih nama pemain terlebih dahulu." : "Please select your player name.",
          });
          return;
        }
        const res = await registerMabar({
          sessionId,
          participant_type: "NON_MEMBER",
          player_id: selectedNonMemberId,
        }).unwrap();

        setMessage({
          type: "success",
          text: res.message || (isId ? "Pendaftaran berhasil!" : "Registration successful!"),
        });
        setJoinSuccessType("NON_MEMBER");
        setIsJoinSuccessOpen(true);
        setSelectedNonMemberId("");
      }
      setIsJoinConfirmOpen(false);
      refetch();
    } catch (err) {
      const apiErr = toApiError(err);
      setIsJoinConfirmOpen(false);
      setMessage({ type: "error", text: apiErr.message });
    }
  }

  async function handleCancel(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);

    if (!cancelPlayerId) {
      setMessage({
        type: "error",
        text: isId ? "Pilih nama pemain yang ingin dibatalkan." : "Select the player to cancel.",
      });
      return;
    }
    if (!cancelReason.trim()) {
      setMessage({
        type: "error",
        text: isId ? "Mohon cantumkan alasan pembatalan." : "Please provide a reason for cancellation.",
      });
      return;
    }

    try {
      const res = await cancelMabar({
        sessionId,
        player_id: cancelPlayerId,
        reason: cancelReason.trim(),
      }).unwrap();

      setMessage({
        type: "success",
        text: res.message || (isId ? "Permintaan pembatalan berhasil diajukan." : "Cancellation submitted."),
      });
      setCancelPlayerId("");
      setCancelReason("");
      refetch();
    } catch (err) {
      const apiErr = toApiError(err);
      setMessage({ type: "error", text: apiErr.message });
    }
  }

  async function handleMarkAbsent(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);

    if (!absentPlayerId) {
      setMessage({
        type: "error",
        text: isId ? "Pilih nama member Anda terlebih dahulu." : "Select your member name first.",
      });
      return;
    }

    if (!selectedAbsentMember) {
      setMessage({
        type: "error",
        text: isId ? "Member periode tersebut tidak ditemukan atau sudah ditandai tidak hadir." : "That period member was not found or is already marked absent.",
      });
      return;
    }

    setIsAbsentConfirmOpen(true);
  }

  async function confirmMarkAbsent() {
    if (!selectedAbsentMember) {
      setIsAbsentConfirmOpen(false);
      setMessage({
        type: "error",
        text: isId ? "Member periode tersebut tidak ditemukan atau sudah ditandai tidak hadir." : "That period member was not found or is already marked absent.",
      });
      return;
    }

    try {
      await markMabarAbsent({ sessionId, player_id: absentPlayerId }).unwrap();
      setMessage({
        type: "success",
        text: isId
          ? "Status tidak hadir dicatat. Satu slot kini tersedia untuk non-member."
          : "Absence recorded. One slot is now available to non-members.",
      });
      setAbsentPlayerId("");
      refetch();
      setIsAbsentConfirmOpen(false);
    } catch (err) {
      const apiErr = toApiError(err);
      setMessage({ type: "error", text: apiErr.message });
      setIsAbsentConfirmOpen(false);
    }
  }

  return (
    <div className="openplay-detail min-h-screen w-full min-w-0 overflow-x-clip bg-paper text-ink pb-32 lg:pb-16">
      <ScrollSmashMascot />
      {/* Top Navbar */}
      <header className="border-b border-line bg-white/95 backdrop-blur sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2 flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <Link
              to="/open-play"
              className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-ink-soft transition-colors hover:text-ink active:bg-court"
            >
              <IconArrowLeft className="w-4 h-4 shrink-0" />
              {isId ? "Semua Sesi" : "All Sessions"}
            </Link>
            <span className="text-line" aria-hidden="true">|</span>
            <span className="truncate text-sm font-black uppercase tracking-wider text-pine">PB Kecebong</span>
          </div>
          <div className="openplay-lang shrink-0">
            <LanguageSwitcher />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full min-w-0 max-w-6xl px-4 py-5 space-y-5 sm:px-6 sm:py-8">
        {/* Session hero: pine court surface with court lines, because the
            session itself is the focal point and the form must be findable
            from here in one glance. */}
        <section className="openplay-rise relative overflow-hidden rounded-3xl bg-pine-deep text-paper shadow-card">
          <CourtLines className="openplay-court pointer-events-none absolute -right-16 top-1/2 hidden h-[150%] w-[34rem] -translate-y-1/2 text-paper/15 sm:block" />
          <IconShuttle className="openplay-shuttle pointer-events-none absolute -right-3 -top-4 h-28 w-28 rotate-12 text-lime/25 sm:right-8 sm:top-6 sm:h-32 sm:w-32" />
          <div className="relative space-y-5 p-5 sm:p-7">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <span className="block text-xs font-black uppercase tracking-[0.16em] text-lime">
                  {sess.period_name || (isId ? "Sesi Open Play" : "Open Play Session")}
                </span>
                <h1 className="mt-1.5 break-words text-3xl font-black leading-tight tracking-tight sm:text-4xl">
                  {sess.venue_name || "GOR Badminton"}
                </h1>
              </div>
              <div className="shrink-0">
                <WindowStatusBadge
                  status={sess.status}
                  hasMemberCutoff={Boolean(sess.member_registration_closes_at)}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-sm font-semibold">
              <span className="inline-flex min-h-10 items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-2">
                <IconCalendar className="h-4 w-4 shrink-0 text-lime" />
                {formatGmt7DateTime(sess.date, lang).split(",")[0]}
              </span>
              {sessionTimeLabel ? (
                <span className="inline-flex min-h-10 items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-2 tabular-nums">
                  <IconClock className="h-4 w-4 shrink-0 text-lime" />
                  {sessionTimeLabel}
                </span>
              ) : sess.admin_note ? (
                <a
                  href="#catatan-admin"
                  className="inline-flex min-h-11 items-center gap-2 rounded-full border border-lime/50 bg-white/10 px-3.5 py-2 text-paper transition-colors hover:bg-white/20 active:bg-white/25"
                >
                  <IconClock className="h-4 w-4 shrink-0 text-lime" />
                  {t("openPlay.courtTimeInAdminNote")}
                </a>
              ) : null}
              <span className="inline-flex min-h-10 max-w-full items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-2">
                <IconLocation className="h-4 w-4 shrink-0 text-lime" />
                <span className="truncate">{sess.venue_description || "Court / Lapangan"}</span>
              </span>
            </div>
          </div>
        </section>

        {/* Slot summary: one scannable strip under the hero. Total carries
            the progress bar; the three quotas sit under it as plain rows
            so the eye compares numbers, not four competing cards. */}
        <section
          aria-label={isId ? "Ringkasan Slot" : "Slot Summary"}
          className="openplay-rise openplay-delay-1 rounded-3xl border border-line bg-white p-5 shadow-card sm:p-6"
        >
          <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
            <div>
              <span className="block text-xs font-bold uppercase tracking-wider text-ink-soft">
                {isId ? "Total Terisi" : "Total Active"}
              </span>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="text-4xl font-black tabular-nums text-ink">{totalActive}</span>
                <span className="text-base font-semibold tabular-nums text-ink-soft">/ {maxActive}</span>
              </div>
            </div>
            <dl className="grid w-full min-w-0 grid-cols-[repeat(3,minmax(0,1fr))] gap-x-3 gap-y-2 sm:w-auto sm:gap-x-8 sm:text-right">
              <div>
                <dt className="text-xs font-bold uppercase tracking-wide text-ink-soft">
                  {isId ? "Slot Member" : "Member Slots"}
                </dt>
                <dd className="mt-0.5 text-xl font-black tabular-nums text-pine">
                  {quot.member_count}
                  <span className="text-sm font-semibold text-ink-soft"> / {quot.max_members}</span>
                </dd>
              </div>
              <div>
                <dt className="text-xs font-bold uppercase tracking-wide text-ink-soft">
                  {isId ? "Slot Non-Member" : "Non-Member"}
                </dt>
                <dd className="mt-0.5 text-xl font-black tabular-nums text-ink">
                  {quot.non_member_count}
                  <span className="text-sm font-semibold text-ink-soft"> / {effectiveMaxNonMembers}</span>
                  {bonusNonMemberSlots > 0 && (
                    <span className="block text-xs font-semibold tabular-nums text-ink-soft">
                      ({quot.max_non_members}+{bonusNonMemberSlots})
                    </span>
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-bold uppercase tracking-wide text-ink-soft">
                  {isId ? "Waiting List" : "Waiting List"}
                </dt>
                <dd className="mt-0.5 text-xl font-black tabular-nums text-amber-700">
                  {quot.waiting_count}
                  <span className="text-sm font-semibold text-ink-soft"> / {quot.max_waiting_list}</span>
                </dd>
              </div>
            </dl>
          </div>
          <div
            className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-court"
            role="progressbar"
            aria-label={isId ? "Total Terisi" : "Total Active"}
            aria-valuemin={0}
            aria-valuemax={maxActive}
            aria-valuenow={totalActive}
          >
            <div
              className="openplay-bar h-full rounded-full bg-pine transition-[width] duration-700 ease-out"
              style={{ width: `${slotPercent(totalActive, maxActive)}%` }}
            />
          </div>
          <div className="mt-3 grid grid-cols-[repeat(3,minmax(0,1fr))] gap-3" aria-hidden="true">
            <div className="h-1.5 overflow-hidden rounded-full bg-court">
              <div
                className="openplay-bar h-full rounded-full bg-pine transition-[width] duration-700 ease-out"
                style={{ width: `${slotPercent(quot.member_count, quot.max_members)}%` }}
              />
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-court">
              <div
                className="openplay-bar h-full rounded-full bg-lime-deep transition-[width] duration-700 ease-out"
                style={{ width: `${slotPercent(quot.non_member_count, effectiveMaxNonMembers)}%` }}
              />
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-court">
              <div
                className="openplay-bar h-full rounded-full bg-amber-500 transition-[width] duration-700 ease-out"
                style={{ width: `${slotPercent(quot.waiting_count, quot.max_waiting_list)}%` }}
              />
            </div>
          </div>
          {/* Mobile first screen: session, status, slot and the one
              relevant countdown are readable without scrolling. On
              desktop the timeline carries the countdown instead. */}
          {relevantCountdown && (
            <p className="mt-4 flex items-center gap-2 rounded-2xl bg-court px-3.5 py-3 text-sm font-bold text-pine-deep lg:hidden">
              <IconClock className="h-4 w-4 shrink-0" />
              <span>
                {relevantCountdown === "opens"
                  ? isId ? "Pendaftaran dibuka dalam" : "Registration opens in"
                  : relevantCountdown === "member"
                    ? isId ? "Batas khusus member berakhir dalam" : "Member cutoff ends in"
                    : isId ? "Pendaftaran ditutup dalam" : "Registration closes in"}{" "}
                <CountdownValue
                  {...(relevantCountdown === "opens"
                    ? opensCountdown
                    : relevantCountdown === "member"
                      ? memberCountdown
                      : overallCountdown)}
                />
              </span>
            </p>
          )}
        </section>

        {/* Desktop: reading column left, action panel sticky right.
            Mobile: action panel first (right after the slot strip, as in
            the FigCraft reference), then timeline, note, roster, template.
            The timeline has no interactive elements, so keyboard order
            still reaches the form controls in visual order. */}
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] items-start gap-5 lg:grid-cols-[minmax(0,1fr)_24rem]">

          {/* Registration timeline: three real points, one countdown.
              Points without a date in the data are left out entirely. */}
          <section
            aria-label={isId ? "Jadwal Pendaftaran (Waktu Indonesia Barat / WIB)" : "Registration Schedule (WIB)"}
            className="openplay-rise openplay-delay-2 min-w-0 max-w-full rounded-3xl border border-line bg-white p-5 shadow-card sm:p-6 lg:col-start-1 lg:row-start-1"
          >
            <h2 className="flex items-center gap-2 text-base font-bold text-ink">
              <IconClock className="h-5 w-5 text-pine" />
              {isId ? "Jadwal Pendaftaran (Waktu Indonesia Barat / WIB)" : "Registration Schedule (WIB)"}
            </h2>
            <ol className="relative mt-5 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5 sm:grid-cols-[repeat(3,minmax(0,1fr))] sm:gap-4">
              <span
                className="absolute left-[7px] top-2 bottom-2 w-px bg-line sm:left-2 sm:right-2 sm:top-[7px] sm:bottom-auto sm:h-px sm:w-auto"
                aria-hidden="true"
              />
              {sess.registration_opens_at && (
                <li className="relative pl-7 sm:pl-0 sm:pt-6">
                  <span
                    className={`absolute left-0 top-1 h-3.5 w-3.5 rounded-full border-2 sm:top-0 ${
                      relevantCountdown === "opens"
                        ? "openplay-dot-live border-pine bg-lime"
                        : "border-pine bg-pine"
                    }`}
                    aria-hidden="true"
                  />
                  <span className="block text-xs font-bold uppercase tracking-wide text-ink-soft">
                    {isId ? "Buka Pendaftaran" : "Opens At"}
                  </span>
                  <span className="mt-1 block text-sm font-bold tabular-nums text-ink">
                    {formatGmt7DateTime(sess.registration_opens_at, lang)}
                  </span>
                  {relevantCountdown === "opens" && (
                    <span className="openplay-countdown mt-2 inline-flex items-center gap-1.5 rounded-full bg-court px-3 py-1.5 text-sm font-black text-pine-deep">
                      <IconClock className="h-4 w-4" />
                      <CountdownValue {...opensCountdown} />
                    </span>
                  )}
                </li>
              )}
              {sess.member_registration_closes_at && (
                <li className="relative pl-7 sm:pl-0 sm:pt-6">
                  <span
                    className={`absolute left-0 top-1 h-3.5 w-3.5 rounded-full border-2 sm:top-0 ${
                      relevantCountdown === "member"
                        ? "openplay-dot-live border-pine bg-lime"
                        : memberCountdown.isExpired
                          ? "border-ink-faint bg-ink-faint"
                          : "border-pine bg-white"
                    }`}
                    aria-hidden="true"
                  />
                  <span className="block text-xs font-bold uppercase tracking-wide text-ink-soft">
                    {isId ? "Batas Khusus Member" : "Member Cutoff"}
                  </span>
                  <span className="mt-1 block text-sm font-bold tabular-nums text-ink">
                    {formatGmt7DateTime(sess.member_registration_closes_at, lang)}
                  </span>
                  {relevantCountdown === "member" && (
                    <span
                      className={`openplay-countdown mt-2 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-black ${
                        memberCountdown.totalSeconds < 3600
                          ? "bg-red-50 text-red-800"
                          : "bg-court text-pine-deep"
                      }`}
                    >
                      <IconClock className="h-4 w-4" />
                      <CountdownValue {...memberCountdown} />
                    </span>
                  )}
                </li>
              )}
              {sess.registration_closes_at && (
                <li className="relative pl-7 sm:pl-0 sm:pt-6">
                  <span
                    className={`absolute left-0 top-1 h-3.5 w-3.5 rounded-full border-2 sm:top-0 ${
                      relevantCountdown === "closes"
                        ? "openplay-dot-live border-pine bg-lime"
                        : overallCountdown.isExpired
                          ? "border-ink-faint bg-ink-faint"
                          : "border-pine bg-white"
                    }`}
                    aria-hidden="true"
                  />
                  <span className="block text-xs font-bold uppercase tracking-wide text-ink-soft">
                    {isId ? "Tutup Pendaftaran" : "Closes At"}
                  </span>
                  <span className="mt-1 block text-sm font-bold tabular-nums text-ink">
                    {formatGmt7DateTime(sess.registration_closes_at, lang)}
                  </span>
                  {relevantCountdown === "closes" && (
                    <span
                      className={`openplay-countdown mt-2 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-black ${
                        overallCountdown.totalSeconds < 3600
                          ? "bg-red-50 text-red-800"
                          : "bg-court text-pine-deep"
                      }`}
                    >
                      <IconClock className="h-4 w-4" />
                      <CountdownValue {...overallCountdown} />
                    </span>
                  )}
                </li>
              )}
            </ol>
            {relevantCountdown === "member" && (
              <p className="mt-4 text-sm text-ink-soft">
                {isId
                  ? memberCountdown.totalSeconds < 3600
                    ? "Segera! Pendaftaran member akan ditutup!"
                    : "Jangan sampai terlewat untuk daftar sebagai member"
                  : memberCountdown.totalSeconds < 3600
                    ? "Hurry! Member registration closing soon!"
                    : "Don't miss out on member registration"}
              </p>
            )}
            {relevantCountdown === "closes" && (
              <p className="mt-4 text-sm text-ink-soft">
                {isId
                  ? overallCountdown.totalSeconds < 3600
                    ? "Waktu pendaftaran akan segera ditutup untuk semua!"
                    : "Kesempatan terakhir untuk mendaftar"
                  : overallCountdown.totalSeconds < 3600
                    ? "Registration closing very soon for all!"
                    : "Last chance to register"}
              </p>
            )}
          </section>

        {/* Action panel: sticky on desktop so the form stays in reach
            while reading the roster; second block on mobile. */}
        <section
          id="open-play-action"
          aria-label={isId ? "Pendaftaran" : "Register"}
          className="openplay-rise openplay-delay-2 order-first relative z-10 min-w-0 max-w-full scroll-mt-24 rounded-3xl border border-line bg-white p-5 shadow-card space-y-5 sm:p-6 lg:order-none lg:col-start-2 lg:row-start-1 lg:row-span-4 lg:sticky lg:top-24"
        >
          <div
            role="tablist"
            aria-label={isId ? "Pendaftaran" : "Register"}
            className="grid min-w-0 grid-cols-[repeat(3,minmax(0,1fr))] gap-1 rounded-2xl bg-court p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "register"}
              onClick={() => {
                setActiveTab("register");
                setMessage(null);
              }}
              className={`min-h-12 min-w-0 rounded-xl px-1.5 text-center text-[13px] font-bold leading-tight transition-colors sm:px-2 sm:text-sm ${
                activeTab === "register"
                  ? "bg-pine text-paper shadow-sm"
                  : "text-ink-soft hover:text-ink active:bg-white/70"
              }`}
            >
              {isId ? "Pendaftaran" : "Register"}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "cancel"}
              onClick={() => {
                setActiveTab("cancel");
                setMessage(null);
              }}
              className={`min-h-12 min-w-0 rounded-xl px-1.5 text-center text-[13px] font-bold leading-tight transition-colors sm:px-2 sm:text-sm ${
                activeTab === "cancel"
                  ? "bg-pine text-paper shadow-sm"
                  : "text-ink-soft hover:text-ink active:bg-white/70"
              }`}
            >
              {isId ? "Pembatalan" : "Cancel"}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "absent"}
              onClick={() => {
                setActiveTab("absent");
                setMessage(null);
              }}
              className={`min-h-12 min-w-0 rounded-xl px-1.5 text-center text-[13px] font-bold leading-tight transition-colors sm:px-2 sm:text-sm ${
                activeTab === "absent"
                  ? "bg-pine text-paper shadow-sm"
                  : "text-ink-soft hover:text-ink active:bg-white/70"
              }`}
            >
              {isId ? "Tidak Hadir" : "Mark Absent"}
            </button>
          </div>

          {message && (
            <div
              role={message.type === "success" ? "status" : "alert"}
              className={`p-3.5 rounded-xl border text-sm flex items-start gap-2 ${
                message.type === "success"
                  ? "bg-emerald-50 border-emerald-300 text-emerald-900"
                  : "bg-red-50 border-red-300 text-red-900"
              }`}
            >
              {message.type === "success" ? (
                <IconCheck className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
              ) : (
                <IconAlert className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
              )}
              <span>{message.text}</span>
            </div>
          )}

          {/* TAB 1: REGISTRATION */}
          {activeTab === "register" && (
            <form onSubmit={handleRegister} role="tabpanel" aria-label={isId ? "Pendaftaran" : "Register"} className="space-y-4">
              {/* Registration Window Checks */}
              {isUpcoming && (
                <div className="bg-amber-50 border border-amber-300 rounded-xl p-4 text-sm text-amber-900 space-y-1">
                  <p className="font-bold">{isId ? "Pendaftaran Belum Dibuka" : "Registration Not Started"}</p>
                  <p>
                    {isId
                      ? `Pendaftaran akan dibuka secara resmi pada ${formatGmt7DateTime(sess.registration_opens_at, lang)}.`
                      : `Registration opens officially at ${formatGmt7DateTime(sess.registration_opens_at, lang)}.`}
                  </p>
                </div>
              )}

              {isClosed && (
                <div className="bg-court border border-line rounded-xl p-4 text-sm text-ink space-y-1">
                  <p className="font-bold">{isId ? "Pendaftaran Sudah Ditutup" : "Registration Closed"}</p>
                  <p>
                    {isId
                      ? `Batas waktu pendaftaran telah berakhir pada ${formatGmt7DateTime(sess.registration_closes_at, lang)}.`
                      : `Registration closed at ${formatGmt7DateTime(sess.registration_closes_at, lang)}.`}
                  </p>
                </div>
              )}

              {/* Participant Type Selection */}
              <div>
                <span className="block text-sm font-bold text-ink mb-2">
                  {isId ? "Daftar Sebagai:" : "Register As:"}
                </span>
                <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-2.5 min-[480px]:grid-cols-[repeat(2,minmax(0,1fr))]">
                  <button
                    type="button"
                    aria-pressed={participantType === "MEMBER"}
                    onClick={() => {
                      setParticipantType("MEMBER");
                      setMessage(null);
                    }}
                    disabled={isMemberClosed}
                    className={`min-h-24 rounded-2xl border-2 p-3.5 text-left transition-colors ${
                      participantType === "MEMBER"
                        ? "border-pine bg-court text-ink"
                        : "border-line bg-white text-ink-soft hover:border-ink-faint hover:bg-court/60"
                    } disabled:opacity-50`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-black leading-snug">{isId ? "Member Periode" : "Period Member"}</span>
                      {participantType === "MEMBER" && (
                        <span className="openplay-check flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-pine text-paper">
                          <IconCheck className="h-3 w-3" />
                        </span>
                      )}
                    </div>
                    <span className="mt-2 inline-block rounded-full bg-pine px-2 py-0.5 text-xs font-bold tabular-nums text-paper">
                      {quot.member_count}/{quot.max_members}
                    </span>
                    <p className="text-xs font-normal leading-relaxed text-ink-soft mt-2">
                      {!isClosed && !isUpcoming && isMemberClosed
                        ? isId ? "Batas waktu member berakhir" : "Member deadline ended"
                        : isId ? `Prioritas ${quot.max_members} slot member` : `Priority ${quot.max_members} member slots`}
                    </p>
                  </button>

                  <button
                    type="button"
                    aria-pressed={participantType === "NON_MEMBER"}
                    onClick={() => {
                      setParticipantType("NON_MEMBER");
                      setMessage(null);
                    }}
                    disabled={isNonMemberClosed}
                    className={`min-h-24 rounded-2xl border-2 p-3.5 text-left transition-colors ${
                      participantType === "NON_MEMBER"
                        ? "border-lime-deep bg-lime/15 text-ink"
                        : "border-line bg-white text-ink-soft hover:border-ink-faint hover:bg-court/60"
                    } disabled:opacity-50`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-black leading-snug">{isId ? "Non-Member / Tamu" : "Non-Member / Guest"}</span>
                      {participantType === "NON_MEMBER" && (
                        <span className="openplay-check flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-lime-deep text-paper">
                          <IconCheck className="h-3 w-3" />
                        </span>
                      )}
                    </div>
                    <span className="mt-2 inline-block rounded-full bg-lime px-2 py-0.5 text-xs font-bold tabular-nums text-pine-deep">
                      {quot.non_member_count}/{effectiveMaxNonMembers}
                    </span>
                    <p className="text-xs font-normal leading-relaxed text-ink-soft mt-2">
                      {bonusNonMemberSlots > 0
                        ? isId
                          ? `${quot.max_non_members} slot + ${bonusNonMemberSlots} sisa member`
                          : `${quot.max_non_members} slots + ${bonusNonMemberSlots} member leftover`
                        : sess.member_registration_closes_at
                          ? isId
                            ? `${quot.max_non_members} slot (+ sisa member setelah cutoff)`
                            : `${quot.max_non_members} slots (+ member leftover after cutoff)`
                          : isId
                            ? `${quot.max_non_members} slot non-member`
                            : `${quot.max_non_members} non-member slots`}
                    </p>
                  </button>
                </div>
              </div>

              {/* Notice for Member Deadline / Quota Transfer */}
              {!isClosed && !isUpcoming && isMemberClosed && (
                <div className="bg-court border border-line rounded-xl p-3.5 text-sm text-ink">
                  <p className="font-semibold">
                    {isId
                      ? "Batas pendaftaran khusus Member telah berakhir."
                      : "Member registration deadline has ended."}
                  </p>
                  <p className="mt-0.5">
                    {bonusNonMemberSlots > 0
                      ? isId
                        ? `${bonusNonMemberSlots} sisa slot member ditambahkan ke kuota non-member (total ${effectiveMaxNonMembers} slot) hingga ${formatGmt7DateTime(sess.registration_closes_at, lang)}.`
                        : `${bonusNonMemberSlots} remaining member slots have been added to non-member quota (${effectiveMaxNonMembers} total slots) until ${formatGmt7DateTime(sess.registration_closes_at, lang)}.`
                      : isId
                        ? `Pendaftaran non-member tetap dibuka hingga ${formatGmt7DateTime(sess.registration_closes_at, lang)}.`
                        : `Non-member registration remains open until ${formatGmt7DateTime(sess.registration_closes_at, lang)}.`}
                  </p>
                </div>
              )}

              {/* Form Input: Member */}
              {participantType === "MEMBER" && (
                <div className="space-y-2">
                  <label htmlFor="register-member" className="block text-sm font-bold text-ink">
                    {isId ? "Pilih Nama Member Anda:" : "Select Your Member Name:"}
                  </label>
                  {eligibleMembers.length === 0 ? (
                    <div className="p-3.5 bg-court/60 border border-line rounded-xl text-sm text-ink-soft">
                      {pMembersData?.length === 0
                        ? (isId ? "Tidak ada member terdaftar di periode ini." : "No period members found.")
                        : (isId ? "Semua member periode sudah terdaftar atau belum bayar komitmen." : "All eligible members have already registered or haven't paid commitment fee.")}
                    </div>
                  ) : (
                    <PlayerPopPicker
                      id="register-member"
                      ariaLabel={isId ? "Pilih Nama Member Anda" : "Select Your Member Name"}
                      value={selectedMemberId}
                      onChange={(id) => setSelectedMemberId(id)}
                      players={eligibleMembers}
                      placeholder={isId ? "-- Pilih Nama Member Periode --" : "-- Select Period Member --"}
                      searchPlaceholder={isId ? "Cari nama member..." : "Search member name..."}
                      emptyText={isId ? "Tidak ada nama member yang cocok." : "No matching member name."}
                      disabled={isMemberClosed}
                      isId={isId}
                    />
                  )}
                </div>
              )}

              {/* Form Input: Non-Member */}
              {participantType === "NON_MEMBER" && (
                <div className="space-y-2">
                  <label htmlFor="register-non-member" className="block text-sm font-bold text-ink">
                    {isId ? "Pilih Nama Pemain:" : "Select Player Name:"}
                  </label>
                  {eligibleNonMembers.length === 0 ? (
                    <div className="p-3.5 bg-court/60 border border-line rounded-xl text-sm text-ink-soft">
                      {isId
                        ? "Belum ada pemain non-member yang tersedia di daftar. Hubungi admin untuk menambahkan nama baru."
                        : "No non-member players available in the list yet. Contact an admin to add a new player."}
                    </div>
                  ) : (
                    <PlayerPopPicker
                      id="register-non-member"
                      ariaLabel={isId ? "Pilih Nama Pemain" : "Select Player Name"}
                      value={selectedNonMemberId}
                      onChange={(id) => setSelectedNonMemberId(id)}
                      players={eligibleNonMembers}
                      placeholder={isId ? "-- Pilih Nama Pemain Non-Member --" : "-- Select Non-Member Player --"}
                      searchPlaceholder={isId ? "Cari nama pemain..." : "Search player name..."}
                      emptyText={isId ? "Tidak ada nama pemain yang cocok." : "No matching player name."}
                      disabled={isNonMemberClosed}
                      isId={isId}
                    />
                  )}
                </div>
              )}

              {/* Status indicator before submitting: icon plus words, so
                  the state never relies on color alone. */}
              <div className="rounded-xl border border-line bg-court/60 p-3.5 text-sm">
                {isSelectedSlotFull ? (
                  isWaitingAvailable ? (
                    <p className="flex items-start gap-2 font-medium text-amber-900">
                      <IconInfo className="mt-0.5 h-5 w-5 shrink-0" />
                      <span>
                        {isId
                          ? `Slot ${participantType === "MEMBER" ? "member" : "non-member"} sudah penuh (${participantType === "MEMBER" ? quot.max_members : effectiveMaxNonMembers} pemain). Pendaftaran Anda akan masuk ke Waiting List (Antrian #${quot.waiting_count + 1}).`
                          : `${participantType === "MEMBER" ? "Member" : "Non-member"} slots are full (${participantType === "MEMBER" ? quot.max_members : effectiveMaxNonMembers} players). You will be placed in the Waiting List (Queue #${quot.waiting_count + 1}).`}
                      </span>
                    </p>
                  ) : (
                    <p className="flex items-start gap-2 font-medium text-red-800">
                      <IconAlert className="mt-0.5 h-5 w-5 shrink-0" />
                      <span>
                        {isId
                          ? "Semua slot utama dan antrian waiting list telah terisi penuh."
                          : "Both main slots and waiting list are completely full."}
                      </span>
                    </p>
                  )
                ) : (
                  <p className="flex items-start gap-2 font-medium text-ink">
                    <IconCheck className="mt-0.5 h-5 w-5 shrink-0 text-pine" />
                    <span>
                      {isId
                        ? "Slot pendaftaran utama tersedia. Anda akan langsung terdaftar sebagai peserta aktif."
                        : "Main slots available. You will be registered directly as an active player."}
                    </span>
                  </p>
                )}
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={
                  isClosed ||
                  isUpcoming ||
                  isRegistering ||
                  (participantType === "MEMBER" && isMemberClosed) ||
                  (participantType === "NON_MEMBER" && isNonMemberClosed) ||
                  (isSelectedSlotFull && !isWaitingAvailable) ||
                  (participantType === "MEMBER" && (!selectedMemberId || eligibleMembers.length === 0)) ||
                  (participantType === "NON_MEMBER" && (!selectedNonMemberId || eligibleNonMembers.length === 0))
                }
                className="min-h-12 w-full rounded-xl bg-pine px-4 py-3 text-base font-black text-paper shadow-sm transition-colors hover:bg-pine-deep active:bg-pine-deep disabled:opacity-50 disabled:shadow-none"
              >
                {isRegistering
                  ? isId ? "Memproses pendaftaran..." : "Registering..."
                  : isSelectedSlotFull && isWaitingAvailable
                    ? isId ? `Daftar ke Waiting List (Antrian #${quot.waiting_count + 1})` : `Join Waiting List (Queue #${quot.waiting_count + 1})`
                    : isId ? "Daftar Open Play Sekarang" : "Register for Open Play"}
              </button>
            </form>
          )}

          {/* Cancellation tab */}
          {activeTab === "cancel" && (
            <form onSubmit={handleCancel} role="tabpanel" aria-label={isId ? "Pembatalan" : "Cancel"} className="space-y-4">
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 text-sm leading-relaxed text-amber-900 space-y-1.5">
                <p className="font-bold">
                  {isId ? "Aturan Pengajuan Pembatalan:" : "Cancellation Policy:"}
                </p>
                <p>
                  {isId
                    ? "Pengajuan pembatalan slot utama akan ditinjau oleh Admin. Setelah disetujui, pemain di waiting list berikutnya akan otomatis mengisi slot yang Anda tinggalkan."
                    : "Active slot cancellation requests are reviewed by an Admin. Once approved, the next waiting list player is automatically promoted to your slot."}
                </p>
                <p className="text-xs text-amber-900">
                  {isId
                    ? "Catatan: Pembatalan bagi pemain yang berada di status Waiting List akan langsung disetujui otomatis."
                    : "Note: Cancellations for players on the Waiting List are approved automatically."}
                </p>
              </div>

              <div>
                <label htmlFor="cancel-player" className="block text-sm font-bold text-ink mb-2">
                  {isId ? "Pilih Nama Pemain Anda:" : "Select Your Player Name:"}
                </label>
                {allActiveParticipants.length === 0 ? (
                  <p className="text-sm text-ink-soft bg-court/60 p-3.5 rounded-xl border border-line">
                    {isId ? "Belum ada pemain terdaftar." : "No players registered yet."}
                  </p>
                ) : (
                  <PlayerPopPicker
                    id="cancel-player"
                    value={cancelPlayerId}
                    onChange={setCancelPlayerId}
                    players={allActiveParticipants.map((p) => ({
                      id: p.player_id,
                      name: p.player_name,
                      gender: p.gender ?? genderByPlayerId.get(p.player_id) ?? null,
                      suffix:
                        p.type === "WAITING"
                          ? "Waiting List"
                          : p.type === "MEMBER"
                            ? "Member"
                            : "Non-Member",
                    }))}
                    placeholder={
                      isId
                        ? "-- Pilih Nama Pemain Terdaftar --"
                        : "-- Select Registered Player --"
                    }
                    searchPlaceholder={
                      isId ? "Cari nama pemain..." : "Search player name..."
                    }
                    emptyText={
                      isId
                        ? "Tidak ada nama pemain yang cocok."
                        : "No matching player name."
                    }
                    disabled={isCancelling}
                    isId={isId}
                    ariaLabel={
                      isId ? "Pilih nama pemain pembatalan" : "Select cancellation player"
                    }
                  />
                )}
              </div>

              <div>
                <label htmlFor="cancel-reason" className="block text-sm font-bold text-ink mb-2">
                  {isId ? "Alasan Pembatalan *" : "Cancellation Reason *"}
                </label>
                <textarea
                  id="cancel-reason"
                  rows={3}
                  required
                  placeholder={isId ? "Contoh: Ada keperluan keluarga mendadak..." : "e.g. Urgent family matter..."}
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  className="w-full rounded-xl border border-line bg-white px-3.5 py-3 text-base text-ink placeholder:text-ink-soft focus:border-pine sm:text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={isCancelling || !cancelPlayerId || !cancelReason.trim()}
                className="min-h-12 w-full rounded-xl bg-red-700 px-4 py-3 text-base font-black text-white transition-colors hover:bg-red-800 active:bg-red-900 disabled:opacity-50"
              >
                {isCancelling
                  ? isId ? "Mengirim pengajuan..." : "Submitting..."
                  : isId ? "Kirim Pengajuan Pembatalan" : "Submit Cancellation Request"}
              </button>
            </form>
          )}

          {activeTab === "absent" && (
            <form onSubmit={handleMarkAbsent} role="tabpanel" aria-label={isId ? "Tidak Hadir" : "Mark Absent"} className="space-y-4">
              <p className="text-sm leading-relaxed text-ink-soft">
                {isId
                  ? "Hanya member yang belum join sesi ini yang bisa dipilih. Jika sudah terdaftar, ajukan pembatalan lewat tab Pembatalan. Slot member berkurang satu dan kuota non-member bertambah satu."
                  : "Only members who have not joined this session can be selected. If already registered, request cancellation from the Cancellation tab. The member quota decreases by one and the non-member quota increases by one."}
              </p>

              <div>
                <label htmlFor="absent-member" className="block text-sm font-bold text-ink mb-2">
                  {isId ? "Nama Member Anda" : "Your member name"}
                </label>
                <PlayerPopPicker
                  value={absentPlayerId}
                  onChange={setAbsentPlayerId}
                  players={eligibleAbsentMembers}
                  placeholder={
                    eligibleAbsentMembers.length === 0
                      ? isId ? "Tidak ada member periode yang bisa dipilih" : "No eligible period members"
                      : isId ? "-- Pilih nama Anda --" : "-- Select your name --"
                  }
                  searchPlaceholder={isId ? "Cari nama member..." : "Search member name..."}
                  emptyText={isId ? "Tidak ada nama member yang cocok." : "No matching member name."}
                  disabled={!isRegistrationOpen || isMarkingAbsent || eligibleAbsentMembers.length === 0}
                  isId={isId}
                  ariaLabel={isId ? "Nama Member Anda" : "Your member name"}
                  id="absent-member"
                />
              </div>

              {!isRegistrationOpen && (
                <p className="text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-xl p-3">
                  {isId
                    ? "Penandaan tidak hadir hanya tersedia selama pendaftaran masih dibuka."
                    : "Absence can only be marked while registration is open."}
                </p>
              )}

              <button
                type="submit"
                disabled={!isRegistrationOpen || isMarkingAbsent || !absentPlayerId}
                className="min-h-12 w-full rounded-xl bg-red-700 px-4 py-3 text-base font-black text-white transition-colors hover:bg-red-800 active:bg-red-900 disabled:opacity-50"
              >
                {isMarkingAbsent
                  ? isId ? "Mencatat ketidakhadiran..." : "Recording absence..."
                  : isId ? "Tandai Saya Tidak Hadir" : "Mark Me Absent"}
              </button>
            </form>
          )}
        </section>

        {/* Admin note: calm surface, full text kept. It sits after the
            form on mobile and in the reading column on desktop; the hero
            links here when session time only exists in this note. */}
        {sess.admin_note && (
          <section
            id="catatan-admin"
            aria-label={isId ? "Catatan Admin" : "Admin Note"}
            className="openplay-rise openplay-delay-3 min-w-0 max-w-full scroll-mt-24 rounded-3xl border border-line bg-court/50 p-5 space-y-2 sm:p-6 lg:col-start-1 lg:row-start-2"
          >
            <h2 className="flex items-center gap-2 text-base font-bold text-ink">
              <IconInfo className="h-5 w-5 shrink-0 text-pine" />
              {isId ? "Catatan Admin / S&K" : "Admin Note / T&C"}
            </h2>
            <RichTextContent html={sess.admin_note} className="max-w-prose break-words text-sm leading-relaxed text-ink [overflow-wrap:anywhere]" />
          </section>
        )}

        {/* Live Roster of Participants */}
        <section
          aria-label={isId ? "Daftar Peserta Terdaftar" : "Registered Players Roster"}
          className={`openplay-rise openplay-delay-4 min-w-0 max-w-full rounded-3xl border border-line bg-white p-5 shadow-card space-y-4 sm:p-6 lg:col-start-1 ${
            sess.admin_note ? "lg:row-start-3" : "lg:row-start-2"
          }`}
        >
          <div className="flex flex-col gap-3 border-b border-line pb-4">
            <div>
              <h2 className="text-lg font-black text-ink">
                {isId ? "Daftar Peserta Terdaftar" : "Registered Players Roster"}
              </h2>
              <p className="mt-0.5 text-sm text-ink-soft">
                {isId
                  ? `${totalActive} peserta aktif · ${quot.waiting_count} waiting list · ${partsData.absent_members?.length ?? 0} tidak hadir`
                  : `${totalActive} active players · ${quot.waiting_count} waiting list · ${partsData.absent_members?.length ?? 0} absent`}
              </p>
            </div>

            {/* Filter pills: one swipeable row on mobile (48px targets,
                no wrapping into a tall block), wrapping on larger
                screens. Active state is a filled pill so it reads
                without relying on text color alone. */}
            <div className="-mx-5 flex max-w-[calc(100%+2.5rem)] items-center gap-2 overflow-x-auto px-5 pb-1 text-sm font-bold [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
              <button
                type="button"
                aria-pressed={rosterFilter === "ALL"}
                onClick={() => setRosterFilter("ALL")}
                className={`min-h-12 shrink-0 rounded-full border px-4 py-2 transition-colors whitespace-nowrap ${
                  rosterFilter === "ALL"
                    ? "border-pine bg-pine text-paper"
                    : "border-line bg-white text-ink-soft hover:border-ink-faint hover:text-ink active:bg-court"
                }`}
              >
                {isId ? "Semua" : "All"} ({allRosterItems.length})
              </button>
              <button
                type="button"
                aria-pressed={rosterFilter === "MEMBER"}
                onClick={() => setRosterFilter("MEMBER")}
                className={`min-h-12 shrink-0 rounded-full border px-4 py-2 transition-colors whitespace-nowrap ${
                  rosterFilter === "MEMBER"
                    ? "border-pine bg-pine text-paper"
                    : "border-line bg-white text-ink-soft hover:border-ink-faint hover:text-ink active:bg-court"
                }`}
              >
                Member ({quot.member_count})
              </button>
              <button
                type="button"
                aria-pressed={rosterFilter === "ABSENT"}
                onClick={() => setRosterFilter("ABSENT")}
                className={`min-h-12 shrink-0 rounded-full border px-4 py-2 transition-colors whitespace-nowrap ${
                  rosterFilter === "ABSENT"
                    ? "border-pine bg-pine text-paper"
                    : "border-line bg-white text-ink-soft hover:border-ink-faint hover:text-ink active:bg-court"
                }`}
              >
                {isId ? "Tidak Hadir Member" : "Absent Members"} ({partsData.absent_members?.length ?? 0})
              </button>
              <button
                type="button"
                aria-pressed={rosterFilter === "NON_MEMBER"}
                onClick={() => setRosterFilter("NON_MEMBER")}
                className={`min-h-12 shrink-0 rounded-full border px-4 py-2 transition-colors whitespace-nowrap ${
                  rosterFilter === "NON_MEMBER"
                    ? "border-pine bg-pine text-paper"
                    : "border-line bg-white text-ink-soft hover:border-ink-faint hover:text-ink active:bg-court"
                }`}
              >
                Non-Member ({quot.non_member_count})
              </button>
              <button
                type="button"
                aria-pressed={rosterFilter === "WAITING"}
                onClick={() => setRosterFilter("WAITING")}
                className={`min-h-12 shrink-0 rounded-full border px-4 py-2 transition-colors whitespace-nowrap ${
                  rosterFilter === "WAITING"
                    ? "border-pine bg-pine text-paper"
                    : "border-line bg-white text-ink-soft hover:border-ink-faint hover:text-ink active:bg-court"
                }`}
              >
                Waiting ({quot.waiting_count})
              </button>
            </div>
          </div>

          {rosterItems.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-10 text-center">
              <IconShuttle className="h-8 w-8 text-ink-faint" />
              <p className="text-sm text-ink-soft">
                {isId ? "Belum ada pemain dalam daftar ini." : "No players in this list yet."}
              </p>
            </div>
          ) : (
            <>
            {/* Mobile roster: readable rows, never a sideways table. */}
            <ul className="divide-y divide-line/70 sm:hidden">
              {rosterItems.map((item, idx) => (
                <li key={item.id} className="flex items-start gap-3 py-3.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-court text-sm font-black tabular-nums text-pine-deep">
                    {idx + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-base font-bold text-ink">{item.name}</p>
                    <p className="mt-0.5 text-xs tabular-nums text-ink-soft">
                      {formatGmt7DateTime(item.time, lang)}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {item.isMember ? (
                        <span className="inline-flex rounded-full bg-court px-2.5 py-1 text-xs font-bold text-pine-deep">
                          Member
                        </span>
                      ) : (
                        <span className="inline-flex rounded-full bg-lime/30 px-2.5 py-1 text-xs font-bold text-ink">
                          Non-Member
                        </span>
                      )}
                      {item.isWaiting ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900">
                          <span className="h-1.5 w-1.5 rounded-full bg-amber-600" aria-hidden="true" />
                          Waiting List #{item.waitingPos ?? idx + 1}
                        </span>
                      ) : (
                        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${statusClass(item.status)}`}>
                          {statusLabel(item.status, lang)}
                        </span>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <div className="hidden overflow-x-auto sm:-mx-6 sm:block sm:px-6">
              <table className="w-full min-w-[34rem] border-collapse text-left text-sm">
                <thead className="border-b border-line bg-court/60 text-ink-soft">
                  <tr>
                    <th scope="col" className="w-12 px-3 py-3 text-center text-xs font-bold uppercase tracking-wide">#</th>
                    <th scope="col" className="px-3 py-3 text-xs font-bold uppercase tracking-wide">{isId ? "Nama Pemain" : "Player Name"}</th>
                    <th scope="col" className="px-3 py-3 text-xs font-bold uppercase tracking-wide">{isId ? "Tipe" : "Type"}</th>
                    <th scope="col" className="px-3 py-3 text-xs font-bold uppercase tracking-wide">{isId ? "Status" : "Status"}</th>
                    <th scope="col" className="px-3 py-3 text-right text-xs font-bold uppercase tracking-wide">{isId ? "Waktu Daftar" : "Joined"}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/70">
                  {rosterItems.map((item, idx) => (
                    <tr key={item.id} className="transition-colors hover:bg-court/50">
                      <td className="px-3 py-3 text-center tabular-nums text-ink-soft">{idx + 1}</td>
                      <td className="px-3 py-3 font-bold text-ink">{item.name}</td>
                      <td className="px-3 py-3">
                        {item.isMember ? (
                          <span className="inline-flex rounded-full bg-court px-2.5 py-1 text-xs font-bold text-pine-deep">
                            Member
                          </span>
                        ) : (
                          <span className="inline-flex rounded-full bg-lime/30 px-2.5 py-1 text-xs font-bold text-ink">
                            Non-Member
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3">
                        {item.isWaiting ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900">
                            <span className="h-1.5 w-1.5 rounded-full bg-amber-600" aria-hidden="true" />
                            Waiting List #{item.waitingPos ?? idx + 1}
                          </span>
                        ) : (
                          <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${statusClass(item.status)}`}>
                            {statusLabel(item.status, lang)}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3 text-right text-xs tabular-nums text-ink-soft">
                        {formatGmt7DateTime(item.time, lang)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            </>
          )}
        </section>

        {/* Shareable WhatsApp / Text List Template */}
        <section
          aria-label={isId ? "Template Salin Daftar Peserta (WhatsApp)" : "Shareable Participant List Template"}
          className={`openplay-rise openplay-delay-5 min-w-0 max-w-full rounded-3xl border border-line bg-white p-5 shadow-card space-y-4 sm:p-6 lg:col-start-1 ${
            sess.admin_note ? "lg:row-start-4" : "lg:row-start-3"
          }`}
        >
          <div className="flex flex-col gap-3 border-b border-line pb-4">
            <div>
              <h2 className="text-lg font-black text-ink">
                {isId ? "Template Salin Daftar Peserta (WhatsApp)" : "Shareable Participant List Template"}
              </h2>
              <p className="mt-0.5 text-sm leading-relaxed text-ink-soft">
                {isId
                  ? "Otomatis mengikuti tanggal sesi & peserta terdaftar. Salin teks di bawah untuk dikirim ke grup WhatsApp."
                  : "Automatically updates with session date & joined participants. Copy from the text area to share on WhatsApp or other platforms."}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div
                role="group"
                aria-label={isId ? "Bahasa template" : "Template language"}
                className="inline-flex items-center gap-1 rounded-xl border border-line bg-court p-1 text-sm font-bold"
              >
                <button
                  type="button"
                  aria-pressed={templateLang === "id"}
                  onClick={() => setTemplateLang("id")}
                  className={`min-h-12 min-w-12 rounded-lg px-3 py-2 transition-colors ${
                    templateLang === "id" ? "bg-pine text-paper" : "text-ink-soft hover:text-ink active:bg-white/70"
                  }`}
                >
                  ID
                </button>
                <button
                  type="button"
                  aria-pressed={templateLang === "en"}
                  onClick={() => setTemplateLang("en")}
                  className={`min-h-12 min-w-12 rounded-lg px-3 py-2 transition-colors ${
                    templateLang === "en" ? "bg-pine text-paper" : "text-ink-soft hover:text-ink active:bg-white/70"
                  }`}
                >
                  EN
                </button>
              </div>

              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(shareTemplateText);
                  } catch {
                    if (templateTextareaRef.current) {
                      templateTextareaRef.current.select();
                      document.execCommand("copy");
                    }
                  }
                  setCopiedTemplate(true);
                  setTimeout(() => setCopiedTemplate(false), 2000);
                }}
                className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl border border-line bg-white px-4 py-2 text-sm font-bold text-ink transition-colors hover:border-ink-faint hover:bg-court/60 active:bg-court sm:flex-none"
              >
                {copiedTemplate ? (
                  <>
                    <IconCheck className="h-4 w-4 text-emerald-700" />
                    <span className="text-emerald-800">{isId ? "Tersalin!" : "Copied!"}</span>
                  </>
                ) : (
                  <>
                    <IconCopy className="h-4 w-4 text-ink-soft" />
                    <span>{isId ? "Salin Teks" : "Copy Text"}</span>
                  </>
                )}
              </button>

              <a
                href={`https://wa.me/?text=${encodeURIComponent(shareTemplateText)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-emerald-800 active:bg-emerald-900 sm:flex-none"
              >
                <span>{isId ? "Kirim ke WhatsApp" : "Send via WhatsApp"}</span>
              </a>
            </div>
          </div>

          <textarea
            ref={templateTextareaRef}
            readOnly
            aria-label={isId ? "Template daftar peserta mabar" : "Mabar participant list template"}
            rows={Math.max(8, shareTemplateText.split("\n").length + 1)}
            value={shareTemplateText}
            onFocus={(e) => e.currentTarget.select()}
            className="max-h-60 w-full min-w-0 max-w-full resize-y overflow-auto rounded-xl border border-line bg-court/50 p-4 font-mono text-sm leading-relaxed text-ink focus:border-pine sm:max-h-none"
          />
        </section>
        </div>

        <footer className="flex items-center justify-center gap-1.5 pt-1 text-sm font-medium text-ink-soft">
          <IconEye className="h-4 w-4" />
          <span className="tabular-nums">{sess.view_count ?? 0}</span>
          <span>{isId ? "dilihat" : "views"}</span>
        </footer>
      </main>

      {/* Mobile sticky bar: slot state plus one jump to the form, so the
          primary action is never three screens away. Bottom padding on
          the page keeps the footer reachable above it. */}
      <div
        aria-hidden={isActionPanelVisible}
        className={`fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 backdrop-blur transition-[transform,opacity] duration-300 ease-out lg:hidden ${
          isActionPanelVisible
            ? "pointer-events-none translate-y-[110%] opacity-0"
            : "openplay-sticky-bar translate-y-0 opacity-100"
        }`}
      >
        <div className="mx-auto flex w-full min-w-0 max-w-6xl items-center gap-3 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <div className="min-w-0 shrink-0">
            <span className="block text-xs font-bold uppercase tracking-wide text-ink-soft">
              {isId ? "Total Terisi" : "Total Active"}
            </span>
            <span className="block text-lg font-black leading-tight tabular-nums text-ink">
              {totalActive}
              <span className="text-sm font-semibold text-ink-soft"> / {maxActive}</span>
            </span>
          </div>
          <a
            href="#open-play-action"
            tabIndex={isActionPanelVisible ? -1 : undefined}
            className="openplay-cta flex min-h-12 flex-1 items-center justify-center rounded-xl bg-pine px-4 py-3 text-center text-base font-black text-paper shadow-sm transition-colors hover:bg-pine-deep active:bg-pine-deep"
          >
            {t("openPlay.goToRegistrationForm")}
          </a>
        </div>
      </div>
      <AnimatePresence>
        {isJoinConfirmOpen && (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center bg-pine-deep/70 p-4 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.2 }}
            onClick={() => { if (!isRegistering) setIsJoinConfirmOpen(false); }}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby={joinConfirmTitleId}
              className="relative w-[calc(100vw-32px)] max-w-sm rounded-[32px] bg-white p-6 text-center shadow-2xl sm:max-w-md"
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.9, y: 24 }}
              animate={reduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: 12 }}
              transition={reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 320, damping: 26 }}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                aria-label={t("openPlay.confirmJoinNo")}
                disabled={isRegistering}
                onClick={() => setIsJoinConfirmOpen(false)}
                className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-paper text-ink-soft transition-colors hover:bg-court disabled:opacity-50"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" className="h-4 w-4" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
              <motion.div
                className="mx-auto mb-4 flex h-28 w-28 items-center justify-center overflow-hidden rounded-full bg-paper"
                animate={reduceMotion ? undefined : { y: [0, -5, 0] }}
                transition={reduceMotion ? undefined : { duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
              >
                <img src={fixMabarIcon} alt="" className="h-full w-full object-cover" />
              </motion.div>
              <h2 id={joinConfirmTitleId} className="text-xl font-black leading-snug text-ink">
                {t("openPlay.confirmJoinTitle")}
              </h2>
              <p className="mt-2 text-sm font-semibold text-ink-soft">
                {(participantType === "MEMBER"
                  ? isId ? "Member Periode" : "Period Member"
                  : isId ? "Non-Member / Tamu" : "Non-Member / Guest")}
                {" · "}
                {formatGmt7DateTime(sess.date, lang).split(",")[0]}
              </p>
              <div className="mt-6 flex gap-3">
                <button
                  type="button"
                  disabled={isRegistering}
                  onClick={() => setIsJoinConfirmOpen(false)}
                  className="min-h-12 flex-1 whitespace-nowrap rounded-full border-2 border-line bg-white px-4 text-base font-black text-ink transition-colors hover:bg-paper disabled:opacity-50"
                >
                  {t("openPlay.confirmJoinNo")}
                </button>
                <button
                  type="button"
                  autoFocus
                  disabled={isRegistering}
                  onClick={confirmRegister}
                  className="flex min-h-12 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-lime px-4 text-base font-black text-pine-deep shadow-sm transition-transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-60"
                >
                  <IconCheck className="h-5 w-5 shrink-0" />
                  {isRegistering ? t("openPlay.confirmJoinBusy") : t("openPlay.confirmJoinYes")}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isJoinSuccessOpen && (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center bg-pine-deep/70 p-4 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.2 }}
            onClick={() => setIsJoinSuccessOpen(false)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby={joinSuccessTitleId}
              className="relative w-[calc(100vw-32px)] max-w-sm rounded-[32px] bg-white p-6 text-center shadow-2xl sm:max-w-md"
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.85, y: 32 }}
              animate={reduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: 12 }}
              transition={reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 300, damping: 22 }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Deterministic confetti dots burst */}
              {!reduceMotion &&
                [
                  { x: -120, y: -90, c: "bg-lime", d: 0 },
                  { x: -80, y: -130, c: "bg-pine", d: 0.05 },
                  { x: -30, y: -150, c: "bg-lime", d: 0.1 },
                  { x: 30, y: -150, c: "bg-pine", d: 0.05 },
                  { x: 80, y: -130, c: "bg-lime", d: 0.1 },
                  { x: 120, y: -90, c: "bg-pine", d: 0 },
                  { x: -140, y: -30, c: "bg-pine", d: 0.08 },
                  { x: 140, y: -30, c: "bg-lime", d: 0.08 },
                ].map((dot, i) => (
                  <motion.span
                    key={i}
                    aria-hidden="true"
                    className={`pointer-events-none absolute left-1/2 top-24 h-2 w-2 rounded-full ${dot.c}`}
                    initial={{ x: 0, y: 0, opacity: 0, scale: 0.4 }}
                    animate={{ x: dot.x, y: dot.y, opacity: [0, 1, 0], scale: 1 }}
                    transition={{ duration: 0.9, delay: 0.15 + dot.d, ease: "easeOut" }}
                  />
                ))}
              <button
                type="button"
                aria-label={t("openPlay.joinSuccessButton")}
                onClick={() => setIsJoinSuccessOpen(false)}
                className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-paper text-ink-soft transition-colors hover:bg-court"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" className="h-4 w-4" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
              <motion.div
                className="mx-auto mb-3 flex h-28 w-28 items-center justify-center overflow-hidden rounded-full bg-paper"
                animate={reduceMotion ? undefined : { y: [0, -8, 0], rotate: [0, -2, 2, 0] }}
                transition={reduceMotion ? undefined : { duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
              >
                <img src={joinSuccessIcon} alt="" className="h-full w-full object-cover" />
              </motion.div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-lime px-3 py-1 text-[11px] font-black uppercase tracking-wider text-pine-deep">
                <IconCheck className="h-3.5 w-3.5" />
                {t("openPlay.joinSuccessBadge")}
              </span>
              <h2 id={joinSuccessTitleId} className="mt-3 text-xl font-black leading-snug text-ink">
                {t("openPlay.joinSuccessTitle")}
              </h2>
              <p className="mt-2 text-sm font-semibold text-ink-soft">
                {(joinSuccessType === "MEMBER"
                  ? isId ? "Member Periode" : "Period Member"
                  : isId ? "Non-Member / Tamu" : "Non-Member / Guest")}
                {" · "}
                {formatGmt7DateTime(sess.date, lang).split(",")[0]}
              </p>
              <button
                type="button"
                autoFocus
                onClick={() => setIsJoinSuccessOpen(false)}
                className="mt-6 flex min-h-12 w-full items-center justify-center whitespace-nowrap rounded-full bg-lime px-4 text-base font-black text-pine-deep shadow-sm transition-transform hover:scale-[1.02] active:scale-[0.98]"
              >
                {t("openPlay.joinSuccessButton")}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      {isAbsentConfirmOpen && selectedAbsentMember && (
        <ConfirmModal
          title={isId ? "Konfirmasi Tidak Hadir" : "Confirm absence"}
          body={
            <p>
              {isId
                ? `${selectedAbsentMember.name} akan ditandai tidak hadir dan satu slot dipindahkan dari member ke non-member. Lanjutkan?`
                : `${selectedAbsentMember.name} will be marked absent and one slot will move from members to non-members. Continue?`}
            </p>
          }
          confirmLabel={isId ? "Ya, Tandai Tidak Hadir" : "Yes, mark absent"}
          cancelLabel={isId ? "Kembali" : "Go back"}
          busy={isMarkingAbsent}
          busyLabel={isId ? "Mencatat ketidakhadiran..." : "Recording absence..."}
          onConfirm={confirmMarkAbsent}
          onCancel={() => setIsAbsentConfirmOpen(false)}
        />
      )}
    </div>
  );
}

// ─── Session List View (When visiting /open-play without ID) ──────────────────

function OpenPlayList() {
  const { lang } = useI18n();
  const isId = lang === "id";

  const { data: sessions, isLoading, isError } = useMabarListQuery("");

  // Filter sessions that are OPEN type or recent
  const openSessions = sessions?.filter((s) => s.type === "OPEN" || s.status === "OPEN") ?? sessions ?? [];

  return (
    <div className="openplay-detail min-h-screen bg-paper text-ink pb-16">
      <header className="border-b border-line bg-white/95 backdrop-blur sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2 flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <span className="truncate text-sm font-black uppercase tracking-wider text-pine">PB Kecebong</span>
            <span className="text-line" aria-hidden="true">/</span>
            <span className="truncate text-sm font-bold text-ink">{isId ? "Jadwal Open Play" : "Open Play Schedule"}</span>
          </div>
          <div className="openplay-lang shrink-0">
            <LanguageSwitcher />
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="text-center max-w-lg mx-auto space-y-2">
          <h1 className="text-2xl font-black text-ink tracking-tight">
            {isId ? "Pendaftaran Open Play PB Kecebong" : "PB Kecebong Open Play Registration"}
          </h1>
          <p className="text-sm text-ink-soft">
            {isId
              ? "Pilih jadwal mabar yang tersedia untuk mendaftar sebagai Member atau Non-Member."
              : "Select an available mabar session to register as a Member or Non-Member."}
          </p>
        </div>

        {isLoading ? (
          <div className="py-12 text-center space-y-3">
            <div className="w-8 h-8 border-3 border-pine border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-sm text-ink-soft">{isId ? "Memuat sesi..." : "Loading sessions..."}</p>
          </div>
        ) : isError || openSessions.length === 0 ? (
          <div className="bg-white rounded-3xl border border-line p-8 text-center space-y-2 shadow-card">
            <p className="text-base font-bold text-ink">
              {isId ? "Belum ada sesi open play yang dibuka." : "No open play sessions available at the moment."}
            </p>
            <p className="text-sm text-ink-soft">
              {isId
                ? "Silakan pantau kembali nanti atau hubungi admin di grup WhatsApp."
                : "Please check back later or contact admin via the WhatsApp group."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {openSessions.map((s: MabarSession) => (
              <div
                key={s.id}
                className="flex flex-col justify-between space-y-4 rounded-3xl border border-line bg-white p-5 shadow-card transition-colors hover:border-pine/60"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-black uppercase tracking-wider text-pine">
                      {s.period_name || "Mabar Open Play"}
                    </span>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${statusClass(s.status)}`}>
                      {s.status}
                    </span>
                  </div>
                  <h3 className="text-lg font-black text-ink">{s.venue_name || "GOR Badminton"}</h3>
                  <div className="space-y-1.5 text-sm text-ink-soft">
                    <p className="flex items-center gap-2">
                      <IconCalendar className="h-4 w-4 shrink-0 text-pine" />
                      <span>{formatGmt7DateTime(s.date, lang).split(",")[0]}</span>
                    </p>
                    {(s.start_time || s.end_time) && (
                      <p className="flex items-center gap-2 tabular-nums">
                        <IconClock className="h-4 w-4 shrink-0 text-pine" />
                        <span>
                          {s.start_time && s.end_time
                            ? `${s.start_time.slice(0, 5)} - ${s.end_time.slice(0, 5)} WIB`
                            : `${(s.start_time || s.end_time || "").slice(0, 5)} WIB`}
                        </span>
                      </p>
                    )}
                  </div>
                </div>

                <Link
                  to={`/open-play/${s.id}`}
                  className="flex min-h-11 w-full items-center justify-center rounded-xl bg-pine px-4 py-2.5 text-center text-sm font-black text-paper transition-colors hover:bg-pine-deep active:bg-pine-deep"
                >
                  {isId ? "Lihat Detail & Daftar" : "View Details & Register"}
                </Link>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
