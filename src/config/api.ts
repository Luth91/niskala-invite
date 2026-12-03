import {
  BrandConfig,
  CheckInResult,
  EventItem,
  GuestCategory,
  GuestItem,
  RsvpStatus,
  WishItem,
} from '../types';

/**
 * KONFIGURASI URL WEB APP GOOGLE APPS SCRIPT
 * Ganti konstanta di bawah ini dengan URL Web App Google Apps Script Anda,
 * atau atur langsung dari Menu Admin -> "Setup URL API" (tersimpan di localStorage).
 */
export const APPS_SCRIPT_URL =
  'https://script.google.com/macros/s/AKfycbxXMouxuYH3_qt28TWPSxqwyqglNdNiPUoITxZDkoLeGPTR8gSO9br6-9MBrkUoelBufg/exec';

export const DEFAULT_HERO_IMAGE_URL =
  'https://images.pexels.com/photos/169198/pexels-photo-169198.jpeg?auto=compress&cs=tinysrgb&w=1400';

export const DEFAULT_COVER_IMAGE_1 =
  'https://images.pexels.com/photos/2253870/pexels-photo-2253870.jpeg?auto=compress&cs=tinysrgb&w=1080';

export const DEFAULT_COVER_IMAGE_2 =
  'https://images.pexels.com/photos/1024993/pexels-photo-1024993.jpeg?auto=compress&cs=tinysrgb&w=1080';

const STORAGE_KEYS = {
  API_URL: 'wl_apps_script_url',
  DEMO_DB: 'wl_demo_database_v1',
  ADMIN_AUTH: 'wl_admin_authenticated',
};

export interface LocalDatabase {
  brand: BrandConfig;
  events: EventItem[];
  guests: GuestItem[];
  wishes: WishItem[];
}

export const DEFAULT_BRAND_CONFIG: BrandConfig = {
  brandName: 'Niskala Invite',
  tagline: 'Platform Undangan Digital White-Label & Buku Tamu QR Code',
  logoUrl: '',
  whatsappAdmin: '6281234567890',
  pinAdmin: '123456',
};

