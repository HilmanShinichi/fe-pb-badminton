import { baseApi } from "./baseApi";
import type {
  AttendanceRow,
  BillRow,
  GenMatch,
  GenerateMatchesResponse,
  GenStrategy,
  MabarCancellationItem,
  MabarRegistrationInfo,
  MabarSession,
  MatchEventDetail,
  MatchEventRow,
  MatchRow,
  Membership,
  Period,
  PeriodAttendanceMatrixResponse,
  Player,
  PlayersPaginatedResponse,
  PlayerCount,
  Product,
  SimpleStatRow,
} from "../types";

export interface AdminUser {
  id: string;
  username: string;
  is_superadmin: boolean;
  permissions: string[];
  created_at: string;
}

export interface DashboardSession {
  id: string;
  type: string;
  date: string;
  period_name: string | null;
  venue_name: string | null;
  court_cost: number;
  revenue: number;
  shuttlecock_used: number;
  shuttlecock_cost: number;
  other_expense?: number;
  profit: number;
  operational_profit?: number;
  status: string;
  bills_total: number;
  bills_paid: number;
  payment_status: string;
}

export interface DashboardScopeCash {
  revenue: number;
  expense: number;
  cash_flow: number;
}

export interface DashboardParams {
  recent_limit?: number;
  recent_offset?: number;
  recent_type?: string;
  recent_q?: string;
}

export interface DashboardData {
  active_period: { id: string | null; name: string | null; members: number };
  upcoming_sessions: DashboardSession[];
  recent_sessions: DashboardSession[];
  recent_total?: number;
  recent_limit?: number;
  recent_offset?: number;
  shuttlecock_stock: number;
  stock_by_purpose: Record<string, number>;
  month_revenue: number;
  month_expense: number;
  month_cash_flow: number;
  month_daily?: DashboardScopeCash;
  month_period?: DashboardScopeCash;
  month_general?: DashboardScopeCash;
  court_fund?: { period_id: string | null; period_name: string | null; planned: number; collected: number; gap: number; remainder?: number; sessions?: { date: string; profit: number; remainder: number }[] };
}

export interface MabarSummary {
  session: MabarSession;
  revenue: number;
  billed_paid: number;
  court_cost: number;
  prepaid_courts: number;
  shuttlecock_used: number;
  shuttlecock_cost: number;
  other_expense: number;
  operating_cost: number;
  profit: number;
  status: string;
  players_present: number;
  players_listed: number;
  no_show: number;
}

export interface MabarPage {
  items: MabarSession[];
  page: number;
  page_size: number;
  total: number;
  total_pages: number;
}

export interface SessionExpenseItem {
  id: string;
  session_id: string;
  category: string;
  amount: number;
  note: string;
  occurred_at: string;
}

export interface PeriodSummary {
  period: Period;
  total_revenue: number;
  billed_revenue: number;
  commitment_total: number;
  member_count: number;
  member_present: number;
  non_member_present: number;
  total_venue_cost: number;
  shuttlecock_usage_cost: number;
  shuttlecock_purchase_cost: number;
  operating_cost: number;
  operating_profit: number;
  status: string;
  cash_in: number;
  cash_out: number;
  cash_flow: number;
  shuttlecock_used: number;
  shuttlecock_stock: number;
  sessions: number;
  avg_profit_per_session: number;
  projection: {
    venue_total: number;
    sessions: number;
    shuttle_per_session: number;
    shuttle_units: number;
    shuttle_cost: number;
    operating_cost: number;
    operating_cost_to_date: number;
    revenue_full: number;
    revenue_billed: number;
    profit_full: number;
    profit_billed: number;
    status_full: string;
  };
}

export interface ShuttlecockMatrix {
  dates: string[];
  rows: Array<{ name: string; cells: Record<string, number>; total: number }>;
  total: number;
  avg_per_session: number;
}

export interface SessionBreakdownRow {
  session_id: string;
  date: string;
  players_present: number;
  revenue: number;
  court_cost: number;
  shuttlecock_used: number;
  shuttlecock_cost: number;
  operating_cost: number;
  profit: number;
  status: string;
}

export interface FinanceSummary {
  total_revenue: number;
  total_expense: number;
  expense_by_category: Record<string, number>;
  venue_cost: number;
  shuttlecock_usage_cost: number;
  operating_cost: number;
  operating_profit: number;
  status: string;
  cash_in: number;
  cash_out: number;
  cash_flow: number;
  shuttlecock_used: number;
}

export interface FinanceTx {
  id: string;
  kind: string;
  category: string;
  player_id: string | null;
  player_name: string | null;
  amount: number;
  note: string | null;
  session_id: string | null;
  occurred_at: string;
}

export interface InventoryTx {
  id: string;
  product_id: string;
  product: string;
  type: string;
  units: number;
  unit_price: number | null;
  session_id: string | null;
  match_id: string | null;
  note: string | null;
  occurred_at: string;
}

export interface AttendanceStats {
  listed: number;
  present: number;
  cancelled: number;
  no_show: number;
  no_show_rate_bp: number;
}

export interface ReportRow {
  [key: string]: string | number | null;
}

export interface InactiveReport {
  threshold_months: number;
  players: ReportRow[];
}

export interface ReportFilterParams {
  scope?: string;
  period_id?: string;
  session_id?: string;
  months?: number;
}

export interface NoShowTrackerIncident {
  attendance_id: string;
  session_id: string;
  session_date: string;
  session_type: string;
  period_name: string;
  venue_name: string;
  player_id: string;
  player_name: string;
  status: string; // "NO_SHOW" | "CANCELLED"
  reason: string;
  listed_at: string;
}

export interface NoShowTrackerPlayer {
  player_id: string;
  player_name: string;
  no_show_count: number;
  cancelled_count: number;
  total_incidents: number;
  total_listed: number;
  rate_bp: number;
  last_incident: string;
  incidents: NoShowTrackerIncident[];
}

