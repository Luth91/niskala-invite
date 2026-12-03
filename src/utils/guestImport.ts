import * as XLSX from 'xlsx';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { GuestCategory } from '../types';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface ParsedGuestEntry {
  namaTamu: string;
  kategori: GuestCategory;
  nomorWa: string;
}

/**
 * Membersihkan nomor telepon dan otomatis mengubah awalan 08 -> 628 agar valid untuk wa.me
 */
export function normalizePhoneNumber(raw: string): string {
  const digits = String(raw ?? '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) {
    return `62${digits.slice(1)}`;
  }
  return digits;
}

function isLikelyPhone(val: string): boolean {
  const digits = val.replace(/\D/g, '');
  return digits.length >= 8 && digits.length <= 16 && /^[\d+\s\-().]+$/.test(val.trim());
}

function detectCategory(raw: string): GuestCategory {
  const normalized = String(raw ?? '').trim().toLowerCase();
  if (
    normalized.includes('vip') ||
    normalized === 'true' ||
    normalized === 'ya' ||
    normalized === 'yes'
  ) {
    return 'VIP';
  }
  return 'Reguler';
}

function isHeaderRow(cells: string[]): boolean {
  if (cells.length === 0) return true;
  const first = cells[0].trim().toLowerCase();
  const second = (cells[1] || '').trim().toLowerCase();
  const third = (cells[2] || '').trim().toLowerCase();

  const nameHeaders = ['nama', 'nama tamu', 'nama_tamu', 'name', 'guest', 'tamu', 'no'];
  const metaHeaders = ['kategori', 'kategori_vip', 'vip', 'nomor wa', 'nomor_wa', 'wa', 'whatsapp', 'hp', 'telepon', 'phone'];

  if (nameHeaders.includes(first) && (metaHeaders.some((h) => second.includes(h)) || metaHeaders.some((h) => third.includes(h)))) {
    return true;
  }
  if (first === 'nama tamu' || first === 'nama_tamu') return true;
  return false;
}

/**
 * Parse 1 baris CSV sederhana dengan dukungan tanda kutip ganda ("...")
 */
function splitDelimitedLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function mapColumnsToEntry(rawCells: string[]): ParsedGuestEntry | null {
  const cells = rawCells.map((c) => String(c ?? '').trim());
  if (cells.every((c) => !c)) return null;

  // Jika kolom pertama hanya nomor urut (1, 2, 3...) dan ada >= 2 kolom, geser ke kanan
  let offset = 0;
  if (cells.length >= 2 && /^\d+\.?$/.test(cells[0]) && cells[1].length > 0 && !isLikelyPhone(cells[1])) {
    offset = 1;
  }

  const namaTamu = (cells[offset] || '').replace(/^\d+[.)]\s*/, '').trim();
  if (!namaTamu) return null;

  const col1 = cells[offset + 1] || '';
  const col2 = cells[offset + 2] || '';

  let kategori: GuestCategory = 'Reguler';
  let nomorWa = '';

  if (col1 && col2) {
    if (isLikelyPhone(col1) && !isLikelyPhone(col2)) {
      nomorWa = normalizePhoneNumber(col1);
      kategori = detectCategory(col2);
    } else {
      kategori = detectCategory(col1);
      nomorWa = normalizePhoneNumber(col2);
    }
  } else if (col1) {
    if (isLikelyPhone(col1)) {
      nomorWa = normalizePhoneNumber(col1);
      kategori = 'Reguler';
    } else {
      kategori = detectCategory(col1);
    }
  } else if (col2) {
    nomorWa = normalizePhoneNumber(col2);
  }

  return { namaTamu, kategori, nomorWa };
}

/**
 * Parse teks input manual (pembatas utama koma `,`, tetap mendukung `;` dan `|` untuk kompatibilitas)
 */
export function parseManualGuestLines(text: string): ParsedGuestEntry[] {
  const lines = String(text ?? '')
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const entries: ParsedGuestEntry[] = [];

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    // Deteksi delimiter: utamakan koma (`,`), fallback ke `;`, `|`, atau tab
    let delimiter = ',';
    if (!line.includes(',')) {
      if (line.includes(';')) delimiter = ';';
      else if (line.includes('|')) delimiter = '|';
      else if (line.includes('\t')) delimiter = '\t';
    }

    const cells = splitDelimitedLine(line, delimiter);
    if (i === 0 && isHeaderRow(cells)) {
      continue;
    }

    const entry = mapColumnsToEntry(cells);
    if (entry) {
      entries.push(entry);
    }
  }

  return entries;
}