export const INITIAL_DEMO_DB: LocalDatabase = {
  brand: DEFAULT_BRAND_CONFIG,
  events: [
    {
      eventId: 'EVT-001',
      slug: 'andi-siska',
      judulAcara: 'The Wedding of Andi & Siska',
      mempelai1: 'Andi Pratama',
      mempelai2: 'Siska Maharani',
      tanggal: '2026-12-20',
      waktu: '10:00 - 14:00 WIB',
      namaLokasi: 'Pendopo Agung Taman Sari',
      alamatLengkap: 'Jl. Kemang Raya No. 88, Jakarta Selatan',
      linkMaps: 'https://maps.google.com/?q=-6.2607,106.8131',
      fotoSampulUrl: DEFAULT_COVER_IMAGE_1,
      musikLatarUrl: '',
      warnaTema: '#8C6D46',
      templateTeksWa:
        'Kepada Yth. {nama_tamu},\n\nTanpa mengurangi rasa hormat, perkenankan kami mengundang Bapak/Ibu/Saudara/i untuk menghadiri acara pernikahan kami.\n\nBuka undangan & tiket QR masuk Anda melalui tautan berikut:\n{link_undangan}\n\nMerupakan suatu kehormatan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir.',
      statusAktif: true,
    },
    {
      eventId: 'EVT-002',
      slug: 'rama-dewi',
      judulAcara: 'Resepsi Rama & Dewi',
      mempelai1: 'Rama Wijaya',
      mempelai2: 'Dewi Kusuma',
      tanggal: '2027-01-17',
      waktu: '18:30 - 21:30 WIB',
      namaLokasi: 'Plataran Menteng Courtyard',
      alamatLengkap: 'Jl. HOS. Cokroaminoto No. 42, Jakarta Pusat',
      linkMaps: 'https://maps.google.com/?q=-6.1931,106.8286',
      fotoSampulUrl: DEFAULT_COVER_IMAGE_2,
      musikLatarUrl: '',
      warnaTema: '#2F4858',
      templateTeksWa:
        'Yth. {nama_tamu},\n\nKami mengundang Anda untuk berbagi kebahagiaan dalam malam resepsi pernikahan Rama & Dewi.\n\nDetail acara dan E-Ticket QR tersedia di:\n{link_undangan}\n\nSampai jumpa di hari bahagia kami.',
      statusAktif: true,
    },
  ],
  guests: [
    {
      guestId: 'GST-001',
      eventId: 'EVT-001',
      namaTamu: 'Bapak Hendra Kusuma',
      kategori: 'VIP',
      nomorWa: '6281290001111',
      statusRsvp: 'Hadir',
      jumlahOrang: 2,
      statusCheckIn: false,
      waktuCheckIn: '',
    },
    {
      guestId: 'GST-002',
      eventId: 'EVT-001',
      namaTamu: 'Ibu Ratna Sari & Keluarga',
      kategori: 'VIP',
      nomorWa: '6281290002222',
      statusRsvp: 'Hadir',
      jumlahOrang: 3,
      statusCheckIn: true,
      waktuCheckIn: '10:15 WIB',
    },
    {
      guestId: 'GST-003',
      eventId: 'EVT-001',
      namaTamu: 'Dimas Aditya',
      kategori: 'Reguler',
      nomorWa: '6281290003333',
      statusRsvp: 'Hadir',
      jumlahOrang: 2,
      statusCheckIn: false,
      waktuCheckIn: '',
    },
    {
      guestId: 'GST-004',
      eventId: 'EVT-001',
      namaTamu: 'Nadia Putri',
      kategori: 'Reguler',
      nomorWa: '6281290004444',
      statusRsvp: 'Belum Konfirmasi',
      jumlahOrang: 1,
      statusCheckIn: false,
      waktuCheckIn: '',
    },
    {
      guestId: 'GST-005',
      eventId: 'EVT-002',
      namaTamu: 'Dr. Bagus Santoso',
      kategori: 'VIP',
      nomorWa: '6281380005555',
      statusRsvp: 'Hadir',
      jumlahOrang: 2,
      statusCheckIn: false,
      waktuCheckIn: '',
    },
  ],
  wishes: [
    {
      wishId: 'WSH-001',
      eventId: 'EVT-001',
      guestId: 'GST-001',
      namaTamu: 'Bapak Hendra Kusuma',
      statusRsvp: 'Hadir',
      jumlahOrang: 2,
      ucapan:
        'Selamat menempuh hidup baru Andi dan Siska. Semoga menjadi keluarga yang sakinah, mawaddah, warahmah.',
      createdAt: '2026-11-20T09:30:00.000Z',
    },
    {
      wishId: 'WSH-002',
      eventId: 'EVT-001',
      guestId: 'GST-002',
      namaTamu: 'Ibu Ratna Sari & Keluarga',
      statusRsvp: 'Hadir',
      jumlahOrang: 3,
      ucapan: 'Bahagia selalu untuk kedua mempelai. InsyaAllah kami sekeluarga hadir tepat waktu.',
      createdAt: '2026-11-22T14:15:00.000Z',
    },
    {
      wishId: 'WSH-003',
      eventId: 'EVT-001',
      guestId: 'GST-003',
      namaTamu: 'Dimas Aditya',
      statusRsvp: 'Hadir',
      jumlahOrang: 2,
      ucapan: 'Selamat ya Bro Andi & Siska! Semoga lancar sampai hari H dan langgeng selamanya.',
      createdAt: '2026-11-25T18:45:00.000Z',
    },
  ],
};

// ============================================================================
// SAFE NORMALIZERS (DUKUNG FORMAT PASCAL_SNAKE_CASE & CAMELCASE DARI SHEETS)
// ============================================================================

type RawRecord = Record<string, unknown>;

function safeStr(value: unknown, fallback = ''): string {
  if (value === null || value === undefined) return fallback;
  return String(value).trim();
}