export interface NoShowTrackerResponse {
  months: number;
  scope: string;
  total_incidents: number;
  players: NoShowTrackerPlayer[];
  incidents: NoShowTrackerIncident[];
}

export interface NoShowTrackerParams {
  months?: number;
  scope?: string;
  period_id?: string;
  session_id?: string;
  status?: string;
}

export interface RegistrationPlayer {
  id: string;
  name: string;
  phone: string | null;
}

export interface RegisteredMemberItem {
  player_id: string;
  name: string;
  tier?: string;
  joined_at: string;
  status: string;
}

export interface PendingPaymentItem {
  payment_id: string;
  player_id: string;
  name: string;
  paid_at: string | null;
  created_at: string;
  status: string;
}

export interface PeriodRegistrationInfo {
  period: Period & { is_registration_open: boolean };
  current_members: number;
  remaining_slots: number | null;
  is_full: boolean;
  can_register: boolean;
  close_reason?: string;
  eligible_players?: RegistrationPlayer[];
  registered_members?: RegisteredMemberItem[];
  pending_payments?: PendingPaymentItem[];
}

export interface MembershipPayment {
  id: string;
  period_id: string;
  period_name?: string;
  player_id: string;
  player_name?: string;
  player_phone?: string | null;
  base_amount: number;
  unique_code: number;
  total_amount: number;
  status: "WAITING_PAYMENT" | "PENDING" | "PAID" | "FAILED";
  expires_at: string;
  remaining_seconds: number;
  paid_at: string | null;
  proof_url: string | null;
  note: string | null;
  verified_by: string | null;
  verified_at: string | null;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
}

function buildReportQuery(p?: ReportFilterParams | void): string {
  if (!p) return "";
  const qs = new URLSearchParams();
  if (p.scope && p.scope !== "ALL") qs.set("scope", p.scope);
  if (p.period_id) qs.set("period_id", p.period_id);
  if (p.session_id) qs.set("session_id", p.session_id);
  if (p.months) qs.set("months", String(p.months));
  const s = qs.toString();
  return s ? `?${s}` : "";
}

