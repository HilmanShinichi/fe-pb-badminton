import { useEffect, useMemo, useState } from "react";
import { skipToken } from "@reduxjs/toolkit/query";
import { dateDmy, dateId } from "../../../format";
import { useI18n } from "../../../i18n";
import { useAttendanceQuery } from "../../../store/services";
import type { AttendanceRow, MabarSession } from "../../../types";
import {
  buildOpenPlaySheetData,
  downloadOpenPlayPdf,
  printOpenPlayPdf,
  type OpenPlayPdfLayout,
  type OpenPlaySortOrder,
} from "../../../utils/mabarPdf";
import { Badge } from "../../atoms/Badge";
import { Btn } from "../../atoms/Button";
import { Empty } from "../../atoms/Empty";
import { ErrorBox } from "../../atoms/ErrorBox";
import { Loading } from "../../atoms/Loading";

interface OpenPlayPdfModalProps {
  open: boolean;
  session: MabarSession | null;
  attendanceRows?: AttendanceRow[];
  onClose: () => void;
}

export function OpenPlayPdfModal({ open, session, attendanceRows, onClose }: OpenPlayPdfModalProps) {
  const { t, lang } = useI18n();
  const [layout, setLayout] = useState<OpenPlayPdfLayout>("absen_sheet");
  const [sortOrder, setSortOrder] = useState<OpenPlaySortOrder>("member_first");
  const [padTo30, setPadTo30] = useState(true);
  const [customFilename, setCustomFilename] = useState("");

  const shouldFetch = open && !!session && attendanceRows === undefined;
  const attendanceQuery = useAttendanceQuery(shouldFetch && session ? session.id : skipToken);

  const rows = attendanceRows ?? attendanceQuery.data ?? [];
  const isLoading = shouldFetch && attendanceQuery.isFetching && !attendanceQuery.data;
  const isError = shouldFetch && attendanceQuery.isError;

  const sheetData = useMemo(() => {
    if (!session) return null;
    return buildOpenPlaySheetData({
      sessionDate: session.date,
      rows,
      layout,
      sortOrder,
      padTo30,
    });
  }, [session, rows, layout, sortOrder, padTo30]);

  useEffect(() => {
    if (sheetData) {
      setCustomFilename(sheetData.filename);
    }
  }, [sheetData?.filename]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || !session) return null;

  const sessionTitle = session.period_name ?? session.venue_description ?? session.venue_name ?? "Open Play";
  const effectiveFilename = (customFilename.trim() || sheetData?.filename || "list-maba-absen.pdf").replace(/[/\\?%*:|"<>]/g, "-");
  const canExport = !!sheetData && !isLoading && !isError && (layout === "absen_sheet" ? true : sheetData.participants.length > 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="open-play-pdf-modal-title"
    >
      <div className="fixed inset-0 bg-ink/50 backdrop-blur-xs transition-opacity" onClick={onClose} />

      <div className="relative flex w-full max-w-4xl max-h-[90vh] flex-col rounded-2xl border border-line bg-white shadow-2xl my-auto overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-line px-4 py-3 sm:px-5 sm:py-4 bg-court/30">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 id="open-play-pdf-modal-title" className="text-base font-bold text-ink">
                {t("mabar.pdfModalTitle")}
              </h2>
              <Badge status={session.type} />
            </div>
            <p className="mt-0.5 text-xs text-ink-soft">
              {dateId(session.date, lang)} ({dateDmy(session.date)}) · {sessionTitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-ink-faint hover:bg-court hover:text-ink transition-colors"
            aria-label={t("common.close")}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Options & Stats Bar */}
        <div className="border-b border-line bg-paper/40 px-4 py-3 sm:px-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-0.5 font-semibold text-emerald-900">
                {t("mabar.pdfPresentCount", { count: sheetData?.participants.length ?? 0 })}
              </span>
              <span className="inline-flex items-center rounded-full bg-court px-2.5 py-0.5 font-medium text-pine">
                Member: {sheetData?.memberCount ?? 0}
              </span>
              <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 font-medium text-amber-900">
                Non-Member: {sheetData?.nonMemberCount ?? 0}
              </span>
            </div>

            <span className="text-[11px] font-medium text-ink-faint">
              {layout === "absen_sheet" ? t("mabar.pdfPageHintPortrait") : t("mabar.pdfPageHintLandscape")}
            </span>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            <label className="block text-xs">
              <span className="mb-1 block font-semibold text-ink-soft">{t("mabar.pdfFormatLabel")}</span>
              <select
                className="w-full rounded-lg border border-line bg-white px-2.5 py-1.5 text-xs text-ink"
                value={layout}
                onChange={(e) => setLayout(e.target.value as OpenPlayPdfLayout)}
              >
                <option value="absen_sheet">{t("mabar.pdfFormatAbsenSheet")}</option>
                <option value="flat_table">{t("mabar.pdfFormatFlatTable")}</option>
              </select>
            </label>

            <label className="block text-xs">
              <span className="mb-1 block font-semibold text-ink-soft">{t("mabar.pdfSortLabel")}</span>
              <select
                className="w-full rounded-lg border border-line bg-white px-2.5 py-1.5 text-xs text-ink"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value as OpenPlaySortOrder)}
              >
                <option value="member_first">{t("mabar.pdfSortMemberFirst")}</option>
                <option value="listed_at">{t("mabar.pdfSortListedAt")}</option>
                <option value="alphabetical">{t("mabar.pdfSortAlpha")}</option>
              </select>
            </label>

            <div className="flex flex-col justify-end gap-1.5 text-xs sm:col-span-2">
              <div className="flex flex-wrap items-center gap-4 py-1">
                {layout === "absen_sheet" && (
                  <label className="inline-flex cursor-pointer items-center gap-1.5 text-ink">
                    <input
                      type="checkbox"
                      checked={padTo30}
                      onChange={(e) => setPadTo30(e.target.checked)}
                    />
                    <span>{t("mabar.pdfPadTo30")}</span>
                  </label>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Print / Table Preview Body (1:1 with downloaded PDF) */}
        <div className="min-h-[240px] flex-1 overflow-auto p-4 sm:p-5 bg-white">
          {isLoading ? (
            <Loading />
          ) : isError ? (
            <ErrorBox message={t("mabar.pdfLoadError")} onRetry={() => attendanceQuery.refetch()} />
          ) : !sheetData ? null : sheetData.participants.length === 0 && layout === "flat_table" ? (
            <Empty text={t("mabar.pdfEmptyParticipants")} />
          ) : (
            <div className="space-y-2">
              {sheetData.participants.length === 0 && (
                <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                  {t("mabar.pdfEmptyParticipantsNotice")}
                </p>
              )}
              {layout === "absen_sheet" ? (
                <div className="overflow-auto max-h-[48vh] rounded-xl border border-slate-300 shadow-2xs">
                  <table className="w-full border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#143728] text-white">
                        <th colSpan={4} className="border border-slate-400/50 px-3 py-2 text-left font-bold">
                          Mabar PB. Kecebong
                        </th>
                        <th colSpan={6} className="border border-slate-400/50 px-3 py-2 text-center font-bold tabular-nums">
                          {sheetData.formattedDate}
                        </th>
                      </tr>
                      <tr className="bg-[#e8f0df] text-[#143728]">
                        <th colSpan={3} className="border border-slate-400 px-2 py-1.5" />
                        <th colSpan={6} className="border border-slate-400 px-2 py-1.5 text-center font-bold">
                          Main ke-
                        </th>
                        <th rowSpan={2} className="border border-slate-400 px-2.5 py-1.5 text-center font-bold whitespace-nowrap">
                          Iuran S.cock
                        </th>
                      </tr>
                      <tr className="bg-[#f1f6ec] text-[#143728]">
                        <th className="border border-slate-400 px-3 py-1.5 text-left font-bold min-w-[150px]">Nama</th>
                        <th colSpan={2} className="border border-slate-400 px-2 py-1.5 text-center font-bold whitespace-nowrap">
                          Absensi Kehadiran
                        </th>
                        {["1", "2", "3", "4", "5", "6"].map((n) => (
                          <th key={n} className="border border-slate-400 px-2.5 py-1.5 text-center font-bold w-9">
                            {n}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {sheetData.absenRows.map((row, idx) => (
                        <tr
                          key={row.no}
                          className={idx % 2 === 0 ? "bg-white" : "bg-[#f8faf6]"}
                        >
                          <td className="border border-slate-400 px-3 py-1.5 font-semibold text-[#1c2420] whitespace-nowrap">
                            {row.name}
                          </td>
                          <td className="border border-slate-400 px-2 py-1.5 text-center tabular-nums text-[#1c2420] w-10">
                            {row.no}
                          </td>
                          <td className="border border-slate-400 px-2 py-1.5 min-w-[100px]" />
                          <td className="border border-slate-400 px-2 py-1.5 w-9" />
                          <td className="border border-slate-400 px-2 py-1.5 w-9" />
                          <td className="border border-slate-400 px-2 py-1.5 w-9" />
                          <td className="border border-slate-400 px-2 py-1.5 w-9" />
                          <td className="border border-slate-400 px-2 py-1.5 w-9" />
                          <td className="border border-slate-400 px-2 py-1.5 w-9" />
                          <td className="border border-slate-400 px-2 py-1.5 min-w-[84px]" />
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="overflow-auto max-h-[48vh] rounded-xl border border-slate-300 shadow-2xs">
                  <table className="w-full border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#143728] text-white">
                        {["No", "Tanggal", "Nama", "Tipe", "Status", "Main 1", "Main 2", "Main 3", "Main 4", "Main 5", "Main 6", "Iuran S.cock"].map((col) => (
                          <th key={col} className="border border-slate-400/60 px-2.5 py-2 text-center font-bold whitespace-nowrap">
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {sheetData.flatRows.map((row, idx) => (
                        <tr
                          key={row.no}
                          className={idx % 2 === 0 ? "bg-white" : "bg-[#f8faf6]"}
                        >
                          <td className="border border-slate-400 px-2.5 py-1.5 text-center tabular-nums text-[#1c2420]">{row.no}</td>
                          <td className="border border-slate-400 px-2.5 py-1.5 text-center tabular-nums whitespace-nowrap text-[#1c2420]">{row.date}</td>
                          <td className="border border-slate-400 px-2.5 py-1.5 font-semibold whitespace-nowrap text-[#1c2420]">{row.name}</td>
                          <td className="border border-slate-400 px-2.5 py-1.5 text-center whitespace-nowrap text-[#1c2420]">{row.type}</td>
                          <td className="border border-slate-400 px-2.5 py-1.5 text-center whitespace-nowrap text-[#1c2420]">{row.status}</td>
                          <td className="border border-slate-400 px-2.5 py-1.5 w-10" />
                          <td className="border border-slate-400 px-2.5 py-1.5 w-10" />
                          <td className="border border-slate-400 px-2.5 py-1.5 w-10" />
                          <td className="border border-slate-400 px-2.5 py-1.5 w-10" />
                          <td className="border border-slate-400 px-2.5 py-1.5 w-10" />
                          <td className="border border-slate-400 px-2.5 py-1.5 w-10" />
                          <td className="border border-slate-400 px-2.5 py-1.5 min-w-[84px]" />
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-paper/40 px-4 py-3 sm:px-5">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <label htmlFor="pdf-filename-input" className="text-xs font-semibold text-ink-soft whitespace-nowrap">
              {t("mabar.pdfFilenameLabel")}
            </label>
            <input
              id="pdf-filename-input"
              type="text"
              value={customFilename}
              onChange={(e) => setCustomFilename(e.target.value)}
              className="min-w-0 flex-1 max-w-xs rounded-lg border border-line bg-white px-2.5 py-1.5 text-xs font-mono text-ink"
              placeholder="list-maba-absen.pdf"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Btn variant="plain" onClick={onClose}>
              {t("common.close")}
            </Btn>
            <Btn
              variant="plain"
              disabled={!canExport}
              onClick={() => {
                if (!sheetData) return;
                printOpenPlayPdf(sheetData, layout);
              }}
            >
              {t("mabar.btnPrintPdf")}
            </Btn>
            <Btn
              disabled={!canExport}
              onClick={() => {
                if (!sheetData) return;
                downloadOpenPlayPdf(sheetData, layout, effectiveFilename);
              }}
            >
              {t("mabar.btnDownloadPdf")}
            </Btn>
          </div>
        </div>
      </div>
    </div>
  );
}