function pickProp(obj: RawRecord, keys: string[], fallback = ''): string {
  for (const k of keys) {
    if (obj[k] !== undefined && obj[k] !== null && String(obj[k]).trim() !== '') {
      return String(obj[k]).trim();
    }
  }
  return fallback;
}

function pickRaw(obj: RawRecord, keys: string[]): unknown {
  for (const k of keys) {
    if (obj[k] !== undefined && obj[k] !== null && obj[k] !== '') {
      return obj[k];
    }
  }
  return undefined;
}

function parseBool(value: unknown, defaultVal = false): boolean {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value !== 0;
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (['true', '1', 'yes', 'ya', 'aktif', 'active', 'hadir', 'sudah', 'checked_in', 'checked in'].includes(normalized)) {
      return true;
    }
    if (['false', '0', 'no', 'tidak', 'nonaktif', 'inactive', 'belum'].includes(normalized)) {
      return false;
    }
  }
  return defaultVal;
}

function normalizeDateString(rawDate: unknown): string {
  const str = safeStr(rawDate);
  if (!str) return '';
  // Format ISO dari Google Sheets (contoh: 2026-12-20T00:00:00.000Z) -> YYYY-MM-DD
  const isoMatch = str.match(/^(\d{4}-\d{2}-\d{2})/);
  if (isoMatch) return isoMatch[1];
  return str;
}

function normalizeCoverUrl(rawUrl: string): string {
  if (!rawUrl || rawUrl.startsWith('/src/assets/images/')) {
    return DEFAULT_COVER_IMAGE_1;
  }
  return rawUrl;
}

function normalizeRsvpStatus(value: unknown): RsvpStatus {
  const s = safeStr(value).toLowerCase();
  if (s === 'hadir' || s === 'yes' || s === 'datang') return 'Hadir';
  if (s === 'tidak hadir' || s === 'tidak' || s === 'no' || s === 'berhalangan') {
    return 'Tidak Hadir';
  }
  return 'Belum Konfirmasi';
}

function normalizeGuestCategory(value: unknown): GuestCategory {
  if (value === true || value === 1) return 'VIP';
  const s = safeStr(value).toLowerCase();
  if (s.includes('vip') || s === 'true' || s === 'ya' || s === 'yes' || s === '1') {
    return 'VIP';
  }
  return 'Reguler';
}

export function normalizeBrandConfig(raw: unknown): BrandConfig {
  if (!raw) return { ...DEFAULT_BRAND_CONFIG };

  // Jika Google Apps Script mengembalikan array baris [{ key, value }] atau [{ Nama_Brand, ... }]
  if (Array.isArray(raw)) {
    const map: RawRecord = {};
    for (const item of raw) {
      if (item && typeof item === 'object') {
        const rec = item as RawRecord;
        const k = pickProp(rec, ['key', 'Key', 'Parameter', 'Setting']);
        const v = pickRaw(rec, ['value', 'Value', 'Nilai']);
        if (k) {
          map[k] = v ?? '';
        } else {
          Object.assign(map, rec);
        }
      }
    }
    return normalizeBrandConfig(map);
  }

  if (typeof raw !== 'object') return { ...DEFAULT_BRAND_CONFIG };
  const rec = raw as RawRecord;

  return {
    brandName: pickProp(
      rec,
      ['brandName', 'Nama_Brand', 'nama_brand', 'Brand_Name', 'brand_name'],
      DEFAULT_BRAND_CONFIG.brandName
    ),
    tagline: pickProp(
      rec,
      ['tagline', 'Tagline', 'Tagline_Brand', 'tagline_brand'],
      DEFAULT_BRAND_CONFIG.tagline
    ),
    logoUrl: pickProp(rec, ['logoUrl', 'Logo_URL', 'URL_Logo', 'logo_url', 'url_logo'], ''),
    whatsappAdmin: pickProp(
      rec,
      [
        'whatsappAdmin',
        'Nomor_WA_Admin',
        'WhatsApp_Admin',
        'WA_Admin',
        'nomor_wa_admin',
        'whatsapp_admin',
      ],
      DEFAULT_BRAND_CONFIG.whatsappAdmin
    ),
    pinAdmin: pickProp(
      rec,
      ['pinAdmin', 'PIN_Admin', 'PIN_Login_Admin', 'pin_admin', 'Pin_Admin'],
      DEFAULT_BRAND_CONFIG.pinAdmin
    ),
  };
}