/**
 * Parse baris matriks dari CSV atau Excel (XLSX/XLS) dengan deteksi kolom header otomatis
 */
function parseTabularRows(rows: string[][]): ParsedGuestEntry[] {
  const nonEmpty = rows
    .map((row) => row.map((cell) => String(cell ?? '').trim()))
    .filter((row) => row.some((c) => c.length > 0));

  if (nonEmpty.length === 0) return [];

  const firstRowLower = nonEmpty[0].map((c) => c.toLowerCase());
  const nameIdx = firstRowLower.findIndex((h) =>
    ['nama', 'nama tamu', 'nama_tamu', 'name', 'guest', 'tamu'].some((k) => h === k || h.includes('nama'))
  );
  const catIdx = firstRowLower.findIndex((h) =>
    ['kategori', 'kategori_vip', 'vip', 'tipe', 'category', 'grup'].some((k) => h.includes(k))
  );
  const phoneIdx = firstRowLower.findIndex((h) =>
    ['wa', 'whatsapp', 'nomor', 'hp', 'telp', 'telepon', 'phone', 'kontak'].some((k) => h.includes(k))
  );

  const hasExplicitHeader = nameIdx >= 0 || catIdx >= 0 || phoneIdx >= 0 || isHeaderRow(nonEmpty[0]);
  const dataRows = hasExplicitHeader ? nonEmpty.slice(1) : nonEmpty;

  const entries: ParsedGuestEntry[] = [];

  for (const row of dataRows) {
    if (hasExplicitHeader && nameIdx >= 0) {
      const namaTamu = (row[nameIdx] || '').trim();
      if (!namaTamu) continue;
      const kategori = catIdx >= 0 ? detectCategory(row[catIdx] || '') : 'Reguler';
      const nomorWa = phoneIdx >= 0 ? normalizePhoneNumber(row[phoneIdx] || '') : '';
      entries.push({ namaTamu, kategori, nomorWa });
    } else {
      const mapped = mapColumnsToEntry(row);
      if (mapped) entries.push(mapped);
    }
  }

  return entries;
}

async function parseCsvFile(file: File): Promise<ParsedGuestEntry[]> {
  const rawText = (await file.text()).replace(/^\uFEFF/, '');
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) return [];

  // Pilih delimiter dominan (koma atau titik koma dari Excel Indonesia)
  const firstLine = lines[0];
  const commaCount = (firstLine.match(/,/g) || []).length;
  const semiCount = (firstLine.match(/;/g) || []).length;
  const delimiter = semiCount > commaCount ? ';' : ',';

  const rows = lines.map((line) => splitDelimitedLine(line, delimiter));
  return parseTabularRows(rows);
}

async function parseExcelFile(file: File): Promise<ParsedGuestEntry[]> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) return [];

  const worksheet = workbook.Sheets[firstSheetName];
  const rawRows = XLSX.utils.sheet_to_json<unknown[]>(worksheet, {
    header: 1,
    raw: false,
    defval: '',
  });

  const rows = rawRows.map((row) =>
    Array.isArray(row) ? row.map((cell) => String(cell ?? '').trim()) : []
  );

  return parseTabularRows(rows);
}

/**
 * Parse 1 baris teks yang diekstrak dari PDF
 */
