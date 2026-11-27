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
export const APPS_SCRIPT_URL = 'MASUKKAN_URL_WEB_APP_ANDA_DISINI';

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
      fotoSampulUrl: '/src/assets/images/cover_andi_siska_1795780004742.jpg',
      musikLatarUrl: '',
      warnaTema: '#8C6D46',
      templateTeksWa:
        'Kepada Yth. {nama_tamu},\n\nTanpa mengurangi rasa hormat, perkenankan kami mengundang Bapak/Ibu/Saudara/i untuk menghadiri acara pernikahan kami.\n\nBuka undangan & tiket QR masuk Anda melalui tautan berikut:\n{link_undangan}\n\nMerupakan suatu kehormatan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir.',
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
      fotoSampulUrl: '/src/assets/images/cover_rama_dewi_1795780004839.jpg',
      musikLatarUrl: '',
      warnaTema: '#2F4858',
      templateTeksWa:
        'Yth. {nama_tamu},\n\nKami mengundang Anda untuk berbagi kebahagiaan dalam malam resepsi pernikahan Rama & Dewi.\n\nDetail acara dan E-Ticket QR tersedia di:\n{link_undangan}\n\nSampai jumpa di hari bahagia kami.',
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
      ucapan: 'Selamat menempuh hidup baru Andi dan Siska. Semoga menjadi keluarga yang sakinah, mawaddah, warahmah.',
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

export function getActiveApiUrl(): string {
  const saved = localStorage.getItem(STORAGE_KEYS.API_URL);
  if (saved && saved.trim().length > 0) {
    return saved.trim();
  }
  return APPS_SCRIPT_URL;
}

export function setSavedApiUrl(url: string): void {
  const trimmed = url.trim();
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
    return JSON.parse(raw) as LocalDatabase;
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
    return apiGet<LocalDatabase>('getAllData');
  }
  return readDemoDb();
}

export async function testApiConnection(urlToTest: string): Promise<{ ok: boolean; message: string }> {
  const trimmed = urlToTest.trim();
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
    const res = await apiPost<{ brand: BrandConfig }>('saveBrandConfig', brand);
    return res.brand;
  }
  const db = readDemoDb();
  db.brand = { ...brand };
  writeDemoDb(db);
  return db.brand;
}

export async function saveEvent(event: EventItem): Promise<EventItem> {
  if (isLiveApiConfigured()) {
    const res = await apiPost<{ event: EventItem }>('saveEvent', event);
    return res.event;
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
    const res = await apiPost<{ guests: GuestItem[] }>('bulkAddGuests', { eventId, entries });
    return res.guests;
  }
  const db = readDemoDb();
  let maxNum = db.guests.reduce((max, g) => {
    const match = g.guestId.match(/GST-(\d+)/);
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
    return apiPost<{ wish: WishItem; guest?: GuestItem }>('submitRsvp', input);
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
    return apiPost<CheckInResult>('checkInGuest', { eventId, guestId: guestIdOrQuery });
  }
  const db = readDemoDb();
  const needle = guestIdOrQuery.trim().toLowerCase();

  // Cari di event saat ini terlebih dahulu berdasarkan Guest_ID atau Nama
  const guest = db.guests.find(
    (g) =>
      g.eventId === eventId &&
      (g.guestId.toLowerCase() === needle || g.namaTamu.toLowerCase() === needle)
  );

  if (!guest) {
    // Cek apakah QR milik event lain
    const otherEventGuest = db.guests.find((g) => g.guestId.toLowerCase() === needle);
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
    message: `SELAMAT DATANG, ${guest.namaTamu.toUpperCase()} (${guest.jumlahOrang} ORANG)`,
  };
}