export function normalizeEventItem(raw: unknown, idx = 0): EventItem {
  const rec = (raw && typeof raw === 'object' ? raw : {}) as RawRecord;

  const eventId = pickProp(rec, ['eventId', 'Event_ID', 'event_id', 'ID'], `EVT-${String(idx + 1).padStart(3, '0')}`);
  const judulAcara = pickProp(rec, ['judulAcara', 'Judul_Acara', 'judul_acara', 'Title'], 'Acara Undangan');
  const rawSlug = pickProp(rec, ['slug', 'Slug_URL', 'slug_url', 'Slug']);
  const fallbackSlug = (judulAcara || eventId)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

  const rawCover = pickProp(rec, [
    'fotoSampulUrl',
    'Foto_Sampul_URL',
    'foto_sampul_url',
    'Cover_URL',
  ]);

  const statusAktifRaw = pickRaw(rec, ['statusAktif', 'Status_Aktif', 'status_aktif']);

  return {
    eventId,
    slug: rawSlug || fallbackSlug || eventId.toLowerCase(),
    judulAcara,
    mempelai1: pickProp(rec, ['mempelai1', 'Nama_Mempelai_1', 'nama_mempelai_1', 'Mempelai_1']),
    mempelai2: pickProp(rec, ['mempelai2', 'Nama_Mempelai_2', 'nama_mempelai_2', 'Mempelai_2']),
    tanggal: normalizeDateString(pickRaw(rec, ['tanggal', 'Tanggal_Acara', 'tanggal_acara', 'Tanggal'])),
    waktu: pickProp(rec, ['waktu', 'Waktu_Acara', 'waktu_acara', 'Waktu']),
    namaLokasi: pickProp(rec, ['namaLokasi', 'Nama_Lokasi', 'nama_lokasi', 'Lokasi']),
    alamatLengkap: pickProp(rec, ['alamatLengkap', 'Alamat_Lengkap', 'alamat_lengkap', 'Alamat']),
    linkMaps: pickProp(rec, ['linkMaps', 'Link_Google_Maps', 'link_google_maps', 'Link_Maps']),
    fotoSampulUrl: normalizeCoverUrl(rawCover),
    musikLatarUrl: pickProp(rec, ['musikLatarUrl', 'Musik_Latar_URL', 'musik_latar_url', 'Musik_URL']),
    warnaTema: pickProp(rec, ['warnaTema', 'Tema_Warna', 'tema_warna', 'Warna_Tema'], '#8C6D46'),
    templateTeksWa: pickProp(
      rec,
      ['templateTeksWa', 'Template_Teks_WA', 'template_teks_wa', 'Template_WA'],
      'Kepada Yth. {nama_tamu},\n\nKami mengundang Anda untuk menghadiri acara kami.\nBuka undangan & tiket QR Anda di:\n{link_undangan}'
    ),
    statusAktif: statusAktifRaw === undefined ? true : parseBool(statusAktifRaw, true),
  };
}

