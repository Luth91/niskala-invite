import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  Check,
  Code2,
  Copy,
  Crown,
  Database,
  Download,
  ExternalLink,
  Eye,
  FileSpreadsheet,
  Loader2,
  LogOut,
  MapPin,
  Palette,
  Plus,
  QrCode,
  RotateCcw,
  Save,
  Search,
  Send,
  Settings,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import {
  APPS_SCRIPT_URL,
  bulkAddGuests,
  DEFAULT_COVER_IMAGE_1,
  deleteEvent,
  deleteGuest,
  getActiveApiUrl,
  isLiveApiConfigured,
  resetDemoDb,
  resetGuestCheckIn,
  saveBrandConfig,
  saveEvent,
  setSavedApiUrl,
  testApiConnection,
} from '../config/api';
import { BrandConfig, EventItem, GuestItem } from '../types';
import { GOOGLE_APPS_SCRIPT_CODE } from '../utils/appsScriptTemplate';
import {
  downloadGuestCsvTemplate,
  formatEntriesToCommaText,
  normalizePhoneNumber,
  parseGuestFile,
  parseManualGuestLines,
} from '../utils/guestImport';
import { generateQrDataUrl } from '../utils/qrTicket';
import { BulkWhatsAppModal } from './BulkWhatsAppModal';

interface AdminDashboardProps {
  brand: BrandConfig;
  events: EventItem[];
  guests: GuestItem[];
  onBrandUpdated: (brand: BrandConfig) => void;
  onEventSaved: (event: EventItem) => void;
  onEventDeleted: (eventId: string) => void;
  onGuestsAdded: (newGuests: GuestItem[]) => void;
  onGuestDeleted: (guestId: string) => void;
  onGuestResetCheckIn: (guestId: string) => void;
  onDatabaseReloadRequested: () => Promise<void>;
  onLogout: () => void;
  onNavigateQuery: (search: string) => void;
  onNotify: (type: 'success' | 'error' | 'warning' | 'info', title: string, description?: string) => void;
}

type AdminTab = 'events' | 'guests' | 'branding' | 'api';

