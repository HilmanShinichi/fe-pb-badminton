import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { dateDmy } from "../format";
import type { AttendanceRow } from "../types";

export type OpenPlayPdfLayout = "absen_sheet" | "flat_table";
export type OpenPlaySortOrder = "member_first" | "listed_at" | "alphabetical";

export const PRESENT_STATUS = "PRESENT";

export interface BuildOpenPlaySheetOptions {
  sessionDate: string;
  rows: AttendanceRow[];
  layout?: OpenPlayPdfLayout;
  sortOrder?: OpenPlaySortOrder;
  padTo30?: boolean;
}

export interface OpenPlaySheetData {
  formattedDate: string;
  filename: string;
  participants: AttendanceRow[];
  memberCount: number;
  nonMemberCount: number;
  absenRows: Array<{ no: number; name: string }>;
  flatRows: Array<{ no: number; date: string; name: string; type: string; status: string }>;
}

export function filterAndSortPresentParticipants(
  rows: AttendanceRow[],
  options: { sortOrder?: OpenPlaySortOrder } = {},
): AttendanceRow[] {
  const { sortOrder = "member_first" } = options;

  const filtered = rows.filter((r) => r.status === PRESENT_STATUS);

  return [...filtered].sort((a, b) => {
    if (sortOrder === "alphabetical") {
      return a.player_name.localeCompare(b.player_name, "id");
    }
    if (sortOrder === "listed_at") {
      return (a.listed_at || "").localeCompare(b.listed_at || "") || a.player_name.localeCompare(b.player_name, "id");
    }

    // Default: member_first (mirrors list_maba.xlsx: alphabetical members first, then non-members by join time/name)
    if (a.is_member !== b.is_member) {
      return Number(b.is_member) - Number(a.is_member);
    }
    if (a.is_member) {
      return a.player_name.localeCompare(b.player_name, "id");
    }
    return (a.listed_at || "").localeCompare(b.listed_at || "") || a.player_name.localeCompare(b.player_name, "id");
  });
}

export function buildOpenPlaySheetData({
  sessionDate,
  rows,
  layout = "absen_sheet",
  sortOrder = "member_first",
  padTo30 = true,
}: BuildOpenPlaySheetOptions): OpenPlaySheetData {
  const participants = filterAndSortPresentParticipants(rows, { sortOrder });
  const formattedDate = dateDmy(sessionDate);
  const safeDateSlug = (sessionDate || "session").slice(0, 10);

  let memberCount = 0;
  let nonMemberCount = 0;
  for (const p of participants) {
    if (p.is_member) memberCount += 1;
    else nonMemberCount += 1;
  }

  const totalAbsenRows = padTo30 ? Math.max(participants.length, 30) : participants.length;
  const absenRows: Array<{ no: number; name: string }> = [];
  for (let i = 0; i < totalAbsenRows; i++) {
    absenRows.push({
      no: i + 1,
      name: participants[i]?.player_name ?? "",
    });
  }

  const flatRows = participants.map((p, idx) => ({
    no: idx + 1,
    date: formattedDate,
    name: p.player_name,
    type: p.is_member ? "Member" : "Non-Member",
    status: p.status,
  }));

  const filename =
    layout === "absen_sheet"
      ? `list-maba-absen-${safeDateSlug}.pdf`
      : `open-play-peserta-${safeDateSlug}.pdf`;

  return {
    formattedDate,
    filename,
    participants,
    memberCount,
    nonMemberCount,
    absenRows,
    flatRows,
  };
}