export function normalizeGuestItem(raw: unknown, idx = 0): GuestItem {
  const rec = (raw && typeof raw === 'object' ? raw : {}) as RawRecord;

  const guestId = pickProp(rec, ['guestId', 'Guest_ID', 'guest_id', 'ID'], `GST-${String(idx + 1).padStart(3, '0')}`);
  const eventId = pickProp(rec, ['eventId', 'Event_ID', 'event_id']);
  const namaTamu = pickProp(rec, ['namaTamu', 'Nama_Tamu', 'nama_tamu', 'Nama'], 'Tamu Undangan');

  const rawCategory = pickRaw(rec, ['kategori', 'Kategori_VIP', 'kategori_vip', 'Kategori', 'VIP']);
  const rawJumlah = pickRaw(rec, ['jumlahOrang', 'Jumlah_Hadir', 'jumlah_hadir', 'Jumlah_Orang', 'Jumlah']);
  const parsedJumlah = Number(rawJumlah);

  const rawCheckIn = pickRaw(rec, [
    'statusCheckIn',
    'Status_CheckIn',
    'Status_Check_In',
    'status_checkin',
    'CheckIn',
  ]);

  return {
    guestId,
    eventId,
    namaTamu,
    kategori: normalizeGuestCategory(rawCategory),
    nomorWa: pickProp(rec, ['nomorWa', 'Nomor_WA', 'nomor_wa', 'WA', 'Telepon']),
    statusRsvp: normalizeRsvpStatus(pickRaw(rec, ['statusRsvp', 'Status_RSVP', 'status_rsvp', 'RSVP'])),
    jumlahOrang: Number.isFinite(parsedJumlah) && parsedJumlah >= 0 ? parsedJumlah || 1 : 1,
    statusCheckIn: parseBool(rawCheckIn, false),
    waktuCheckIn: pickProp(rec, [
      'waktuCheckIn',
      'Waktu_CheckIn',
      'Waktu_Check_In',
      'waktu_checkin',
    ]),
  };
}

export function normalizeWishItem(raw: unknown, idx = 0): WishItem {
  const rec = (raw && typeof raw === 'object' ? raw : {}) as RawRecord;
  const rawJumlah = pickRaw(rec, ['jumlahOrang', 'Jumlah_Hadir', 'jumlah_hadir', 'Jumlah_Orang']);
  const parsedJumlah = Number(rawJumlah);

  return {
    wishId: pickProp(rec, ['wishId', 'Wish_ID', 'wish_id', 'ID'], `WSH-${idx + 1}`),
    eventId: pickProp(rec, ['eventId', 'Event_ID', 'event_id']),
    guestId: pickProp(rec, ['guestId', 'Guest_ID', 'guest_id']),
    namaTamu: pickProp(rec, ['namaTamu', 'Nama_Tamu', 'nama_tamu', 'Nama', 'Pengirim'], 'Tamu'),
    statusRsvp: normalizeRsvpStatus(pickRaw(rec, ['statusRsvp', 'Status_RSVP', 'status_rsvp'])),
    jumlahOrang: Number.isFinite(parsedJumlah) && parsedJumlah >= 0 ? parsedJumlah : 1,
    ucapan: pickProp(rec, ['ucapan', 'Ucapan', 'Pesan_Ucapan', 'Pesan', 'Doa']),
    createdAt: pickProp(
      rec,
      ['createdAt', 'Created_At', 'Timestamp', 'Waktu', 'Tanggal'],
      new Date().toISOString()
    ),
  };
}

export function normalizeDatabasePayload(rawPayload: unknown): LocalDatabase {
  const container =
    rawPayload && typeof rawPayload === 'object'
      ? ((rawPayload as RawRecord).data && typeof (rawPayload as RawRecord).data === 'object'
          ? ((rawPayload as RawRecord).data as RawRecord)
          : (rawPayload as RawRecord))
      : {};

  const rawBrand =
    container.brand ??
    container.Config_Brand ??
    container.config_brand ??
    container.configBrand;

  const rawEvents = container.events ?? container.Events ?? [];
  const rawGuests = container.guests ?? container.Guests ?? [];
  const rawWishes =
    container.wishes ??
    container.Wishes ??
    container.RSVP_Wishes ??
    container.rsvp_wishes ??
    [];

  const events = Array.isArray(rawEvents)
    ? rawEvents
        .map((ev, i) => normalizeEventItem(ev, i))
        .filter((ev) => ev.eventId !== '' || ev.judulAcara !== '')
    : [];

  const guests = Array.isArray(rawGuests)
    ? rawGuests
        .map((g, i) => normalizeGuestItem(g, i))
        .filter((g) => g.guestId !== '' || g.namaTamu !== '')
    : [];

  const wishes = Array.isArray(rawWishes)
    ? rawWishes
        .map((w, i) => normalizeWishItem(w, i))
        .filter((w) => w.ucapan !== '' || w.namaTamu !== '')
    : [];

  return {
    brand: normalizeBrandConfig(rawBrand),
    events,
    guests,
    wishes,
  };
}

