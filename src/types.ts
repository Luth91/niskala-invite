export interface BrandConfig {
  brandName: string;
  tagline: string;
  logoUrl: string;
  whatsappAdmin: string;
  pinAdmin: string;
}

export interface EventItem {
  eventId: string;
  slug: string;
  judulAcara: string;
  mempelai1: string;
  mempelai2: string;
  tanggal: string; // YYYY-MM-DD
  waktu: string; // e.g., "10:00 - 14:00 WIB"
  namaLokasi: string;
  alamatLengkap: string;
  linkMaps: string;
  fotoSampulUrl: string;
  musikLatarUrl: string;
  warnaTema: string;
  templateTeksWa: string;
  statusAktif?: boolean;
}

export type GuestCategory = 'VIP' | 'Reguler';
export type RsvpStatus = 'Belum Konfirmasi' | 'Hadir' | 'Tidak Hadir';

export interface GuestItem {
  guestId: string;
  eventId: string;
  namaTamu: string;
  kategori: GuestCategory;
  nomorWa: string;
  statusRsvp: RsvpStatus;
  jumlahOrang: number;
  statusCheckIn: boolean;
  waktuCheckIn: string;
}

export interface WishItem {
  wishId: string;
  eventId: string;
  guestId: string;
  namaTamu: string;
  statusRsvp: RsvpStatus;
  jumlahOrang: number;
  ucapan: string;
  createdAt: string;
}

export interface CheckInResult {
  status: 'success' | 'already_checked_in' | 'not_found' | 'wrong_event';
  guest?: GuestItem;
  message: string;
}

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastMessage {
  id: string;
  type: ToastType;
  title: string;
  description?: string;
}

export type AppViewMode = 'landing' | 'admin' | 'invitation' | 'scanner';