export const api = baseApi.injectEndpoints({
  endpoints: (build) => ({
    dashboard: build.query<DashboardData, DashboardParams | void>({
      query: (p) => {
        const qs = new URLSearchParams();
        if (p?.recent_limit) qs.set("recent_limit", String(p.recent_limit));
        if (p?.recent_offset) qs.set("recent_offset", String(p.recent_offset));
        if (p?.recent_type && p.recent_type !== "ALL") qs.set("recent_type", p.recent_type);
        if (p?.recent_q?.trim()) qs.set("recent_q", p.recent_q.trim());
        const s = qs.toString();
        return `/api/v1/dashboard${s ? `?${s}` : ""}`;
      },
      providesTags: ["Dashboard"],
    }),

    players: build.query<PlayersPaginatedResponse, { q?: string; status?: string; grade?: string; gender?: string; limit?: number; offset?: number }>({
      query: (args) => {
        const qs = new URLSearchParams();
        if (args.q) qs.set("q", args.q);
        if (args.status) qs.set("status", args.status);
        if (args.grade) qs.set("grade", args.grade);
        if (args.gender) qs.set("gender", args.gender);
        if (args.limit) qs.set("limit", String(args.limit));
        if (args.offset !== undefined) qs.set("offset", String(args.offset));
        const s = qs.toString();
        return `/api/v1/players${s ? `?${s}` : ""}`;
      },
      providesTags: ["Players"],
      transformResponse: (baseQueryReturnValue: Player[], meta: any) => {
        // The baseApi unwraps { data, meta } envelope
        // So meta here is the meta object from baseQuery result
        console.log('Transform - baseQueryReturnValue:', baseQueryReturnValue);
        console.log('Transform - meta:', meta);
        
        // Meta is passed through baseApi's return value
        const metaData = meta || {};
        return {
          items: baseQueryReturnValue,
          total: metaData.total ?? baseQueryReturnValue.length,
          limit: metaData.limit ?? 50,
          offset: metaData.offset ?? 0,
        };
      },
    }),
    playersAll: build.query<Player[], void>({
      query: () => "/api/v1/players?limit=200",
      providesTags: ["Players"],
    }),
    createPlayer: build.mutation<Player, { name: string; phone: string | null; notes: string | null; grade?: string | null; gender?: string | null }>({
      query: (body) => ({ url: "/api/v1/players", method: "POST", body }),
      invalidatesTags: ["Players"],
    }),
    updatePlayer: build.mutation<Player, { id: string; name: string; phone: string | null; notes: string | null; grade?: string | null; gender?: string | null }>({
      query: ({ id, ...body }) => ({ url: `/api/v1/players/${id}`, method: "PATCH", body }),
      invalidatesTags: ["Players"],
    }),
    deletePlayer: build.mutation<unknown, string>({
      query: (id) => ({ url: `/api/v1/players/${id}`, method: "DELETE" }),
      invalidatesTags: ["Players"],
    }),

    matchEvents: build.query<MatchEventRow[], void>({
      query: () => "/api/v1/match-events",
      providesTags: ["MatchMaker"],
    }),
    matchEvent: build.query<MatchEventDetail, string>({
      query: (id) => `/api/v1/match-events/${id}`,
      providesTags: (_r, _e, id) => [{ type: "MatchMaker", id }],
    }),
    createMatchEvent: build.mutation<unknown, { name: string; player_ids?: string[]; court_count?: number; base_played?: number; max_rounds?: number; use_referee?: boolean; source_session_id?: string }>({
      query: (body) => ({ url: "/api/v1/match-events", method: "POST", body }),
      invalidatesTags: ["MatchMaker"],
    }),
    updateMatchEvent: build.mutation<unknown, { id: string; body: { name?: string; court_count?: number; base_played?: number; max_rounds?: number; is_public?: boolean; show_grades?: boolean; use_referee?: boolean; source_session_id?: string } }>({
      query: ({ id, body }) => ({ url: `/api/v1/match-events/${id}`, method: "PATCH", body }),
      invalidatesTags: ["MatchMaker"],
    }),
    publicMatchEvents: build.query<{ id: string; name: string; created_at: string; matches: number; max_rounds: number }[], void>({
      query: () => "/api/v1/public/match-events",
    }),
    publicMatchEvent: build.query<MatchEventDetail, string>({
      query: (id) => `/api/v1/public/match-events/${id}`,
    }),
    deleteMatchEvent: build.mutation<unknown, string>({
      query: (id) => ({ url: `/api/v1/match-events/${id}`, method: "DELETE" }),
      invalidatesTags: ["MatchMaker"],
    }),
    generateMatches: build.mutation<GenerateMatchesResponse | GenMatch[], { eventId: string; count: number; topup?: boolean; played_cap?: number; catchup?: boolean; strategy?: GenStrategy }>({
      query: ({ eventId, count, topup, played_cap, catchup, strategy }) => ({ url: `/api/v1/match-events/${eventId}/generate`, method: "POST", body: { count, topup, played_cap, catchup, strategy } }),
      invalidatesTags: (_r, _e, { eventId }) => [{ type: "MatchMaker", id: eventId }, "MatchMaker"],
    }),
    generatePrompt: build.mutation<{ prompt: string; strategy?: GenStrategy }, { eventId: string; played_cap?: number; catchup?: boolean; strategy?: GenStrategy }>({
      query: ({ eventId, played_cap, catchup, strategy }) => ({ url: `/api/v1/match-events/${eventId}/generate-prompt`, method: "POST", body: { played_cap, catchup, strategy } }),
    }),
    generateManual: build.mutation<GenerateMatchesResponse | GenMatch[], { eventId: string; raw: string; played_cap?: number; catchup?: boolean; strategy?: GenStrategy }>({
      query: ({ eventId, raw, played_cap, catchup, strategy }) => ({ url: `/api/v1/match-events/${eventId}/generate-manual`, method: "POST", body: { raw, played_cap, catchup, strategy } }),
      invalidatesTags: (_r, _e, { eventId }) => [{ type: "MatchMaker", id: eventId }, "MatchMaker"],
    }),
    adjustEventCount: build.mutation<PlayerCount, { eventId: string; playerId: string; played_delta: number; refereed_delta: number; max_played?: number | null }>({
      query: ({ eventId, playerId, played_delta, refereed_delta, max_played }) => ({
        url: `/api/v1/match-events/${eventId}/counts/${playerId}`,
        method: "PATCH",
        body: max_played === undefined ? { played_delta, refereed_delta } : { played_delta, refereed_delta, max_played },
      }),
      invalidatesTags: (_r, _e, { eventId }) => [{ type: "MatchMaker", id: eventId }, "MatchMaker"],
    }),
    setEventPlayerLeft: build.mutation<PlayerCount, { eventId: string; playerId: string; left: boolean }>({
      query: ({ eventId, playerId, left }) => ({
        url: `/api/v1/match-events/${eventId}/players/${playerId}/left`,
        method: "PATCH",
        body: { left },
      }),
      invalidatesTags: (_r, _e, { eventId }) => [{ type: "MatchMaker", id: eventId }, "MatchMaker"],
    }),
    addEventPlayers: build.mutation<unknown, { eventId: string; player_ids: string[] }>({
      query: ({ eventId, player_ids }) => ({ url: `/api/v1/match-events/${eventId}/players`, method: "POST", body: { player_ids } }),
      invalidatesTags: (_r, _e, { eventId }) => [{ type: "MatchMaker", id: eventId }, "MatchMaker", "Players"],
    }),
    updateGenMatch: build.mutation<GenMatch, { id: string; body: { team1?: string[]; team2?: string[]; status?: string; court?: number; shuttlecock_used?: number; referee_id?: string | null } }>({
      query: ({ id, body }) => ({ url: `/api/v1/generated-matches/${id}`, method: "PATCH", body }),
      invalidatesTags: ["MatchMaker"],
    }),
    createGenMatch: build.mutation<GenMatch, { event_id: string; team1: string[]; team2: string[]; court?: number; referee_id?: string | null; status?: string; shuttlecock_used?: number }>({
      query: (body) => ({ url: "/api/v1/generated-matches", method: "POST", body }),
      invalidatesTags: ["MatchMaker"],
    }),
    deleteGenMatch: build.mutation<unknown, string>({
      query: (id) => ({ url: `/api/v1/generated-matches/${id}`, method: "DELETE" }),
      invalidatesTags: ["MatchMaker"],
    }),
    adminUsers: build.query<AdminUser[], void>({
      query: () => "/api/v1/users",
      providesTags: ["AdminUsers"],
    }),
    createAdminUser: build.mutation<AdminUser, { username: string; password: string; permissions?: string[]; is_superadmin?: boolean }>({
      query: (body) => ({ url: "/api/v1/users", method: "POST", body }),
      invalidatesTags: ["AdminUsers"],
    }),
    updateAdminUser: build.mutation<AdminUser, { id: string; body: { permissions?: string[]; is_superadmin?: boolean; password?: string } }>({
      query: ({ id, body }) => ({ url: `/api/v1/users/${id}`, method: "PATCH", body }),
      invalidatesTags: ["AdminUsers"],
    }),
    deleteAdminUser: build.mutation<unknown, string>({
      query: (id) => ({ url: `/api/v1/users/${id}`, method: "DELETE" }),
      invalidatesTags: ["AdminUsers"],
    }),

    periods: build.query<Period[], void>({
      query: () => "/api/v1/periods",
      providesTags: ["Periods"],
    }),
    createPeriod: build.mutation<Period, Record<string, unknown>>({
      query: (body) => ({ url: "/api/v1/periods", method: "POST", body }),
      invalidatesTags: ["Periods", "Dashboard"],
    }),
    updatePeriod: build.mutation<Period, { id: string; body: Record<string, unknown> }>({
      query: ({ id, body }) => ({ url: `/api/v1/periods/${id}`, method: "PATCH", body }),
      invalidatesTags: (_r, _e, { id }) => [
        { type: "Periods", id },
        "Periods",
        { type: "Payments", id },
        { type: "RegistrationInfo", id },
      ],
    }),
    deletePeriod: build.mutation<unknown, { id: string; force?: boolean }>({
      query: ({ id, force }) => ({ url: `/api/v1/periods/${id}${force ? "?force=true" : ""}`, method: "DELETE" }),
      invalidatesTags: ["Periods", "Mabar", "Dashboard"],
    }),
    completePeriod: build.mutation<unknown, string>({
      query: (id) => ({ url: `/api/v1/periods/${id}/complete`, method: "POST" }),
      invalidatesTags: ["Periods", "Dashboard"],
    }),
    periodSummary: build.query<PeriodSummary, string>({
      query: (id) => `/api/v1/periods/${id}/summary`,
      providesTags: (_r, _e, id) => [{ type: "Periods", id }],
    }),
    periodMembers: build.query<Membership[], string>({
      query: (id) => `/api/v1/periods/${id}/members`,
      providesTags: (_r, _e, id) => [{ type: "Members", id }],
    }),
    addMember: build.mutation<unknown, { periodId: string; player_id: string }>({
      query: ({ periodId, ...body }) => ({ url: `/api/v1/periods/${periodId}/members`, method: "POST", body }),
      invalidatesTags: (_r, _e, { periodId }) => [{ type: "Members", id: periodId }],
    }),
    removeMember: build.mutation<unknown, { periodId: string; playerId: string }>({
      query: ({ periodId, playerId }) => ({ url: `/api/v1/periods/${periodId}/members/${playerId}?hard=true`, method: "DELETE" }),
      invalidatesTags: (_r, _e, { periodId }) => [{ type: "Members", id: periodId }, "Mabar", "Dashboard", "Finance"],
    }),
    periodSessions: build.query<MabarSession[], string>({
      query: (id) => `/api/v1/mabar?period_id=${id}`,
      providesTags: ["Mabar"],
    }),
    shuttlecockMatrix: build.query<ShuttlecockMatrix, string>({
      query: (id) => `/api/v1/periods/${id}/shuttlecock-matrix`,
      providesTags: ["Reports"],
    }),
    sessionBreakdown: build.query<SessionBreakdownRow[], string>({
      query: (id) => `/api/v1/periods/${id}/session-breakdown`,
      providesTags: (_r, _e, id) => [{ type: "Periods", id }, "Mabar"],
    }),
    periodAttendanceMatrix: build.query<PeriodAttendanceMatrixResponse, string>({
      query: (id) => `/api/v1/periods/${id}/attendance-matrix`,
      providesTags: (_r, _e, id) => [{ type: "Periods", id }, "Mabar", "Members"],
    }),

    mabarList: build.query<MabarSession[], string>({
      // Arg is a URL query string, e.g. "?type=PERIOD&period_id=<uuid>".
      query: (qs) => `/api/v1/mabar${qs}`,
      providesTags: ["Mabar"],
    }),
    mabarListPage: build.query<MabarPage, { page: number; pageSize: number; type?: string; periodId?: string }>({
      query: ({ page, pageSize, type, periodId }) => {
        const qs = new URLSearchParams();
        qs.set("page", String(page));
        qs.set("page_size", String(pageSize));
        if (type) qs.set("type", type);
        if (periodId) qs.set("period_id", periodId);
        return `/api/v1/mabar?${qs.toString()}`;
      },
      // Tolerate the pre-pagination array response during rollout.
      transformResponse: (response: unknown): MabarPage => {
        if (Array.isArray(response)) {
          const items = response as MabarSession[];
          return { items, page: 1, page_size: items.length, total: items.length, total_pages: 1 };
        }
        return response as MabarPage;
      },
      providesTags: ["Mabar"],
    }),
    createMabar: build.mutation<MabarSession, Record<string, unknown>>({
      query: (body) => ({ url: "/api/v1/mabar", method: "POST", body }),
      invalidatesTags: ["Mabar", "Dashboard"],
    }),
    updateMabar: build.mutation<MabarSession, { id: string; body: Record<string, unknown> }>({
      query: ({ id, body }) => ({ url: `/api/v1/mabar/${id}`, method: "PATCH", body }),
      invalidatesTags: (_r, _e, { id }) => [
        { type: "Mabar", id },
        { type: "RegistrationInfo", id },
        { type: "Billing", id },
        "Mabar",
      ],
    }),
    updateMabarNote: build.mutation<MabarSession, { id: string; admin_note: string | null }>({
      query: ({ id, admin_note }) => ({ url: `/api/v1/mabar/${id}/note`, method: "PATCH", body: { admin_note } }),
      invalidatesTags: (_r, _e, { id }) => [
        { type: "Mabar", id },
        { type: "RegistrationInfo", id },
        "Mabar",
      ],
    }),
    deleteMabar: build.mutation<unknown, { id: string; force?: boolean }>({
      query: ({ id, force }) => ({ url: `/api/v1/mabar/${id}${force ? "?force=true" : ""}`, method: "DELETE" }),
      invalidatesTags: ["Mabar", "Dashboard"],
    }),
    mabarSummary: build.query<MabarSummary, string>({
      query: (id) => `/api/v1/mabar/${id}/summary`,
      providesTags: (_r, _e, id) => [{ type: "Mabar", id }],
    }),

    attendance: build.query<AttendanceRow[], string>({
      query: (id) => `/api/v1/mabar/${id}/attendance`,
      providesTags: (_r, _e, id) => [{ type: "Attendance", id }],
    }),
    setAttendance: build.mutation<
      AttendanceRow[],
      { sessionId: string; players?: Array<{ player_id: string; status: string; is_member?: boolean; no_show_reason?: string }>; present_all?: boolean; seed_members?: boolean }
    >({
      query: ({ sessionId, ...body }) => ({ url: `/api/v1/mabar/${sessionId}/attendance`, method: "POST", body }),
      invalidatesTags: (_r, _e, { sessionId }) => [
        { type: "Attendance", id: sessionId },
        { type: "Mabar", id: sessionId },
        "Reports",
      ],
    }),
    attendanceStats: build.query<AttendanceStats, string>({
      query: (id) => `/api/v1/mabar/${id}/attendance/stats`,
      providesTags: (_r, _e, id) => [{ type: "Attendance", id }],
    }),
    removeAttendance: build.mutation<{ ok: boolean; player_deleted: boolean }, { sessionId: string; playerId: string }>({
      query: ({ sessionId, playerId }) => ({ url: `/api/v1/mabar/${sessionId}/attendance/${playerId}`, method: "DELETE" }),
      invalidatesTags: (_r, _e, { sessionId }) => [
        { type: "Attendance", id: sessionId },
        { type: "Mabar", id: sessionId },
        "Players",
      ],
    }),

    matches: build.query<MatchRow[], string>({
      query: (id) => `/api/v1/mabar/${id}/matches`,
      providesTags: (_r, _e, id) => [{ type: "Matches", id }],
    }),
    createMatch: build.mutation<unknown, { sessionId: string; shuttlecock_used: number; players: Array<{ player_id: string }> }>({
      query: ({ sessionId, ...body }) => ({ url: `/api/v1/mabar/${sessionId}/matches`, method: "POST", body }),
      invalidatesTags: (_r, _e, { sessionId }) => [
        { type: "Matches", id: sessionId },
        { type: "Mabar", id: sessionId },
      ],
    }),
    deleteMatch: build.mutation<unknown, { matchId: string; sessionId: string }>({
      query: ({ matchId }) => ({ url: `/api/v1/matches/${matchId}`, method: "DELETE" }),
      invalidatesTags: (_r, _e, { sessionId }) => [
        { type: "Matches", id: sessionId },
        { type: "Mabar", id: sessionId },
      ],
    }),

    simpleStats: build.query<SimpleStatRow[], string>({
      query: (id) => `/api/v1/mabar/${id}/simple-stats`,
      providesTags: (_r, _e, id) => [{ type: "SimpleStats", id }],
    }),
    saveSimpleStats: build.mutation<
      SimpleStatRow[],
      { sessionId: string; rows: Array<{ player_id: string; play_count: number; shuttlecock_used: number }> }
    >({
      query: ({ sessionId, rows }) => ({ url: `/api/v1/mabar/${sessionId}/simple-stats`, method: "POST", body: { rows } }),
      invalidatesTags: (_r, _e, { sessionId }) => [
        { type: "SimpleStats", id: sessionId },
        { type: "Mabar", id: sessionId },
        { type: "Billing", id: sessionId },
        "Dashboard",
      ],
    }),
    saveAllocation: build.mutation<
      Array<{ product_id: string; product_name: string; units: number }>,
      { sessionId: string; items: Array<{ product_id: string; units: number }> }
    >({
      query: ({ sessionId, items }) => ({ url: `/api/v1/mabar/${sessionId}/shuttlecock-allocation`, method: "POST", body: { items } }),
      invalidatesTags: (_r, _e, { sessionId }) => [
        { type: "Mabar", id: sessionId },
        "Mabar",
        "Inventory",
        "Dashboard",
      ],
    }),

    billing: build.query<BillRow[], string>({
      query: (id) => `/api/v1/mabar/${id}/billing`,
      providesTags: (_r, _e, id) => [{ type: "Billing", id }],
    }),
    generateBilling: build.mutation<BillRow[], string>({
      query: (id) => ({ url: `/api/v1/mabar/${id}/billing`, method: "POST", body: {} }),
      invalidatesTags: (_r, _e, id) => [{ type: "Billing", id }, "Dashboard"],
    }),
    updateBillingStatus: build.mutation<unknown, { sessionId: string; playerId: string; payment_status?: string; payment_method?: string }>({
      query: ({ sessionId, playerId, ...body }) => ({
        url: `/api/v1/mabar/${sessionId}/billing/${playerId}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (_r, _e, { sessionId }) => [
        { type: "Billing", id: sessionId },
        { type: "Mabar", id: sessionId },
        "Dashboard",
      ],
    }),

    sessionExpenses: build.query<SessionExpenseItem[], string>({
      query: (sessionId) => `/api/v1/mabar/${sessionId}/expenses`,
      providesTags: (_r, _e, id) => [{ type: "Mabar", id }, "Finance"],
    }),
    addSessionExpense: build.mutation<
      SessionExpenseItem,
      { sessionId: string; description: string; amount: number; category?: string }
    >({
      query: ({ sessionId, description, amount, category }) => ({
        url: `/api/v1/mabar/${sessionId}/expenses`,
        method: "POST",
        body: { description, amount, category },
      }),
      invalidatesTags: (_r, _e, { sessionId }) => [
        { type: "Mabar", id: sessionId },
        "Finance",
        "Dashboard",
        "Reports",
      ],
    }),
    deleteSessionExpense: build.mutation<void, { sessionId: string; expenseId: string }>({
      query: ({ sessionId, expenseId }) => ({
        url: `/api/v1/mabar/${sessionId}/expenses/${expenseId}`,
        method: "DELETE",
      }),
      invalidatesTags: (_r, _e, { sessionId }) => [
        { type: "Mabar", id: sessionId },
        "Finance",
        "Dashboard",
        "Reports",
      ],
    }),

    products: build.query<Product[], void>({
      query: () => "/api/v1/inventory/shuttlecock",
      providesTags: ["Inventory"],
    }),
    createProduct: build.mutation<Product, Record<string, unknown>>({
      query: (body) => ({ url: "/api/v1/inventory/shuttlecock", method: "POST", body }),
      invalidatesTags: ["Inventory", "Dashboard"],
    }),
    updateProduct: build.mutation<Product, { id: string; body: Record<string, unknown> }>({
      query: ({ id, body }) => ({ url: `/api/v1/inventory/shuttlecock/${id}`, method: "PATCH", body }),
      invalidatesTags: ["Inventory", "Dashboard"],
    }),
    deleteProduct: build.mutation<unknown, { id: string; force?: boolean }>({
      query: ({ id, force }) => ({ url: `/api/v1/inventory/shuttlecock/${id}${force ? "?force=true" : ""}`, method: "DELETE" }),
      invalidatesTags: ["Inventory", "Dashboard"],
    }),
    purchase: build.mutation<unknown, Record<string, unknown>>({
      query: (body) => ({ url: "/api/v1/inventory/shuttlecock/purchase", method: "POST", body }),
      invalidatesTags: ["Inventory", "Finance", "Dashboard"],
    }),
    adjust: build.mutation<unknown, Record<string, unknown>>({
      query: (body) => ({ url: "/api/v1/inventory/shuttlecock/adjustment", method: "POST", body }),
      invalidatesTags: ["Inventory", "Dashboard"],
    }),
    inventoryTx: build.query<InventoryTx[], void>({
      query: () => "/api/v1/inventory/shuttlecock/transactions",
      providesTags: ["Inventory"],
    }),

    financeSummary: build.query<FinanceSummary, string>({
      query: (qs) => `/api/v1/finance/summary${qs}`,
      providesTags: ["Finance"],
    }),
    financeTx: build.query<FinanceTx[], void>({
      query: () => "/api/v1/finance/transactions",
      providesTags: ["Finance"],
    }),
    createRevenue: build.mutation<unknown, Record<string, unknown>>({
      query: (body) => ({ url: "/api/v1/finance/revenue", method: "POST", body }),
      invalidatesTags: ["Finance", "Dashboard", "Mabar", "Members", "Periods"],
    }),
    createExpense: build.mutation<unknown, Record<string, unknown>>({
      query: (body) => ({ url: "/api/v1/finance/expense", method: "POST", body }),
      invalidatesTags: ["Finance", "Dashboard", "Mabar"],
    }),

    venues: build.query<Array<{ id: string; name: string; court_count: number }>, void>({
      query: () => "/api/v1/venues",
    }),
    reportAttendance: build.query<ReportRow[], ReportFilterParams | void>({
      query: (p) => `/api/v1/reports/attendance${buildReportQuery(p)}`,
      providesTags: ["Reports"],
    }),
    reportNoShow: build.query<ReportRow[], ReportFilterParams | void>({
      query: (p) => `/api/v1/reports/no-show${buildReportQuery(p)}`,
      providesTags: ["Reports"],
    }),
    reportShuttlecock: build.query<ReportRow[], ReportFilterParams | void>({
      query: (p) => `/api/v1/reports/shuttlecock${buildReportQuery(p)}`,
      providesTags: ["Reports"],
    }),
    reportPlayerUsage: build.query<ReportRow[], ReportFilterParams | void>({
      query: (p) => `/api/v1/reports/player-usage${buildReportQuery(p)}`,
      providesTags: ["Reports"],
    }),
    reportFinancial: build.query<{ total_revenue: number; total_expense: number; cash_flow: number; revenue_by_source: Record<string, number>; expense_by_category: Record<string, number> }, ReportFilterParams | void>({
      query: (p) => `/api/v1/reports/financial${buildReportQuery(p)}`,
      providesTags: ["Reports"],
    }),
    reportInactive: build.query<InactiveReport, ReportFilterParams | void>({
      query: (p) => `/api/v1/reports/inactive-members${buildReportQuery(p)}`,
      providesTags: ["Reports"],
    }),
    noShowTracker: build.query<NoShowTrackerResponse, NoShowTrackerParams | void>({
      query: (p) => {
        const qs = new URLSearchParams();
        if (p?.months) qs.set("months", String(p.months));
        if (p?.scope && p.scope !== "ALL") qs.set("scope", p.scope);
        if (p?.period_id) qs.set("period_id", p.period_id);
        if (p?.session_id) qs.set("session_id", p.session_id);
        if (p?.status && p.status !== "ALL") qs.set("status", p.status);
        const s = qs.toString();
        return `/api/v1/reports/no-show-tracker${s ? `?${s}` : ""}`;
      },
      providesTags: ["Reports", "Mabar"],
    }),
    deleteNoShowIncident: build.mutation<
      { ok: boolean; action: string; player_deleted?: boolean },
      { attendanceId: string; restorePresent?: boolean }
    >({
      query: ({ attendanceId, restorePresent }) => ({
        url: `/api/v1/reports/no-show-tracker/${attendanceId}${restorePresent ? "?restore_present=true" : ""}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Reports", "Attendance", "Mabar", "Players"],
    }),

    simulatePeriod: build.mutation<Record<string, number | string | Array<Record<string, number>>>, Record<string, unknown>>({
      query: (body) => ({ url: "/api/v1/simulator/period", method: "POST", body }),
    }),
    simulateDaily: build.mutation<Record<string, number | string | Record<string, number>>, Record<string, unknown>>({
      query: (body) => ({ url: "/api/v1/simulator/daily-event", method: "POST", body }),
    }),

    // --- Public registration & payment endpoints ---
    publicRegistrationPeriods: build.query<PeriodRegistrationInfo[], void>({
      query: () => "/api/v1/public/periods",
      providesTags: ["Payments"],
    }),
    publicRegistrationInfo: build.query<PeriodRegistrationInfo, string>({
      query: (id) => `/api/v1/public/periods/${id}/registration`,
      providesTags: (_r, _e, id) => [
        { type: "Payments", id },
        { type: "RegistrationInfo", id },
      ],
    }),
    initiatePayment: build.mutation<MembershipPayment, { periodId: string; player_id: string }>({
      query: ({ periodId, ...body }) => ({ url: `/api/v1/public/periods/${periodId}/payments`, method: "POST", body }),
      invalidatesTags: (_r, _e, { periodId }) => [{ type: "Payments", id: periodId }],
    }),
    getPayment: build.query<MembershipPayment, string>({
      query: (id) => `/api/v1/public/payments/${id}`,
      providesTags: (_r, _e, id) => [{ type: "Payments", id }],
    }),
    // submitPaymentProof uses FormData (multipart), so we use a raw fetch approach
    submitPaymentProof: build.mutation<MembershipPayment, { paymentId: string; periodId: string; formData: FormData }>({
      queryFn: async ({ paymentId, formData }, _api, _extra, baseQuery) => {
        const result = await baseQuery({ url: `/api/v1/public/payments/${paymentId}/proof`, method: "POST", body: formData });
        if (result.error) return { error: result.error };
        return { data: result.data as MembershipPayment };
      },
      invalidatesTags: (_r, _e, { periodId }) => [{ type: "Payments", id: periodId }],
    }),

    // --- Admin payment management ---
    adminPeriodPayments: build.query<MembershipPayment[], { periodId: string; status?: string }>({
      query: ({ periodId, status }) => `/api/v1/periods/${periodId}/payments${status && status !== "ALL" ? `?status=${status}` : ""}`,
      providesTags: (_r, _e, { periodId }) => [{ type: "Payments", id: periodId }],
    }),
    setRegistrationStatus: build.mutation<
      { period_id: string; is_registration_open: boolean; registration_expires_at?: string | null },
      { periodId: string; is_registration_open?: boolean; registration_expires_at?: string | null }
    >({
      query: ({ periodId, ...body }) => ({ url: `/api/v1/periods/${periodId}/registration-status`, method: "PATCH", body }),
      invalidatesTags: (_r, _e, { periodId }) => [
        { type: "Periods", id: periodId },
        "Periods",
        { type: "Payments", id: periodId },
        { type: "RegistrationInfo", id: periodId },
      ],
    }),
    updateRegistrationNotes: build.mutation<{ period_id: string; registration_notes: string | null }, { periodId: string; registration_notes: string | null }>({
      query: ({ periodId, ...body }) => ({ url: `/api/v1/periods/${periodId}/registration-notes`, method: "PATCH", body }),
      invalidatesTags: (_r, _e, { periodId }) => [
        { type: "Periods", id: periodId },
        "Periods",
        { type: "Payments", id: periodId },
        { type: "RegistrationInfo", id: periodId },
      ],
    }),
    verifyPayment: build.mutation<MembershipPayment, { periodId: string; paymentId: string; status: "PAID" | "FAILED"; rejection_reason?: string }>({
      query: ({ periodId, paymentId, ...body }) => ({ url: `/api/v1/periods/${periodId}/payments/${paymentId}/verify`, method: "PATCH", body }),
      invalidatesTags: (_r, _e, { periodId }) => [
        { type: "Payments", id: periodId },
        { type: "Members", id: periodId },
        { type: "RegistrationInfo", id: periodId },
        "Finance",
        "Dashboard",
      ],
    }),
    deletePayment: build.mutation<{ ok: boolean; id: string }, { periodId: string; paymentId: string }>({
      query: ({ periodId, paymentId }) => ({ url: `/api/v1/periods/${periodId}/payments/${paymentId}`, method: "DELETE" }),
      invalidatesTags: (_r, _e, { periodId }) => [
        { type: "Payments", id: periodId },
        { type: "Members", id: periodId },
        { type: "RegistrationInfo", id: periodId },
        { type: "Periods", id: periodId },
        "Periods",
        "Finance",
        "Dashboard",
      ],
    }),

    // --- Mabar Open Play Registration & Cancellations ---
    mabarRegistrationInfo: build.query<MabarRegistrationInfo, string>({
      query: (id) => `/api/v1/public/mabar/${id}/registration`,
      providesTags: (_r, _e, id) => [
        { type: "RegistrationInfo", id },
        { type: "Attendance", id },
      ],
    }),
    recordMabarView: build.mutation<{ view_count: number }, string>({
      query: (id) => ({ url: `/api/v1/public/mabar/${id}/view`, method: "POST" }),
      invalidatesTags: (_r, _e, id) => [{ type: "RegistrationInfo", id }],
    }),
    registerMabar: build.mutation<
      { status: string; is_member: boolean; message: string },
      { sessionId: string; participant_type: string; player_id?: string; player_name?: string; phone?: string }
    >({
      query: ({ sessionId, ...body }) => ({
        url: `/api/v1/public/mabar/${sessionId}/register`,
        method: "POST",
        body,
      }),
      invalidatesTags: (_r, _e, { sessionId }) => [
        { type: "RegistrationInfo", id: sessionId },
        { type: "Attendance", id: sessionId },
        { type: "Mabar", id: sessionId },
        "Mabar",
      ],
    }),
    cancelMabar: build.mutation<
      { message: string },
      { sessionId: string; player_id: string; reason: string }
    >({
      query: ({ sessionId, ...body }) => ({
        url: `/api/v1/public/mabar/${sessionId}/cancel`,
        method: "POST",
        body,
      }),
      invalidatesTags: (_r, _e, { sessionId }) => [
        { type: "RegistrationInfo", id: sessionId },
        { type: "Attendance", id: sessionId },
        { type: "MabarCancellations", id: sessionId },
      ],
    }),
    markMabarAbsent: build.mutation<
      { message: string },
      { sessionId: string; player_id: string }
    >({
      query: ({ sessionId, ...body }) => ({
        url: `/api/v1/public/mabar/${sessionId}/absent`,
        method: "POST",
        body,
      }),
      invalidatesTags: (_r, _e, { sessionId }) => [
        { type: "RegistrationInfo", id: sessionId },
        { type: "Attendance", id: sessionId },
        { type: "Mabar", id: sessionId },
        "Mabar",
      ],
    }),
    mabarCancellations: build.query<MabarCancellationItem[], string>({
      query: (id) => `/api/v1/mabar/${id}/cancellations`,
      providesTags: (_r, _e, id) => [{ type: "MabarCancellations", id }],
    }),
    approveMabarCancellation: build.mutation<
      { message: string; auto_filled_player?: string },
      { sessionId: string; cancellationId: string }
    >({
      query: ({ sessionId, cancellationId }) => ({
        url: `/api/v1/mabar/${sessionId}/cancellations/${cancellationId}/approve`,
        method: "POST",
      }),
      invalidatesTags: (_r, _e, { sessionId }) => [
        { type: "MabarCancellations", id: sessionId },
        { type: "RegistrationInfo", id: sessionId },
        { type: "Attendance", id: sessionId },
        { type: "Mabar", id: sessionId },
        "Mabar",
      ],
    }),
    rejectMabarCancellation: build.mutation<
      { message: string },
      { sessionId: string; cancellationId: string; admin_notes?: string }
    >({
      query: ({ sessionId, cancellationId, ...body }) => ({
        url: `/api/v1/mabar/${sessionId}/cancellations/${cancellationId}/reject`,
        method: "POST",
        body,
      }),
      invalidatesTags: (_r, _e, { sessionId }) => [
        { type: "MabarCancellations", id: sessionId },
      ],
    }),
    updateOpenPlaySession: build.mutation<
      { message: string },
      { id: string; name?: string; description?: string; admin_note?: string | null; status?: string }
    >({
      query: ({ id, ...body }) => ({
        url: `/api/v1/open-play/${id}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (_r, _e, { id }) => [
        { type: "RegistrationInfo", id },
      ],
    }),
    addPlayerManually: build.mutation<
      { message: string; player_id: string; participant_id: string },
      { sessionId: string; player_name: string; phone_number?: string }
    >({
      query: ({ sessionId, ...body }) => ({
        url: `/api/v1/open-play/${sessionId}/add-player`,
        method: "POST",
        body,
      }),
      invalidatesTags: (_r, _e, { sessionId }) => [
        { type: "RegistrationInfo", id: sessionId },
      ],
    }),
  }),
});

export const {
  useDashboardQuery,
  usePlayersQuery,
  usePlayersAllQuery,
  useCreatePlayerMutation,
  useUpdatePlayerMutation,
  useDeletePlayerMutation,
  usePeriodsQuery,
  useCreatePeriodMutation,
  useUpdatePeriodMutation,
  useDeletePeriodMutation,
  useCompletePeriodMutation,
  usePeriodSummaryQuery,
  usePeriodMembersQuery,
  useAddMemberMutation,
  useRemoveMemberMutation,
  useMatchEventsQuery,
  useMatchEventQuery,
  useCreateMatchEventMutation,
  useUpdateMatchEventMutation,
  useDeleteMatchEventMutation,
  useGenerateMatchesMutation,
  useGeneratePromptMutation,
  useGenerateManualMutation,
  useAdjustEventCountMutation,
  useSetEventPlayerLeftMutation,
  useAddEventPlayersMutation,
  useCreateGenMatchMutation,
  useDeleteGenMatchMutation,
  useAdminUsersQuery,
  useCreateAdminUserMutation,
  useUpdateAdminUserMutation,
  useDeleteAdminUserMutation,
  useUpdateGenMatchMutation,
  usePublicMatchEventsQuery,
  usePublicMatchEventQuery,
  usePeriodSessionsQuery,
  useShuttlecockMatrixQuery,
  useSessionBreakdownQuery,
  usePeriodAttendanceMatrixQuery,
  useMabarListQuery,
  useMabarListPageQuery,
  useCreateMabarMutation,
  useUpdateMabarMutation,
  useUpdateMabarNoteMutation,
  useDeleteMabarMutation,
  useMabarSummaryQuery,
  useAttendanceQuery,
  useSetAttendanceMutation,
  useRemoveAttendanceMutation,
  useAttendanceStatsQuery,
  useMatchesQuery,
  useCreateMatchMutation,
  useDeleteMatchMutation,
  useSimpleStatsQuery,
  useSaveSimpleStatsMutation,
  useSaveAllocationMutation,
  useBillingQuery,
  useGenerateBillingMutation,
  useUpdateBillingStatusMutation,
  useSessionExpensesQuery,
  useAddSessionExpenseMutation,
  useDeleteSessionExpenseMutation,
  useProductsQuery,
  useCreateProductMutation,
  useUpdateProductMutation,
  useDeleteProductMutation,
  usePurchaseMutation,
  useAdjustMutation,
  useInventoryTxQuery,
  useFinanceSummaryQuery,
  useFinanceTxQuery,
  useCreateRevenueMutation,
  useCreateExpenseMutation,
  useVenuesQuery,
  useReportAttendanceQuery,
  useReportNoShowQuery,
  useNoShowTrackerQuery,
  useDeleteNoShowIncidentMutation,
  useReportShuttlecockQuery,
  useReportPlayerUsageQuery,
  useReportFinancialQuery,
  useReportInactiveQuery,
  useSimulatePeriodMutation,
  useSimulateDailyMutation,
  usePublicRegistrationPeriodsQuery,
  usePublicRegistrationInfoQuery,
  useInitiatePaymentMutation,
  useGetPaymentQuery,
  useSubmitPaymentProofMutation,
  useAdminPeriodPaymentsQuery,
  useSetRegistrationStatusMutation,
  useUpdateRegistrationNotesMutation,
  useVerifyPaymentMutation,
  useDeletePaymentMutation,
  useMabarRegistrationInfoQuery,
  useRecordMabarViewMutation,
  useRegisterMabarMutation,
  useCancelMabarMutation,
  useMarkMabarAbsentMutation,
  useMabarCancellationsQuery,
  useApproveMabarCancellationMutation,
  useRejectMabarCancellationMutation,
  useUpdateOpenPlaySessionMutation,
  useAddPlayerManuallyMutation,
} = api;