// ============================================================================
// STORAGE & API HELPERS
// ============================================================================

export function getActiveApiUrl(): string {
  const saved = localStorage.getItem(STORAGE_KEYS.API_URL);
  if (saved && saved.trim().length > 0) {
    return saved.trim();
  }
  return APPS_SCRIPT_URL;
}

export function setSavedApiUrl(url: string): void {
  const trimmed = safeStr(url);
  if (!trimmed || trimmed === APPS_SCRIPT_URL) {
    localStorage.removeItem(STORAGE_KEYS.API_URL);
  } else {
    localStorage.setItem(STORAGE_KEYS.API_URL, trimmed);
  }
}

export function isLiveApiConfigured(): boolean {
  const url = getActiveApiUrl();
  return (
    url.startsWith('https://script.google.com/') &&
    url !== 'MASUKKAN_URL_WEB_APP_ANDA_DISINI'
  );
}

export function readDemoDb(): LocalDatabase {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.DEMO_DB);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.DEMO_DB, JSON.stringify(INITIAL_DEMO_DB));
      return structuredClone(INITIAL_DEMO_DB);
    }
    return normalizeDatabasePayload(JSON.parse(raw));
  } catch {
    return structuredClone(INITIAL_DEMO_DB);
  }
}

export function writeDemoDb(db: LocalDatabase): void {
  localStorage.setItem(STORAGE_KEYS.DEMO_DB, JSON.stringify(db));
}

export function resetDemoDb(): LocalDatabase {
  const fresh = structuredClone(INITIAL_DEMO_DB);
  writeDemoDb(fresh);
  return fresh;
}

export function isAdminAuthenticated(): boolean {
  return sessionStorage.getItem(STORAGE_KEYS.ADMIN_AUTH) === 'true';
}

export function setAdminAuthenticated(val: boolean): void {
  if (val) {
    sessionStorage.setItem(STORAGE_KEYS.ADMIN_AUTH, 'true');
  } else {
    sessionStorage.removeItem(STORAGE_KEYS.ADMIN_AUTH);
  }
}

/**
 * Helper komunikasi GET ke Google Apps Script
 */
async function apiGet<T>(action: string, params: Record<string, string> = {}): Promise<T> {
  const baseUrl = getActiveApiUrl();
  const query = new URLSearchParams({ action, ...params }).toString();
  const res = await fetch(`${baseUrl}?${query}`, {
    method: 'GET',
    redirect: 'follow',
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: Gagal memuat data dari Apps Script`);
  }
  const data = await res.json();
  if (data && data.error) {
    throw new Error(data.error);
  }
  return data as T;
}

/**
 * Helper komunikasi POST ke Google Apps Script
 * Menggunakan Content-Type: text/plain;charset=utf-8 untuk menghindari CORS preflight OPTIONS.
 */
async function apiPost<T>(action: string, payload: unknown): Promise<T> {
  const baseUrl = getActiveApiUrl();
  const res = await fetch(baseUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify({ action, payload }),
    redirect: 'follow',
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: Gagal mengirim data ke Apps Script`);
  }
  const data = await res.json();
  if (data && data.error) {
    throw new Error(data.error);
  }
  return data as T;
}

export async function fetchAllData(): Promise<LocalDatabase> {
  if (isLiveApiConfigured()) {
    const raw = await apiGet<unknown>('getAllData');
    return normalizeDatabasePayload(raw);
  }
  return readDemoDb();
}