function parsePdfLine(rawLine: string): ParsedGuestEntry | null {
  const line = rawLine.trim();
  if (!line || line.length < 2) return null;

  // Abaikan baris judul dokumen / header umum
  const lower = line.toLowerCase();
  if (
    lower.startsWith('daftar tamu') ||
    lower.startsWith('list tamu') ||
    lower.startsWith('halaman ') ||
    lower.startsWith('page ')
  ) {
    return null;
  }

  // Jika baris memakai koma, titik koma, atau pipa
  if (line.includes(',') || line.includes(';') || line.includes('|')) {
    const delim = line.includes(',') ? ',' : line.includes(';') ? ';' : '|';
    const cells = splitDelimitedLine(line, delim);
    if (isHeaderRow(cells)) return null;
    return mapColumnsToEntry(cells);
  }

  // Ekstraksi pintar untuk baris tabel PDF yang dipisah spasi:
  // Contoh: "1. Bapak Hendra Kusuma   VIP   081234567890"
  let working = line.replace(/^\d+[.)]\s+/, '').trim();
  if (isHeaderRow(working.split(/\s+/))) return null;

  let nomorWa = '';
  const phoneMatch = working.match(/(?:\+?62|0)8[\d\s\-]{7,15}/) || working.match(/\b\d{9,15}\b/);
  if (phoneMatch) {
    nomorWa = normalizePhoneNumber(phoneMatch[0]);
    working = working.replace(phoneMatch[0], ' ').trim();
  }

  let kategori: GuestCategory = 'Reguler';
  if (/\bvip\b/i.test(working)) {
    kategori = 'VIP';
    working = working.replace(/\bvip\b/gi, ' ').trim();
  } else if (/\breguler\b|\bregular\b/i.test(working)) {
    kategori = 'Reguler';
    working = working.replace(/\breguler\b|\bregular\b/gi, ' ').trim();
  }

  const namaTamu = working.replace(/[-|,;:]+$/g, '').replace(/\s{2,}/g, ' ').trim();
  if (!namaTamu || namaTamu.length < 2) return null;
  if (['nama', 'nama tamu', 'kategori', 'nomor wa'].includes(namaTamu.toLowerCase())) return null;

  return { namaTamu, kategori, nomorWa };
}

async function parsePdfFile(file: File): Promise<ParsedGuestEntry[]> {
  const buffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
  const pdf = await loadingTask.promise;

  const extractedLines: string[] = [];

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum += 1) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();

    // Kelompokkan item teks berdasarkan koordinat Y (toleransi 4px) agar satu baris tabel tetap menyatu
    const rowBuckets: Array<{ y: number; items: Array<{ x: number; text: string }> }> = [];

    for (const item of content.items) {
      if (!('str' in item)) continue;
      const text = item.str.trim();
      if (!text) continue;

      const transform = item.transform as number[];
      const x = transform[4] ?? 0;
      const y = transform[5] ?? 0;

      const existingRow = rowBuckets.find((bucket) => Math.abs(bucket.y - y) <= 4);
      if (existingRow) {
        existingRow.items.push({ x, text });
      } else {
        rowBuckets.push({ y, items: [{ x, text }] });
      }
    }

    // Urutkan baris dari atas ke bawah (Y terbesar ke terkecil pada koordinat PDF)
    rowBuckets.sort((a, b) => b.y - a.y);

    for (const bucket of rowBuckets) {
      bucket.items.sort((a, b) => a.x - b.x);
      const lineText = bucket.items.map((i) => i.text).join(' ').trim();
      if (lineText) {
        extractedLines.push(lineText);
      }
    }
  }

  const entries: ParsedGuestEntry[] = [];
  for (const line of extractedLines) {
    const parsed = parsePdfLine(line);
    if (parsed) {
      entries.push(parsed);
    }
  }

  return entries;
}

/**
 * Router utama untuk upload file CSV, XLSX/XLS, dan PDF
 */
export async function parseGuestFile(file: File): Promise<ParsedGuestEntry[]> {
  const name = file.name.toLowerCase();

  if (name.endsWith('.csv') || file.type === 'text/csv') {
    return parseCsvFile(file);
  }
  if (
    name.endsWith('.xlsx') ||
    name.endsWith('.xls') ||
    file.type.includes('spreadsheet') ||
    file.type.includes('excel')
  ) {
    return parseExcelFile(file);
  }
  if (name.endsWith('.pdf') || file.type === 'application/pdf') {
    return parsePdfFile(file);
  }

  throw new Error('Format file tidak didukung. Gunakan file .CSV, .XLSX, .XLS, atau .PDF.');
}

export function formatEntriesToCommaText(entries: ParsedGuestEntry[]): string {
  return entries
    .map((e) => [e.namaTamu, e.kategori, e.nomorWa].filter((part, idx) => idx < 2 || part !== '').join(', '))
    .join('\n');
}

export function downloadGuestCsvTemplate(): void {
  const csvContent =
    '\uFEFFNama Tamu,Kategori,Nomor WA\n' +
    'Bapak Budi Santoso,VIP,628123456789\n' +
    'Siti Aminah,Reguler,628198765432\n' +
    'Dr. Hendra Wijaya,VIP,081355556666\n';

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'template-daftar-tamu.csv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