export function AdminDashboard({
  brand,
  events,
  guests,
  onBrandUpdated,
  onEventSaved,
  onEventDeleted,
  onGuestsAdded,
  onGuestDeleted,
  onGuestResetCheckIn,
  onDatabaseReloadRequested,
  onLogout,
  onNavigateQuery,
  onNotify,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('events');

  // Module A: White-Label Branding State
  const [brandForm, setBrandForm] = useState<BrandConfig>(brand);
  const [savingBrand, setSavingBrand] = useState(false);

  // Module B: Events State
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [savingEvent, setSavingEvent] = useState(false);
  const [eventForm, setEventForm] = useState<EventItem>({
    eventId: '',
    slug: '',
    judulAcara: '',
    mempelai1: '',
    mempelai2: '',
    tanggal: '2026-12-27',
    waktu: '10:00 - 14:00 WIB',
    namaLokasi: '',
    alamatLengkap: '',
    linkMaps: '',
    fotoSampulUrl: DEFAULT_COVER_IMAGE_1,
    musikLatarUrl: '',
    warnaTema: '#8C6D46',
    templateTeksWa:
      'Kepada Yth. {nama_tamu},\n\nKami mengundang Anda untuk menghadiri acara pernikahan kami.\nBuka undangan & tiket QR Anda di:\n{link_undangan}',
  });

  // Module C: Guests & Bulk Input State
  const [selectedEventId, setSelectedEventId] = useState<string>(events[0]?.eventId || '');
  const [bulkText, setBulkText] = useState(
    'Bapak Agus Salim, VIP, 628123456001\nIbu Maya Lestari, Reguler, 628198765432'
  );
  const [generatingGuests, setGeneratingGuests] = useState(false);
  const [importingFile, setImportingFile] = useState(false);
  const [uploadedFileSummary, setUploadedFileSummary] = useState<string>('');
  const [bulkWaModalOpen, setBulkWaModalOpen] = useState(false);
  const [guestSearch, setGuestSearch] = useState('');
  const [guestFilter, setGuestFilter] = useState<'all' | 'VIP' | 'Reguler' | 'checked_in'>('all');
  const [previewQrGuest, setPreviewQrGuest] = useState<{ guest: GuestItem; qrUrl: string } | null>(
    null
  );
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // API Setup State
  const [apiUrlInput, setApiUrlInput] = useState<string>(getActiveApiUrl());
  const [testingApi, setTestingApi] = useState(false);
  const [copiedCodeGs, setCopiedCodeGs] = useState(false);

  useEffect(() => {
    setBrandForm(brand);
  }, [brand]);

  useEffect(() => {
    if (!selectedEventId && events[0]) {
      setSelectedEventId(events[0].eventId);
    }
  }, [events, selectedEventId]);

  const selectedEvent = useMemo(
    () => events.find((e) => e.eventId === selectedEventId) || events[0],
    [events, selectedEventId]
  );

  const selectedEventGuests = useMemo(() => {
    if (!selectedEvent) return [];
    return guests.filter((g) => g.eventId === selectedEvent.eventId);
  }, [guests, selectedEvent]);

  const filteredGuests = useMemo(() => {
    return selectedEventGuests
      .filter((g) => {
        if (guestFilter === 'VIP') return g.kategori === 'VIP';
        if (guestFilter === 'Reguler') return g.kategori === 'Reguler';
        if (guestFilter === 'checked_in') return g.statusCheckIn;
        return true;
      })
      .filter((g) => {
        const q = (guestSearch || '').trim().toLowerCase();
        if (!q) return true;
        return (
          String(g.namaTamu ?? '').toLowerCase().includes(q) ||
          String(g.guestId ?? '').toLowerCase().includes(q) ||
          String(g.nomorWa ?? '').toLowerCase().includes(q)
        );
      });
  }, [guests, selectedEvent, guestFilter, guestSearch]);

  const buildBaseOriginUrl = () => {
    return `${window.location.origin}${window.location.pathname}`;
  };

  const buildInvitationUrl = (slug: string, guestId: string) => {
    return `${buildBaseOriginUrl()}?event=${encodeURIComponent(slug)}&guest=${encodeURIComponent(
      guestId
    )}`;
  };

  const buildScannerUrl = (eventId: string) => {
    return `${buildBaseOriginUrl()}?mode=scanner&event=${encodeURIComponent(eventId)}`;
  };

  const handleCopyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onNotify('success', `${label} disalin`, text);
    } catch {
      onNotify('warning', 'Gagal menyalin otomatis', 'Silakan salin tautan secara manual.');
    }
  };

  // Save White-Label Branding
  const handleSaveBrand = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!brandForm.brandName.trim() || !brandForm.pinAdmin.trim()) {
      onNotify('warning', 'Data belum lengkap', 'Nama Brand dan PIN Admin wajib diisi.');
      return;
    }
    setSavingBrand(true);
    try {
      const updated = await saveBrandConfig(brandForm);
      onBrandUpdated(updated);
      onNotify('success', 'Pengaturan White-Label disimpan', `Identitas "${updated.brandName}" aktif.`);
    } catch (err) {
      onNotify('error', 'Gagal menyimpan branding', err instanceof Error ? err.message : undefined);
    } finally {
      setSavingBrand(false);
    }
  };

  // Open Create/Edit Event Modal
  const openNewEventModal = () => {
    const nextNum = events.length + 1;
    setEventForm({
      eventId: `EVT-${String(nextNum).padStart(3, '0')}`,
      slug: '',
      judulAcara: '',
      mempelai1: '',
      mempelai2: '',
      tanggal: '2026-12-27',
      waktu: '10:00 - 14:00 WIB',
      namaLokasi: '',
      alamatLengkap: '',
      linkMaps: '',
      fotoSampulUrl: DEFAULT_COVER_IMAGE_1,
      musikLatarUrl: '',
      warnaTema: '#8C6D46',
      templateTeksWa:
        'Kepada Yth. {nama_tamu},\n\nKami mengundang Anda untuk menghadiri acara kami.\nBuka undangan & tiket QR masuk Anda:\n{link_undangan}',
    });
    setEventModalOpen(true);
  };

  const openEditEventModal = (ev: EventItem) => {
    setEventForm({ ...ev });
    setEventModalOpen(true);
  };

  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!String(eventForm.judulAcara ?? '').trim() || !String(eventForm.slug ?? '').trim()) {
      onNotify('warning', 'Form belum lengkap', 'Judul Acara dan Slug URL wajib diisi.');
      return;
    }
    setSavingEvent(true);
    try {
      const cleanSlug = String(eventForm.slug ?? '')
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/(^-|-$)/g, '');
      const saved = await saveEvent({ ...eventForm, slug: cleanSlug });
      onEventSaved(saved);
      setSelectedEventId(saved.eventId);
      setEventModalOpen(false);
      onNotify('success', 'Acara berhasil disimpan', `Slug aktif: ?event=${saved.slug}`);
    } catch (err) {
      onNotify('error', 'Gagal menyimpan acara', err instanceof Error ? err.message : undefined);
    } finally {
      setSavingEvent(false);
    }
  };

  const handleDeleteEvent = async (eventId: string) => {
    try {
      await deleteEvent(eventId);
      onEventDeleted(eventId);
      onNotify('info', 'Acara dihapus', `Acara ${eventId} beserta daftar tamunya telah dihapus.`);
    } catch (err) {
      onNotify('error', 'Gagal menghapus acara', err instanceof Error ? err.message : undefined);
    }
  };

  // Upload CSV / XLSX / PDF Daftar Tamu
  const handleGuestFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImportingFile(true);
    try {
      const entries = await parseGuestFile(file);
      if (entries.length === 0) {
        onNotify(
          'warning',
          'Tidak ada data tamu ditemukan',
          'Pastikan file berisi kolom Nama Tamu, Kategori (VIP/Reguler), dan Nomor WA.'
        );
        return;
      }

      const formatted = formatEntriesToCommaText(entries);
      setBulkText((prev) => {
        const trimmed = prev.trim();
        const isDefaultSample =
          trimmed ===
          'Bapak Agus Salim, VIP, 628123456001\nIbu Maya Lestari, Reguler, 628198765432';
        if (!trimmed || isDefaultSample) return formatted;
        return `${trimmed}\n${formatted}`;
      });
      setUploadedFileSummary(`${file.name} (${entries.length} tamu terbaca)`);
      onNotify(
        'success',
        `${entries.length} tamu diekstrak dari ${file.name}`,
        'Periksa hasil di kotak daftar tamu, lalu klik "Generate Link & Simpan Tamu".'
      );
    } catch (err) {
      onNotify(
        'error',
        'Gagal membaca file daftar tamu',
        err instanceof Error ? err.message : 'Pastikan format file CSV, XLSX, atau PDF valid.'
      );
    } finally {
      setImportingFile(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  // Bulk Generate Guests (Format Koma)
  const handleBulkGenerate = async () => {
    if (!selectedEvent) {
      onNotify('warning', 'Pilih acara terlebih dahulu');
      return;
    }

    const entries = parseManualGuestLines(bulkText);
    if (entries.length === 0) {
      onNotify(
        'warning',
        'Daftar tamu kosong',
        'Ketik minimal 1 baris (Nama Tamu, Kategori, Nomor WA) atau unggah file CSV/XLSX/PDF.'
      );
      return;
    }

    setGeneratingGuests(true);
    try {
      const created = await bulkAddGuests(selectedEvent.eventId, entries);
      onGuestsAdded(created);
      setBulkText('');
      setUploadedFileSummary('');
      onNotify(
        'success',
        `${created.length} Tamu berhasil dibuat`,
        `ID unik dan tautan undangan untuk ${selectedEvent.judulAcara} siap digunakan.`
      );
    } catch (err) {
      onNotify('error', 'Gagal membuat daftar tamu', err instanceof Error ? err.message : undefined);
    } finally {
      setGeneratingGuests(false);
    }
  };

  const buildGuestWhatsAppUrl = (guest: GuestItem): string => {
    if (!selectedEvent) return 'https://wa.me/';
    const linkUndangan = buildInvitationUrl(selectedEvent.slug, guest.guestId);
    const template =
      selectedEvent.templateTeksWa ||
      'Kepada Yth. {nama_tamu},\n\nBuka undangan & tiket QR Anda:\n{link_undangan}';
    const message = template
      .replace(/\{nama_tamu\}/gi, guest.namaTamu)
      .replace(/\{link_undangan\}/gi, linkUndangan);
    const cleanPhone = normalizePhoneNumber(guest.nomorWa);
    return cleanPhone
      ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`
      : `https://wa.me/?text=${encodeURIComponent(message)}`;
  };

  const handleOpenWhatsApp = (guest: GuestItem) => {
    if (!selectedEvent) return;
    const waUrl = buildGuestWhatsAppUrl(guest);
    const anchor = document.createElement('a');
    anchor.href = waUrl;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  };

  const handlePreviewGuestQr = async (guest: GuestItem) => {
    if (!selectedEvent) return;
    const url = await generateQrDataUrl(selectedEvent.eventId, guest.guestId);
    setPreviewQrGuest({ guest, qrUrl: url });
  };

  // API Setup Actions
  const handleSaveApiUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavedApiUrl(apiUrlInput);
    onNotify(
      'success',
      'Konfigurasi URL API diperbarui',
      isLiveApiConfigured()
        ? 'Aplikasi sekarang menggunakan Google Apps Script Web App Anda.'
        : 'Menggunakan Mode Sandbox Lokal.'
    );
    await onDatabaseReloadRequested();
  };

  const handleTestConnection = async () => {
    setTestingApi(true);
    try {
      const res = await testApiConnection(apiUrlInput);
      onNotify(res.ok ? 'success' : 'warning', 'Hasil Uji Koneksi', res.message);
    } catch (err) {
      onNotify(
        'error',
        'Koneksi ke Apps Script gagal',
        err instanceof Error ? err.message : 'Pastikan deployment diset ke "Anyone".'
      );
    } finally {
      setTestingApi(false);
    }
  };

  const handleResetDemo = async () => {
    setSavedApiUrl(APPS_SCRIPT_URL);
    setApiUrlInput(APPS_SCRIPT_URL);
    resetDemoDb();
    await onDatabaseReloadRequested();
    onNotify('info', 'Data Demo di-reset', 'Database lokal dikembalikan ke data awal.');
  };

  const navItems: Array<{ id: AdminTab; label: string; Icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'events', label: 'Manajemen Acara', Icon: Calendar },
    { id: 'guests', label: 'Tamu & Bulk WA', Icon: Users },
    { id: 'branding', label: 'White-Label Brand', Icon: Palette },
    { id: 'api', label: 'Setup URL API', Icon: Database },
  ];

  return (
    <div className="min-h-screen bg-[#F9F8F6] text-zinc-900 flex flex-col lg:flex-row">
      {/* Sidebar Navigation (260px desktop) */}
      <aside className="w-full lg:w-[260px] bg-white border-b lg:border-b-0 lg:border-r border-zinc-200 flex flex-col shrink-0">
        <div className="p-6 border-b border-zinc-100 flex items-center justify-between lg:block">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">
              Reseller Console
            </p>
            <p className="font-serif text-xl font-semibold text-zinc-900 mt-0.5 truncate">
              {brand.brandName}
            </p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="lg:hidden px-3 py-1.5 text-xs font-medium text-zinc-600 border border-zinc-200 rounded-lg"
          >
            Keluar
          </button>
        </div>

        <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto">
          {navItems.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`px-3.5 py-2.5 rounded-xl text-sm font-medium inline-flex items-center gap-2.5 transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-zinc-900 text-white'
                    : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        <div className="hidden lg:flex mt-auto p-4 border-t border-zinc-100 flex-col gap-2">
          <button
            type="button"
            onClick={() => onNavigateQuery('')}
            className="w-full px-3.5 py-2 text-xs font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-lg text-left inline-flex items-center justify-between"
          >
            <span>Lihat Landing Page</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="w-full px-3.5 py-2 text-xs font-medium text-red-700 hover:bg-red-50 rounded-lg text-left inline-flex items-center gap-2"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Keluar Admin</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Breadcrumb Bar */}
        <header className="bg-white border-b border-zinc-200 px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-sm text-zinc-500 truncate">
            <span>Dashboard</span>
            <span>/</span>
            <span className="font-semibold text-zinc-900">
              {navItems.find((n) => n.id === activeTab)?.label}
            </span>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden sm:inline text-xs text-zinc-500">
              {isLiveApiConfigured() ? 'Database: Google Apps Script' : 'Database: Sandbox Lokal'}
            </span>
            {activeTab === 'events' && (
              <button
                type="button"
                onClick={openNewEventModal}
                className="px-4 py-2 text-xs font-semibold text-white bg-zinc-900 rounded-lg hover:bg-zinc-800 inline-flex items-center gap-1.5 min-h-[38px] whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Acara</span>
              </button>
            )}
          </div>
        </header>

        <main className="p-6 max-w-6xl w-full mx-auto space-y-6">
          {/* MODUL B: MANAJEMEN ACARA */}
          {activeTab === 'events' && (
            <>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="font-serif text-3xl font-semibold text-zinc-900">
                    Daftar Acara Undangan
                  </h1>
                  <p className="text-sm text-zinc-600 mt-1">
                    Kelola acara klien, warna tema undangan, dan bagikan tautan scanner ke panitia.
                  </p>
                </div>
              </div>

              {events.length === 0 ? (
                <div className="bg-white border border-zinc-200 rounded-2xl p-12 text-center">
                  <p className="font-serif text-2xl font-semibold text-zinc-900">
                    Belum Ada Acara Terdaftar
                  </p>
                  <p className="text-sm text-zinc-500 mt-1">
                    Buat acara pertama Anda untuk mulai membagikan undangan digital dan QR tiket.
                  </p>
                  <button
                    type="button"
                    onClick={openNewEventModal}
                    className="mt-5 px-5 py-2.5 text-sm font-semibold text-white bg-zinc-900 rounded-lg hover:bg-zinc-800 inline-flex items-center gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Buat Acara Pertama</span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {events.map((ev) => {
                    const evGuests = guests.filter((g) => g.eventId === ev.eventId);
                    const checkedInCount = evGuests.filter((g) => g.statusCheckIn).length;
                    const firstGuest = evGuests[0];
                    return (
                      <div
                        key={ev.eventId}
                        className="bg-white border border-zinc-200 rounded-2xl overflow-hidden flex flex-col"
                      >
                        <div className="relative h-44 bg-zinc-200">
                          {ev.fotoSampulUrl ? (
                            <img
                              src={ev.fotoSampulUrl}
                              alt={ev.judulAcara}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : null}
                          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                          <div className="absolute bottom-4 left-5 right-5 text-white">
                            <p className="text-xs font-mono text-amber-200">
                              {ev.eventId} · /{ev.slug}
                            </p>
                            <h2 className="font-serif text-2xl font-semibold truncate">
                              {ev.judulAcara}
                            </h2>
                          </div>
                        </div>

                        <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                          <div className="space-y-1.5 text-sm text-zinc-600">
                            <p className="font-semibold text-zinc-900">
                              {ev.mempelai1} &amp; {ev.mempelai2}
                            </p>
                            <p className="text-xs">
                              {ev.tanggal} · {ev.waktu}
                            </p>
                            <p className="text-xs flex items-center gap-1.5">
                              <MapPin className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                              <span className="truncate">{ev.namaLokasi}</span>
                            </p>
                            <p className="text-xs text-zinc-500 pt-1 tabular-nums">
                              Tamu: <strong className="text-zinc-900">{evGuests.length}</strong> ·
                              Check-In: <strong className="text-emerald-700">{checkedInCount}</strong>
                            </p>
                          </div>

                          <div className="pt-4 border-t border-zinc-100 flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedEventId(ev.eventId);
                                setActiveTab('guests');
                              }}
                              className="px-3 py-2 text-xs font-semibold text-white bg-zinc-900 rounded-lg hover:bg-zinc-800 inline-flex items-center gap-1.5"
                            >
                              <Users className="w-3.5 h-3.5" />
                              <span>Kelola Tamu</span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                handleCopyText(buildScannerUrl(ev.eventId), 'Link Scanner Panitia')
                              }
                              className="px-3 py-2 text-xs font-medium text-zinc-800 bg-amber-50 border border-amber-200 rounded-lg hover:bg-amber-100 inline-flex items-center gap-1.5"
                            >
                              <Copy className="w-3.5 h-3.5" />
                              <span>Salin Link Scanner</span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                onNavigateQuery(`?mode=scanner&event=${encodeURIComponent(ev.eventId)}`)
                              }
                              className="px-3 py-2 text-xs font-medium text-zinc-700 bg-zinc-100 rounded-lg hover:bg-zinc-200 inline-flex items-center gap-1.5"
                            >
                              <QrCode className="w-3.5 h-3.5" />
                              <span>Buka Scanner</span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                onNavigateQuery(
                                  `?event=${encodeURIComponent(ev.slug)}${
                                    firstGuest ? `&guest=${encodeURIComponent(firstGuest.guestId)}` : ''
                                  }`
                                )
                              }
                              className="px-3 py-2 text-xs font-medium text-zinc-700 bg-zinc-100 rounded-lg hover:bg-zinc-200 inline-flex items-center gap-1.5"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Preview</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => openEditEventModal(ev)}
                              className="px-3 py-2 text-xs font-medium text-zinc-700 border border-zinc-200 rounded-lg hover:bg-zinc-50"
                            >
                              Edit
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDeleteEvent(ev.eventId)}
                              className="p-2 text-red-600 hover:bg-red-50 rounded-lg ml-auto"
                              aria-label={`Hapus acara ${ev.judulAcara}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* MODUL C: GENERATOR TAMU MASSAL & WHATSAPP */}
          {activeTab === 'guests' && (
            <>
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                  <h1 className="font-serif text-3xl font-semibold text-zinc-900">
                    Generator Tamu Massal &amp; Kirim WhatsApp
                  </h1>
                  <p className="text-sm text-zinc-600 mt-1">
                    Tempel daftar tamu sekaligus untuk membuat ID unik, tiket QR, dan tautan WhatsApp.
                  </p>
                </div>

                <div className="w-full md:w-72">
                  <label className="block text-xs font-medium text-zinc-500 mb-1">
                    Pilih Acara Aktif
                  </label>
                  <select
                    value={selectedEvent?.eventId || ''}
                    onChange={(e) => setSelectedEventId(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm font-medium bg-white border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-zinc-900"
                  >
                    {events.map((ev) => (
                      <option key={ev.eventId} value={ev.eventId}>
                        {ev.judulAcara} ({ev.eventId})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Bulk Input + Upload CSV/XLSX/PDF Box */}
              <div className="bg-white border border-zinc-200 rounded-2xl p-6 space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-zinc-900">
                      Tambah &amp; Impor Daftar Tamu
                    </h2>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      Format ketik manual per baris (pisah dengan koma):{' '}
                      <span className="font-mono bg-zinc-100 px-1.5 py-0.5 rounded text-zinc-800">
                        Nama Tamu, Kategori VIP/Reguler, Nomor WA
                      </span>
                    </p>
                  </div>

                  {/* Upload CSV / XLSX / PDF & Template Buttons */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".csv,.xlsx,.xls,.pdf,text/csv,application/pdf,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
                      onChange={handleGuestFileUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={importingFile}
                      className="px-3.5 py-2 text-xs font-semibold text-zinc-900 bg-amber-50 border border-amber-300 hover:bg-amber-100 rounded-lg transition-colors inline-flex items-center gap-1.5 min-h-[38px] disabled:opacity-60"
                    >
                      {importingFile ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Upload className="w-3.5 h-3.5" />
                      )}
                      <span>Upload CSV / XLSX / PDF</span>
                    </button>
                    <button
                      type="button"
                      onClick={downloadGuestCsvTemplate}
                      className="px-3 py-2 text-xs font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-lg transition-colors inline-flex items-center gap-1.5 min-h-[38px]"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Template CSV</span>
                    </button>
                  </div>
                </div>

                {uploadedFileSummary && (
                  <div className="flex items-center justify-between gap-2 px-3.5 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                    <div className="flex items-center gap-2 min-w-0">
                      <FileSpreadsheet className="w-4 h-4 text-emerald-700 shrink-0" />
                      <span className="truncate font-medium">Impor berhasil: {uploadedFileSummary}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setUploadedFileSummary('')}
                      className="text-emerald-700 hover:text-emerald-950 p-0.5"
                      aria-label="Hapus info file"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                <textarea
                  rows={5}
                  value={bulkText}
                  onChange={(e) => setBulkText(e.target.value)}
                  placeholder={'Contoh:\nBapak Budi Santoso, VIP, 628123456789\nSiti Aminah, Reguler, 081987654321'}
                  className="w-full p-3.5 text-sm font-mono border border-zinc-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-zinc-900"
                />

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-zinc-500">
                    Nomor berawalan <span className="font-mono">08</span> otomatis diubah ke{' '}
                    <span className="font-mono">628</span>. Kategori selain &ldquo;VIP&rdquo; dicatat
                    sebagai Reguler.
                  </p>
                  <button
                    type="button"
                    onClick={handleBulkGenerate}
                    disabled={generatingGuests || !selectedEvent}
                    className="px-5 py-2.5 text-sm font-semibold text-white bg-zinc-900 rounded-lg hover:bg-zinc-800 transition-colors inline-flex items-center gap-2 disabled:opacity-60 min-h-[44px]"
                  >
                    {generatingGuests ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Plus className="w-4 h-4" />
                    )}
                    <span>Generate Link &amp; Simpan Tamu</span>
                  </button>
                </div>
              </div>

              {/* Guest Table */}
              <div className="bg-white border border-zinc-200 rounded-2xl overflow-hidden">
                <div className="p-5 border-b border-zinc-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="relative flex-1 max-w-sm">
                    <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={guestSearch}
                      onChange={(e) => setGuestSearch(e.target.value)}
                      placeholder="Cari nama, ID tamu, atau nomor WA..."
                      className="w-full pl-10 pr-4 py-2 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-zinc-900"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-1 p-1 bg-zinc-100 rounded-lg overflow-x-auto">
                      {(
                        [
                          { id: 'all', label: 'Semua' },
                          { id: 'VIP', label: 'VIP' },
                          { id: 'Reguler', label: 'Reguler' },
                          { id: 'checked_in', label: 'Sudah Check-In' },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setGuestFilter(tab.id)}
                          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                            guestFilter === tab.id
                              ? 'bg-white text-zinc-900 shadow-sm'
                              : 'text-zinc-600 hover:text-zinc-900'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => setBulkWaModalOpen(true)}
                      disabled={!selectedEvent || selectedEventGuests.length === 0}
                      className="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors inline-flex items-center gap-1.5 min-h-[38px] whitespace-nowrap disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Kirim WA Otomatis ke Semua</span>
                    </button>
                  </div>
                </div>

                {filteredGuests.length === 0 ? (
                  <div className="p-10 text-center text-sm text-zinc-500">
                    Tidak ada tamu yang cocok dengan filter pencarian.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-zinc-200 bg-[#F9F8F6] text-xs font-semibold text-zinc-600">
                          <th className="py-3 px-4">ID</th>
                          <th className="py-3 px-4">Nama Tamu</th>
                          <th className="py-3 px-4">Kategori</th>
                          <th className="py-3 px-4">Status RSVP</th>
                          <th className="py-3 px-4">Status Check-In</th>
                          <th className="py-3 px-4 text-right">Aksi Cepat</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-100 text-sm">
                        {filteredGuests.map((g) => (
                          <tr key={g.guestId} className="hover:bg-zinc-50/80 transition-colors">
                            <td className="py-3 px-4 font-mono text-xs text-zinc-500 tabular-nums whitespace-nowrap">
                              {g.guestId}
                            </td>
                            <td className="py-3 px-4">
                              <p className="font-semibold text-zinc-900">{g.namaTamu}</p>
                              <p className="text-xs text-zinc-500 font-mono">
                                {g.nomorWa || 'Tanpa nomor WA'}
                              </p>
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              {g.kategori === 'VIP' ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300">
                                  <Crown className="w-3.5 h-3.5 text-amber-700" />
                                  <span>VIP</span>
                                </span>
                              ) : (
                                <span className="text-xs font-medium text-zinc-600">Reguler</span>
                              )}
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap text-xs">
                              <span
                                className={
                                  g.statusRsvp === 'Hadir'
                                    ? 'text-emerald-700 font-semibold'
                                    : g.statusRsvp === 'Tidak Hadir'
                                    ? 'text-red-700 font-medium'
                                    : 'text-zinc-500'
                                }
                              >
                                {g.statusRsvp}
                                {g.statusRsvp === 'Hadir' ? ` (${g.jumlahOrang})` : ''}
                              </span>
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap text-xs">
                              {g.statusCheckIn ? (
                                <div className="inline-flex items-center gap-2">
                                  <span className="text-emerald-700 font-semibold tabular-nums">
                                    Hadir · {g.waktuCheckIn}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      await resetGuestCheckIn(g.guestId);
                                      onGuestResetCheckIn(g.guestId);
                                      onNotify('info', 'Status Check-In direset', g.namaTamu);
                                    }}
                                    title="Reset status Check-In"
                                    className="text-zinc-400 hover:text-zinc-700"
                                  >
                                    <RotateCcw className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              ) : (
                                <span className="text-zinc-400">Belum Hadir</span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              <div className="inline-flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    selectedEvent &&
                                    handleCopyText(
                                      buildInvitationUrl(selectedEvent.slug, g.guestId),
                                      'Link Undangan'
                                    )
                                  }
                                  className="px-2.5 py-1.5 text-xs font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-md inline-flex items-center gap-1"
                                  title="Copy Link Undangan"
                                >
                                  <Copy className="w-3.5 h-3.5" />
                                  <span>Copy Link</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleOpenWhatsApp(g)}
                                  className="px-2.5 py-1.5 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-md inline-flex items-center gap-1"
                                  title="Kirim via WhatsApp"
                                >
                                  <Send className="w-3.5 h-3.5" />
                                  <span>WhatsApp</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handlePreviewGuestQr(g)}
                                  className="px-2.5 py-1.5 text-xs font-medium text-zinc-700 border border-zinc-200 hover:bg-zinc-50 rounded-md inline-flex items-center gap-1"
                                  title="Preview Tiket QR"
                                >
                                  <QrCode className="w-3.5 h-3.5" />
                                  <span>Tiket QR</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await deleteGuest(g.guestId);
                                    onGuestDeleted(g.guestId);
                                    onNotify('info', 'Tamu dihapus', g.namaTamu);
                                  }}
                                  className="p-1.5 text-zinc-400 hover:text-red-600 rounded-md"
                                  aria-label={`Hapus ${g.namaTamu}`}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}

          {/* MODUL A: PENGATURAN WHITE-LABEL */}
          {activeTab === 'branding' && (
            <div className="max-w-2xl space-y-6">
              <div>
                <h1 className="font-serif text-3xl font-semibold text-zinc-900">
                  Pengaturan White-Label Reseller
                </h1>
                <p className="text-sm text-zinc-600 mt-1">
                  Sesuaikan identitas bisnis Anda. Perubahan langsung muncul di header, landing page,
                  dan footer setiap undangan publik.
                </p>
              </div>

              <form
                onSubmit={handleSaveBrand}
                className="bg-white border border-zinc-200 rounded-2xl p-6 space-y-4"
              >
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                    Nama Brand / Usaha Undangan
                  </label>
                  <input
                    type="text"
                    value={brandForm.brandName}
                    onChange={(e) => setBrandForm({ ...brandForm, brandName: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-zinc-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                    Tagline Brand
                  </label>
                  <input
                    type="text"
                    value={brandForm.tagline}
                    onChange={(e) => setBrandForm({ ...brandForm, tagline: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-zinc-900"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                      URL Logo (Opsional)
                    </label>
                    <input
                      type="url"
                      value={brandForm.logoUrl}
                      onChange={(e) => setBrandForm({ ...brandForm, logoUrl: e.target.value })}
                      placeholder="https://..."
                      className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-zinc-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                      Nomor WhatsApp Admin (diawali 62)
                    </label>
                    <input
                      type="text"
                      value={brandForm.whatsappAdmin}
                      onChange={(e) =>
                        setBrandForm({ ...brandForm, whatsappAdmin: e.target.value })
                      }
                      placeholder="6281234567890"
                      className="w-full px-3.5 py-2.5 text-sm font-mono border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-zinc-900"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                    PIN Login Admin
                  </label>
                  <input
                    type="text"
                    value={brandForm.pinAdmin}
                    onChange={(e) => setBrandForm({ ...brandForm, pinAdmin: e.target.value })}
                    className="w-full sm:w-56 px-3.5 py-2.5 text-sm font-mono border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-zinc-900"
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={savingBrand}
                    className="px-5 py-2.5 text-sm font-semibold text-white bg-zinc-900 rounded-lg hover:bg-zinc-800 transition-colors inline-flex items-center gap-2 min-h-[44px] disabled:opacity-60"
                  >
                    {savingBrand ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Save className="w-4 h-4" />
                    )}
                    <span>Simpan Identitas Brand</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* SETUP URL API & GOOGLE APPS SCRIPT */}
          {activeTab === 'api' && (
            <div className="space-y-6 max-w-4xl">
              <div>
                <h1 className="font-serif text-3xl font-semibold text-zinc-900">
                  Setup URL API Google Apps Script
                </h1>
                <p className="text-sm text-zinc-600 mt-1">
                  Pembeli produk dapat mengganti URL database Google Sheets sendiri di sini (tersimpan
                  di <span className="font-mono text-xs">localStorage</span>) tanpa mengedit kode.
                </p>
              </div>

              <form
                onSubmit={handleSaveApiUrl}
                className="bg-white border border-zinc-200 rounded-2xl p-6 space-y-4"
              >
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                    URL Web App Google Apps Script
                  </label>
                  <input
                    type="text"
                    value={apiUrlInput}
                    onChange={(e) => setApiUrlInput(e.target.value)}
                    placeholder="https://script.google.com/macros/s/.../exec"
                    className="w-full px-3.5 py-2.5 text-sm font-mono border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-zinc-900"
                  />
                  <p className="mt-1.5 text-xs text-zinc-500">
                    Saat ini:{' '}
                    <span className="font-semibold text-zinc-800">
                      {isLiveApiConfigured()
                        ? 'Terhubung ke Google Apps Script Web App'
                        : 'Mode Sandbox Lokal (Data tersimpan di browser untuk demo instan)'}
                    </span>
                  </p>
                </div>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="submit"
                    className="px-4 py-2.5 text-sm font-semibold text-white bg-zinc-900 rounded-lg hover:bg-zinc-800 inline-flex items-center gap-2 min-h-[42px]"
                  >
                    <Settings className="w-4 h-4" />
                    <span>Simpan URL API</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleTestConnection}
                    disabled={testingApi}
                    className="px-4 py-2.5 text-sm font-medium text-zinc-800 bg-white border border-zinc-300 rounded-lg hover:border-zinc-900 inline-flex items-center gap-2 min-h-[42px]"
                  >
                    {testingApi ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                    <span>Uji Koneksi API</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleResetDemo}
                    className="px-4 py-2.5 text-sm font-medium text-zinc-600 hover:text-zinc-900 bg-zinc-100 rounded-lg inline-flex items-center gap-2 min-h-[42px]"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Reset Mode Demo Lokal</span>
                  </button>
                </div>
              </form>

              {/* Backend Code.gs viewer */}
              <div className="bg-white border border-zinc-200 rounded-2xl p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <div className="flex items-center gap-2">
                    <Code2 className="w-5 h-5 text-zinc-700" />
                    <div>
                      <h2 className="text-base font-semibold text-zinc-900">
                        Kode Backend Google Apps Script (Code.gs)
                      </h2>
                      <p className="text-xs text-zinc-500">
                        Tempel ke Extensions &gt; Apps Script di Google Sheets lalu jalankan{' '}
                        <span className="font-mono">setupSheets()</span> dan Deploy sebagai Web App.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      handleCopyText(GOOGLE_APPS_SCRIPT_CODE, 'Kode Apps Script (Code.gs)');
                      setCopiedCodeGs(true);
                      setTimeout(() => setCopiedCodeGs(false), 2000);
                    }}
                    className="px-3.5 py-2 text-xs font-semibold text-white bg-zinc-900 rounded-lg hover:bg-zinc-800 inline-flex items-center gap-1.5"
                  >
                    {copiedCodeGs ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedCodeGs ? 'Tersalin' : 'Salin Code.gs'}</span>
                  </button>
                </div>

                <pre className="p-4 rounded-xl bg-zinc-950 text-zinc-100 text-xs font-mono overflow-x-auto max-h-80 leading-relaxed">
                  {GOOGLE_APPS_SCRIPT_CODE}
                </pre>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Modal Tambah / Edit Acara */}
      {eventModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-zinc-200 rounded-2xl max-w-2xl w-full p-6 my-8 shadow-xl">
            <div className="flex items-center justify-between pb-4 border-b border-zinc-100">
              <h2 className="font-serif text-2xl font-semibold text-zinc-900">
                Pengaturan Acara Undangan
              </h2>
              <button
                type="button"
                onClick={() => setEventModalOpen(false)}
                className="p-1.5 text-zinc-400 hover:text-zinc-700 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEvent} className="mt-5 space-y-4 max-h-[75vh] overflow-y-auto pr-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">Judul Acara</label>
                  <input
                    type="text"
                    required
                    value={eventForm.judulAcara}
                    onChange={(e) => setEventForm({ ...eventForm, judulAcara: e.target.value })}
                    placeholder="The Wedding of Budi & Ani"
                    className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Slug URL (tanpa spasi)
                  </label>
                  <input
                    type="text"
                    required
                    value={eventForm.slug}
                    onChange={(e) => setEventForm({ ...eventForm, slug: e.target.value })}
                    placeholder="budi-ani"
                    className="w-full px-3 py-2 text-sm font-mono border border-zinc-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">Mempelai 1</label>
                  <input
                    type="text"
                    required
                    value={eventForm.mempelai1}
                    onChange={(e) => setEventForm({ ...eventForm, mempelai1: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">Mempelai 2</label>
                  <input
                    type="text"
                    required
                    value={eventForm.mempelai2}
                    onChange={(e) => setEventForm({ ...eventForm, mempelai2: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">Tanggal</label>
                  <input
                    type="date"
                    required
                    value={eventForm.tanggal}
                    onChange={(e) => setEventForm({ ...eventForm, tanggal: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">Waktu</label>
                  <input
                    type="text"
                    required
                    value={eventForm.waktu}
                    onChange={(e) => setEventForm({ ...eventForm, waktu: e.target.value })}
                    placeholder="10:00 - 14:00 WIB"
                    className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">Nama Lokasi</label>
                  <input
                    type="text"
                    required
                    value={eventForm.namaLokasi}
                    onChange={(e) => setEventForm({ ...eventForm, namaLokasi: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Link Google Maps
                  </label>
                  <input
                    type="url"
                    value={eventForm.linkMaps}
                    onChange={(e) => setEventForm({ ...eventForm, linkMaps: e.target.value })}
                    placeholder="https://maps.google.com/..."
                    className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Alamat Lengkap
                </label>
                <input
                  type="text"
                  value={eventForm.alamatLengkap}
                  onChange={(e) => setEventForm({ ...eventForm, alamatLengkap: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    URL Foto Sampul
                  </label>
                  <input
                    type="text"
                    value={eventForm.fotoSampulUrl}
                    onChange={(e) => setEventForm({ ...eventForm, fotoSampulUrl: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">Warna Tema</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={eventForm.warnaTema}
                      onChange={(e) => setEventForm({ ...eventForm, warnaTema: e.target.value })}
                      className="h-9 w-12 rounded border border-zinc-300 cursor-pointer"
                    />
                    <span className="text-xs font-mono text-zinc-600">{eventForm.warnaTema}</span>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  URL Musik Latar MP3 (Opsional)
                </label>
                <input
                  type="url"
                  value={eventForm.musikLatarUrl}
                  onChange={(e) => setEventForm({ ...eventForm, musikLatarUrl: e.target.value })}
                  placeholder="Kosongkan untuk menggunakan musik instrumen bawaan"
                  className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Template Pesan WhatsApp (gunakan {'{nama_tamu}'} &amp; {'{link_undangan}'})
                </label>
                <textarea
                  rows={4}
                  value={eventForm.templateTeksWa}
                  onChange={(e) => setEventForm({ ...eventForm, templateTeksWa: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg"
                />
              </div>

              <div className="pt-3 flex justify-end gap-3 border-t border-zinc-100">
                <button
                  type="button"
                  onClick={() => setEventModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-zinc-700 bg-zinc-100 rounded-lg"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingEvent}
                  className="px-5 py-2 text-sm font-semibold text-white bg-zinc-900 rounded-lg hover:bg-zinc-800 inline-flex items-center gap-2"
                >
                  {savingEvent ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  <span>Simpan Acara</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Preview Tiket QR Tamu */}
      {previewQrGuest && selectedEvent && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-zinc-200 rounded-2xl max-w-sm w-full p-6 text-center shadow-xl">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-mono text-zinc-500">
                {selectedEvent.eventId} · {previewQrGuest.guest.guestId}
              </span>
              <button
                type="button"
                onClick={() => setPreviewQrGuest(null)}
                className="p-1 text-zinc-400 hover:text-zinc-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <h3 className="font-serif text-2xl font-semibold text-zinc-900">
              {previewQrGuest.guest.namaTamu}
            </h3>
            <p className="text-xs text-zinc-500 mt-1">
              {previewQrGuest.guest.kategori} · {selectedEvent.judulAcara}
            </p>
            <div className="mt-4 p-3 rounded-xl border border-zinc-200 inline-block bg-white">
              <img
                src={previewQrGuest.qrUrl}
                alt={`QR ${previewQrGuest.guest.namaTamu}`}
                className="w-48 h-48"
              />
            </div>
            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={() =>
                  onNavigateQuery(
                    `?event=${encodeURIComponent(selectedEvent.slug)}&guest=${encodeURIComponent(
                      previewQrGuest.guest.guestId
                    )}`
                  )
                }
                className="flex-1 py-2.5 text-xs font-semibold text-white bg-zinc-900 rounded-lg hover:bg-zinc-800"
              >
                Buka Undangan Tamu
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Modal Kirim WhatsApp Otomatis ke Semua */}
      {selectedEvent && (
        <BulkWhatsAppModal
          isOpen={bulkWaModalOpen}
          event={selectedEvent}
          allEventGuests={selectedEventGuests}
          filteredGuests={filteredGuests}
          buildWhatsAppUrl={buildGuestWhatsAppUrl}
          onClose={() => setBulkWaModalOpen(false)}
          onNotify={onNotify}
        />
      )}
    </div>
  );
}