export async function testApiConnection(urlToTest: string): Promise<{ ok: boolean; message: string }> {
  const trimmed = safeStr(urlToTest);
  if (!trimmed.startsWith('https://script.google.com/')) {
    return {
      ok: false,
      message: 'URL harus diawali https://script.google.com/macros/s/.../exec',
    };
  }
  const res = await fetch(`${trimmed}?action=ping`, { method: 'GET', redirect: 'follow' });
  if (!res.ok) {
    throw new Error(`Status HTTP ${res.status}`);
  }
  const json = await res.json();
  if (json && json.status === 'ok') {
    return { ok: true, message: 'Koneksi Google Apps Script aktif dan merespons.' };
  }
  return { ok: true, message: 'Endpoint merespons dengan format JSON valid.' };
}

export async function saveBrandConfig(brand: BrandConfig): Promise<BrandConfig> {
  if (isLiveApiConfigured()) {
    const res = await apiPost<RawRecord>('saveBrandConfig', brand);
    return normalizeBrandConfig(res?.brand ?? res?.Config_Brand ?? brand);
  }
  const db = readDemoDb();
  db.brand = { ...brand };
  writeDemoDb(db);
  return db.brand;
}

export async function saveEvent(event: EventItem): Promise<EventItem> {
  if (isLiveApiConfigured()) {
    const res = await apiPost<RawRecord>('saveEvent', event);
    return normalizeEventItem(res?.event ?? res?.Event ?? event);
  }
  const db = readDemoDb();
  const idx = db.events.findIndex((e) => e.eventId === event.eventId);
  if (idx >= 0) {
    db.events[idx] = event;
  } else {
    db.events.unshift(event);
  }
  writeDemoDb(db);
  return event;
}

export async function deleteEvent(eventId: string): Promise<void> {
  if (isLiveApiConfigured()) {
    await apiPost('deleteEvent', { eventId });
    return;
  }
  const db = readDemoDb();
  db.events = db.events.filter((e) => e.eventId !== eventId);
  db.guests = db.guests.filter((g) => g.eventId !== eventId);
  db.wishes = db.wishes.filter((w) => w.eventId !== eventId);
  writeDemoDb(db);
}

export async function bulkAddGuests(
  eventId: string,
  entries: Array<{ namaTamu: string; kategori: GuestCategory; nomorWa: string }>
): Promise<GuestItem[]> {
  if (isLiveApiConfigured()) {
    const res = await apiPost<RawRecord>('bulkAddGuests', { eventId, entries });
    const rawList = res?.guests ?? res?.Guests ?? [];
    return Array.isArray(rawList) ? rawList.map((g, i) => normalizeGuestItem(g, i)) : [];
  }
  const db = readDemoDb();
  let maxNum = db.guests.reduce((max, g) => {
    const match = safeStr(g.guestId).match(/GST-(\d+)/);
    return match ? Math.max(max, parseInt(match[1], 10)) : max;
  }, 0);

  const created: GuestItem[] = entries.map((entry) => {
    maxNum += 1;
    const guestId = `GST-${String(maxNum).padStart(3, '0')}`;
    return {
      guestId,
      eventId,
      namaTamu: entry.namaTamu,
      kategori: entry.kategori,
      nomorWa: entry.nomorWa,
      statusRsvp: 'Belum Konfirmasi',
      jumlahOrang: 1,
      statusCheckIn: false,
      waktuCheckIn: '',
    };
  });

  db.guests = [...created, ...db.guests];
  writeDemoDb(db);
  return created;
}

export async function deleteGuest(guestId: string): Promise<void> {
  if (isLiveApiConfigured()) {
    await apiPost('deleteGuest', { guestId });
    return;
  }
  const db = readDemoDb();
  db.guests = db.guests.filter((g) => g.guestId !== guestId);
  writeDemoDb(db);
}

export async function resetGuestCheckIn(guestId: string): Promise<void> {
  if (isLiveApiConfigured()) {
    await apiPost('resetCheckIn', { guestId });
    return;
  }
  const db = readDemoDb();
  const target = db.guests.find((g) => g.guestId === guestId);
  if (target) {
    target.statusCheckIn = false;
    target.waktuCheckIn = '';
    writeDemoDb(db);
  }
}