export function createOpenPlayPdfDoc(
  data: OpenPlaySheetData,
  layout: OpenPlayPdfLayout,
): jsPDF {
  const isAbsen = layout === "absen_sheet";
  const doc = new jsPDF({
    orientation: isAbsen ? "portrait" : "landscape",
    unit: "mm",
    format: "a4",
  });

  if (isAbsen) {
    autoTable(doc, {
      margin: { top: 10, right: 12, bottom: 10, left: 12 },
      theme: "grid",
      head: [
        [
          {
            content: "Mabar PB. Kecebong",
            colSpan: 4,
            styles: {
              fillColor: [20, 55, 40],
              textColor: [255, 255, 255],
              fontStyle: "bold",
              fontSize: 10,
              halign: "left",
              valign: "middle",
            },
          },
          {
            content: data.formattedDate,
            colSpan: 6,
            styles: {
              fillColor: [20, 55, 40],
              textColor: [255, 255, 255],
              fontStyle: "bold",
              fontSize: 10,
              halign: "center",
              valign: "middle",
            },
          },
        ],
        [
          {
            content: "",
            colSpan: 3,
            styles: { fillColor: [236, 243, 229], textColor: [20, 55, 40] },
          },
          {
            content: "Main ke-",
            colSpan: 6,
            styles: {
              fillColor: [232, 240, 223],
              textColor: [20, 55, 40],
              fontStyle: "bold",
              halign: "center",
              valign: "middle",
            },
          },
          {
            content: "Iuran S.cock",
            rowSpan: 2,
            styles: {
              fillColor: [232, 240, 223],
              textColor: [20, 55, 40],
              fontStyle: "bold",
              halign: "center",
              valign: "middle",
            },
          },
        ],
        [
          {
            content: "Nama",
            styles: {
              fillColor: [241, 246, 236],
              textColor: [20, 55, 40],
              fontStyle: "bold",
              halign: "left",
              valign: "middle",
            },
          },
          {
            content: "Absensi Kehadiran",
            colSpan: 2,
            styles: {
              fillColor: [241, 246, 236],
              textColor: [20, 55, 40],
              fontStyle: "bold",
              halign: "center",
              valign: "middle",
            },
          },
          ...["1", "2", "3", "4", "5", "6"].map((n) => ({
            content: n,
            styles: {
              fillColor: [241, 246, 236] as [number, number, number],
              textColor: [20, 55, 40] as [number, number, number],
              fontStyle: "bold" as const,
              halign: "center" as const,
              valign: "middle" as const,
            },
          })),
        ],
      ],
      body: data.absenRows.map((r) => [r.name, String(r.no), "", "", "", "", "", "", "", ""]),
      styles: {
        fontSize: 8.5,
        cellPadding: { top: 1.75, right: 2, bottom: 1.75, left: 2 },
        lineColor: [148, 163, 184],
        lineWidth: 0.25,
        textColor: [28, 36, 32],
        valign: "middle",
      },
      alternateRowStyles: {
        fillColor: [248, 250, 246],
      },
      columnStyles: {
        0: { cellWidth: 48, halign: "left", fontStyle: "bold" },
        1: { cellWidth: 10, halign: "center" },
        2: { cellWidth: 36 },
        3: { cellWidth: 11, halign: "center" },
        4: { cellWidth: 11, halign: "center" },
        5: { cellWidth: 11, halign: "center" },
        6: { cellWidth: 11, halign: "center" },
        7: { cellWidth: 11, halign: "center" },
        8: { cellWidth: 11, halign: "center" },
        9: { cellWidth: 26, halign: "right" },
      },
    });
  } else {
    autoTable(doc, {
      margin: { top: 12, right: 12, bottom: 12, left: 12 },
      theme: "grid",
      head: [
        ["No", "Tanggal", "Nama", "Tipe", "Status", "Main 1", "Main 2", "Main 3", "Main 4", "Main 5", "Main 6", "Iuran S.cock"],
      ],
      body: data.flatRows.map((r) => [
        String(r.no),
        r.date,
        r.name,
        r.type,
        r.status,
        "",
        "",
        "",
        "",
        "",
        "",
        "",
      ]),
      headStyles: {
        fillColor: [20, 55, 40],
        textColor: [255, 255, 255],
        fontStyle: "bold",
        fontSize: 8.5,
        halign: "center",
      },
      styles: {
        fontSize: 8.5,
        cellPadding: { top: 2, right: 2.5, bottom: 2, left: 2.5 },
        lineColor: [148, 163, 184],
        lineWidth: 0.25,
        textColor: [28, 36, 32],
        valign: "middle",
      },
      alternateRowStyles: {
        fillColor: [248, 250, 246],
      },
      columnStyles: {
        0: { cellWidth: 11, halign: "center" },
        1: { cellWidth: 24, halign: "center" },
        2: { cellWidth: 52, halign: "left", fontStyle: "bold" },
        3: { cellWidth: 25, halign: "center" },
        4: { cellWidth: 22, halign: "center" },
        5: { cellWidth: 16, halign: "center" },
        6: { cellWidth: 16, halign: "center" },
        7: { cellWidth: 16, halign: "center" },
        8: { cellWidth: 16, halign: "center" },
        9: { cellWidth: 16, halign: "center" },
        10: { cellWidth: 16, halign: "center" },
        11: { cellWidth: 43, halign: "right" },
      },
    });
  }

  return doc;
}

export function downloadOpenPlayPdf(
  data: OpenPlaySheetData,
  layout: OpenPlayPdfLayout,
  filename?: string,
): void {
  const doc = createOpenPlayPdfDoc(data, layout);
  const rawName = (filename || data.filename).trim() || data.filename;
  const safeName = rawName.toLowerCase().endsWith(".pdf") ? rawName : `${rawName.replace(/\.csv$/i, "")}.pdf`;
  doc.save(safeName);
}

export function printOpenPlayPdf(data: OpenPlaySheetData, layout: OpenPlayPdfLayout): void {
  const doc = createOpenPlayPdfDoc(data, layout);
  doc.autoPrint();
  const blobUrl = doc.output("bloburl");
  window.open(blobUrl, "_blank", "noopener,noreferrer");
}