export async function submitRsvpWish(input: {
  eventId: string;
  guestId: string;
  namaTamu: string;
  statusRsvp: RsvpStatus;
  jumlahOrang: number;
  ucapan: string;
}): Promise<{ wish: WishItem; guest?: GuestItem }> {
  if (isLiveApiConfigured()) {
    const res = await apiPost<RawRecord>('submitRsvp', input);
    const wish = normalizeWishItem(
      res?.wish ?? res?.Wish ?? {
        wishId: `WSH-${Date.now().toString().slice(-5)}`,
        ...input,
        createdAt: new Date().toISOString(),
      }
    );
    const guest = res?.guest || res?.Guest ? normalizeGuestItem(res.guest ?? res.Guest) : undefined;
    return { wish, guest };
  }
  const db = readDemoDb();
  const wish: WishItem = {
    wishId: `WSH-${Date.now().toString().slice(-5)}`,
    eventId: input.eventId,
    guestId: input.guestId,
    namaTamu: input.namaTamu,
    statusRsvp: input.statusRsvp,
    jumlahOrang: input.jumlahOrang,
    ucapan: input.ucapan,
    createdAt: new Date().toISOString(),
  };
  db.wishes.unshift(wish);

  const guest = db.guests.find(
    (g) => g.eventId === input.eventId && g.guestId === input.guestId
  );
  if (guest) {
    guest.statusRsvp = input.statusRsvp;
    guest.jumlahOrang = input.jumlahOrang;
  }
  writeDemoDb(db);
  return { wish, guest };
}

export async function checkInGuest(
  eventId: string,
  guestIdOrQuery: string
): Promise<CheckInResult> {
  if (isLiveApiConfigured()) {
    const res = await apiPost<RawRecord>('checkInGuest', { eventId, guestId: guestIdOrQuery });
    const rawStatus = safeStr(res?.status, 'not_found') as CheckInResult['status'];
    const guest = res?.guest || res?.Guest ? normalizeGuestItem(res.guest ?? res.Guest) : undefined;
    return {
      status: rawStatus,
      guest,
      message: safeStr(res?.message, 'Status Check-In diterima.'),
    };
  }
  const db = readDemoDb();
  const needle = safeStr(guestIdOrQuery).toLowerCase();

  // Cari di event saat ini terlebih dahulu berdasarkan Guest_ID atau Nama
  const guest = db.guests.find(
    (g) =>
      safeStr(g.eventId) === safeStr(eventId) &&
      (safeStr(g.guestId).toLowerCase() === needle || safeStr(g.namaTamu).toLowerCase() === needle)
  );

  if (!guest) {
    // Cek apakah QR milik event lain
    const otherEventGuest = db.guests.find((g) => safeStr(g.guestId).toLowerCase() === needle);
    if (otherEventGuest) {
      return {
        status: 'wrong_event',
        message: `Tiket ${otherEventGuest.guestId} terdaftar untuk acara lain (${otherEventGuest.eventId}).`,
      };
    }
    return {
      status: 'not_found',
      message: `Data tamu "${guestIdOrQuery}" tidak ditemukan pada daftar acara ini.`,
    };
  }

  if (guest.statusCheckIn) {
    return {
      status: 'already_checked_in',
      guest: { ...guest },
      message: `PERHATIAN: Tamu ini sudah Check-In pada jam ${guest.waktuCheckIn}`,
    };
  }

  const now = new Date();
  const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes()
  ).padStart(2, '0')} WIB`;

  guest.statusCheckIn = true;
  guest.waktuCheckIn = timeStr;
  writeDemoDb(db);

  return {
    status: 'success',
    guest: { ...guest },
    message: `SELAMAT DATANG, ${safeStr(guest.namaTamu).toUpperCase()} (${guest.jumlahOrang} ORANG)`,
  };
}
