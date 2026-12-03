import React, { useState } from 'react';
import { ArrowRight, KeyRound, Lock, QrCode, Smartphone, X } from 'lucide-react';
import { DEFAULT_HERO_IMAGE_URL } from '../config/api';
import { BrandConfig, EventItem, GuestItem } from '../types';

interface LandingPageProps {
  brand: BrandConfig;
  events: EventItem[];
  guests: GuestItem[];
  isLiveApi: boolean;
  onLoginSuccess: () => void;
  onNavigateQuery: (search: string) => void;
}

export function LandingPage({
  brand,
  events,
  guests,
  isLiveApi,
  onLoginSuccess,
  onNavigateQuery,
}: LandingPageProps) {
  const [loginOpen, setLoginOpen] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const primaryEvent = events.find((ev) => ev.statusAktif !== false) || events[0];
  const sampleGuest =
    guests.find((g) => g.eventId === primaryEvent?.eventId) || guests[0];

  const heroImageSrc =
    primaryEvent?.fotoSampulUrl && !primaryEvent.fotoSampulUrl.startsWith('/src/assets/images/')
      ? primaryEvent.fotoSampulUrl
      : DEFAULT_HERO_IMAGE_URL;

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const expectedPin = String(brand?.pinAdmin ?? '123456').trim();
    if (pinInput.trim() === expectedPin) {
      setPinError('');
      setLoginOpen(false);
      setPinInput('');
      onLoginSuccess();
    } else {
      setPinError('PIN Admin tidak sesuai. Periksa kembali PIN pada pengaturan brand.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F9F8F6] text-zinc-900">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 bg-[#F9F8F6]/90 backdrop-blur-md border-b border-zinc-200/80">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Title */}
          <a
            href="?"
            onClick={(e) => {
              e.preventDefault();
              onNavigateQuery('');
            }}
            className="font-serif text-2xl font-semibold tracking-tight text-zinc-900 whitespace-nowrap shrink-0 flex items-center gap-2.5"
          >
            {brand.logoUrl ? (
              <img
                src={brand.logoUrl}
                alt={brand.brandName}
                referrerPolicy="no-referrer"
                className="h-7 w-7 rounded object-cover"
              />
            ) : null}
            <span>{brand.brandName}</span>
          </a>

          {/* Zone 2: 4 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-600">
            <a
              href="#fitur"
              className="hover:text-zinc-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Fitur SaaS
            </a>
            <a
              href="#demo-langsung"
              className="hover:text-zinc-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Demo Langsung
            </a>
            <a
              href="#arsitektur"
              className="hover:text-zinc-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Arsitektur
            </a>
            <a
              href="#kontak"
              className="hover:text-zinc-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Hubungi Admin
            </a>
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setLoginOpen(true)}
              className="px-4 py-2.5 text-sm font-medium text-white bg-zinc-900 rounded-lg hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-2 min-h-[40px]"
            >
              <Lock className="w-4 h-4" />
              <span>Masuk Admin</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section: 2-column balanced split */}
        <section className="max-w-7xl mx-auto px-6 pt-12 pb-10 lg:pt-16 lg:pb-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-medium tracking-wider uppercase text-amber-800 mb-4">
                White-Label SaaS &amp; Buku Tamu QR Code
              </p>
              <h1
                className="font-serif font-semibold text-zinc-900 tracking-tight leading-[1.08]"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.75rem)', textWrap: 'balance' }}
              >
                Kelola bisnis undangan digital dengan identitas brand Anda sendiri.
              </h1>
              <p className="mt-5 text-base text-zinc-600 leading-relaxed max-w-xl">
                {brand.tagline}. Dilengkapi generator link tamu massal WhatsApp, E-Ticket QR Code
                untuk tamu VIP &amp; Reguler, serta scanner meja resepsionis real-time berbasis
                Google Sheets.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => setLoginOpen(true)}
                  className="px-6 py-3 text-sm font-semibold text-white bg-zinc-900 rounded-lg hover:bg-zinc-800 transition-colors inline-flex items-center gap-2 min-h-[44px] whitespace-nowrap"
                >
                  <span>Buka Dashboard Reseller</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                {primaryEvent && sampleGuest && (
                  <button
                    type="button"
                    onClick={() =>
                      onNavigateQuery(
                        `?event=${encodeURIComponent(primaryEvent.slug)}&guest=${encodeURIComponent(
                          sampleGuest.guestId
                        )}`
                      )
                    }
                    className="px-5 py-3 text-sm font-medium text-zinc-800 bg-white border border-zinc-300 rounded-lg hover:border-zinc-900 transition-colors inline-flex items-center gap-2 min-h-[44px] whitespace-nowrap"
                  >
                    <span>Lihat Contoh Undangan</span>
                  </button>
                )}
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-3 text-xs text-zinc-500">
                <span>Tanpa Biaya Server Bulanan</span>
                <span aria-hidden="true">·</span>
                <span>Database Google Sheets</span>
                <span aria-hidden="true">·</span>
                <span>{isLiveApi ? 'Terhubung ke Apps Script' : 'Mode Sandbox Siap Uji'}</span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[300px] lg:min-h-[430px] rounded-2xl overflow-hidden border border-zinc-200 bg-gradient-to-br from-zinc-800 via-stone-700 to-amber-900/80">
                {!heroImgFailed && heroImageSrc ? (
                  <img
                    src={heroImageSrc}
                    alt={primaryEvent?.judulAcara || 'Resepsi pernikahan elegan'}
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : null}
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-6 text-white">
                  <p className="text-xs font-medium text-amber-200 mb-1">
                    Simulasi Acara Aktif
                  </p>
                  <p className="font-serif text-2xl font-semibold">
                    {primaryEvent ? primaryEvent.judulAcara : 'The Wedding of Andi & Siska'}
                  </p>
                  <p className="text-xs text-zinc-200 mt-1">
                    {primaryEvent
                      ? `${primaryEvent.namaLokasi} · ${primaryEvent.tanggal}`
                      : 'Pendopo Agung Taman Sari'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Full-width 4-column strip below hero */}
          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-zinc-200 rounded-2xl bg-white divide-y sm:divide-y-0 sm:divide-x divide-zinc-200">
            <div className="p-6">
              <p className="text-xs text-zinc-500 font-medium">Acara Dikelola</p>
              <p className="mt-1.5 text-2xl font-semibold text-zinc-900 tabular-nums">
                {events.length} Acara
              </p>
              <p className="mt-1 text-xs text-zinc-500">Multi-event dengan slug kustom</p>
            </div>
            <div className="p-6">
              <p className="text-xs text-zinc-500 font-medium">Total Tamu Terdaftar</p>
              <p className="mt-1.5 text-2xl font-semibold text-zinc-900 tabular-nums">
                {guests.length} Tamu
              </p>
              <p className="mt-1 text-xs text-zinc-500">Kategori VIP &amp; Reguler otomatis</p>
            </div>
            <div className="p-6">
              <p className="text-xs text-zinc-500 font-medium">Pengiriman Undangan</p>
              <p className="mt-1.5 text-2xl font-semibold text-zinc-900">1-Klik WhatsApp</p>
              <p className="mt-1 text-xs text-zinc-500">Template pesan personalisasi nama</p>
            </div>
            <div className="p-6">
              <p className="text-xs text-zinc-500 font-medium">Validasi Meja Resepsionis</p>
              <p className="mt-1.5 text-2xl font-semibold text-zinc-900">QR Camera + Audio</p>
              <p className="mt-1 text-xs text-zinc-500">Deteksi duplikat &amp; sorotan tamu VIP</p>
            </div>
          </div>
        </section>

        {/* Core Capabilities */}
        <section id="fitur" className="max-w-7xl mx-auto px-6 py-14 border-t border-zinc-200/80">
          <div className="max-w-2xl">
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-zinc-900 tracking-tight">
              Empat modul terpadu untuk agensi dan vendor acara
            </h2>
            <p className="mt-3 text-base text-zinc-600">
              Dirancang agar Anda dapat menjual kembali layanan undangan digital dengan nama brand,
              logo, dan database Google Sheets milik Anda sendiri.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white border border-zinc-200 rounded-2xl p-7">
              <p className="text-xs font-mono text-zinc-500 mb-2">01. White-Label Reseller</p>
              <h3 className="text-lg font-semibold text-zinc-900">
                Branding Kustom &amp; Promosi Organik
              </h3>
              <p className="mt-2 text-sm text-zinc-600 leading-relaxed">
                Ubah nama brand, tagline, URL logo, nomor WhatsApp admin, dan PIN keamanan dari
                panel pengaturan. Footer setiap undangan otomatis menampilkan teks{' '}
                <span className="font-medium text-zinc-900">Powered by {brand.brandName}</span>.
              </p>
            </div>

            <div className="bg-white border border-zinc-200 rounded-2xl p-7">
              <p className="text-xs font-mono text-zinc-500 mb-2">02. Bulk Paste &amp; WhatsApp</p>
              <h3 className="text-lg font-semibold text-zinc-900">
                Generator Tamu Massal &amp; Kirim 1-Klik
              </h3>
              <p className="mt-2 text-sm text-zinc-600 leading-relaxed">
                Unggah file CSV, XLSX, atau PDF maupun ketik manual dengan format{' '}
                <span className="font-mono text-xs bg-zinc-100 px-1.5 py-0.5 rounded">
                  Nama, VIP/Reguler, Nomor WA
                </span>{' '}
                untuk membuat ID tamu unik dan mengirim undangan WhatsApp otomatis ke semua tamu.
              </p>
            </div>

            <div className="bg-white border border-zinc-200 rounded-2xl p-7">
              <p className="text-xs font-mono text-zinc-500 mb-2">03. E-Ticket QR Digital</p>
              <h3 className="text-lg font-semibold text-zinc-900">
                Undangan Publik &amp; Simpan Tiket Offline
              </h3>
              <p className="mt-2 text-sm text-zinc-600 leading-relaxed">
                Tamu membuka amplop undangan personal, melihat hitung mundur acara, menyimpan jadwal ke
                Google Calendar, mengisi RSVP &amp; ucapan, serta mengunduh E-Ticket QR dalam format PNG.
              </p>
            </div>

            <div className="bg-white border border-zinc-200 rounded-2xl p-7">
              <p className="text-xs font-mono text-zinc-500 mb-2">04. Scanner Panitia</p>
              <h3 className="text-lg font-semibold text-zinc-900">
                Buku Tamu Kamera &amp; Layar Sambutan VIP
              </h3>
              <p className="mt-2 text-sm text-zinc-600 leading-relaxed">
                Bagikan tautan khusus petugas tanpa membuka akses dashboard admin. Pemindaian
                otomatis membunyikan efek audio, menandai tamu VIP dengan mahkota emas, dan mencegah
                check-in ganda.
              </p>
            </div>
          </div>
        </section>

        {/* Live Demo Launcher */}
        <section
          id="demo-langsung"
          className="max-w-7xl mx-auto px-6 py-14 border-t border-zinc-200/80"
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-zinc-900 tracking-tight">
                Simulasi alur tamu &amp; petugas resepsionis
              </h2>
              <p className="mt-2 text-sm text-zinc-600">
                Uji langsung tampilan halaman undangan publik maupun mode scanner panitia melalui
                parameter URL otomatis.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {primaryEvent && sampleGuest ? (
              <div className="bg-white border border-zinc-200 rounded-2xl p-7 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 text-xs text-zinc-500 mb-3">
                    <Smartphone className="w-4 h-4 text-zinc-700" />
                    <span>Parameter URL: ?event={primaryEvent.slug}&amp;guest={sampleGuest.guestId}</span>
                  </div>
                  <h3 className="font-serif text-2xl font-semibold text-zinc-900">
                    Halaman Undangan Tamu VIP ({sampleGuest.namaTamu})
                  </h3>
                  <p className="mt-2 text-sm text-zinc-600 leading-relaxed">
                    Menampilkan amplop pembuka elegan, pemutar musik latar, hitung mundur hari H,
                    tombol Google Maps &amp; Calendar, kartu E-Ticket QR siap unduh, serta form RSVP.
                  </p>
                </div>
                <div className="mt-6 pt-5 border-t border-zinc-100 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      onNavigateQuery(
                        `?event=${encodeURIComponent(primaryEvent.slug)}&guest=${encodeURIComponent(
                          sampleGuest.guestId
                        )}`
                      )
                    }
                    className="px-4 py-2.5 text-sm font-medium text-white bg-zinc-900 rounded-lg hover:bg-zinc-800 transition-colors inline-flex items-center gap-2 min-h-[44px]"
                  >
                    <span>Buka Halaman Undangan</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : null}

            {primaryEvent ? (
              <div className="bg-white border border-zinc-200 rounded-2xl p-7 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 text-xs text-zinc-500 mb-3">
                    <QrCode className="w-4 h-4 text-zinc-700" />
                    <span>Parameter URL: ?mode=scanner&amp;event={primaryEvent.eventId}</span>
                  </div>
                  <h3 className="font-serif text-2xl font-semibold text-zinc-900">
                    Mode Scanner Panitia ({primaryEvent.judulAcara})
                  </h3>
                  <p className="mt-2 text-sm text-zinc-600 leading-relaxed">
                    Tampilan resepsionis siap pakai dengan kamera scanner, switch kamera depan/belakang,
                    pencarian manual nama/ID tamu, serta statistik kehadiran real-time.
                  </p>
                </div>
                <div className="mt-6 pt-5 border-t border-zinc-100 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      onNavigateQuery(
                        `?mode=scanner&event=${encodeURIComponent(primaryEvent.eventId)}`
                      )
                    }
                    className="px-4 py-2.5 text-sm font-medium text-zinc-900 bg-amber-100 border border-amber-300 rounded-lg hover:bg-amber-200/80 transition-colors inline-flex items-center gap-2 min-h-[44px]"
                  >
                    <span>Buka Scanner Buku Tamu</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </section>

        {/* Architecture section */}
        <section id="arsitektur" className="max-w-7xl mx-auto px-6 py-14 border-t border-zinc-200/80">
          <div className="bg-white border border-zinc-200 rounded-2xl p-8 md:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8">
              <h2 className="font-serif text-3xl font-semibold text-zinc-900">
                Siap dihubungkan ke Google Sheets via Apps Script
              </h2>
              <p className="mt-3 text-sm text-zinc-600 leading-relaxed max-w-2xl">
                Pembeli lisensi white-label tidak perlu menyentuh kode sumber. Cukup masuk ke menu
                Admin, buka tab <span className="font-semibold text-zinc-900">Setup URL API</span>,
                salin kode <span className="font-mono text-xs bg-zinc-100 px-1.5 py-0.5 rounded">Code.gs</span> ke
                Google Apps Script, dan tempelkan URL Web App yang dihasilkan.
              </p>
            </div>
            <div className="lg:col-span-4 flex lg:justify-end">
              <button
                type="button"
                onClick={() => setLoginOpen(true)}
                className="px-5 py-3 text-sm font-semibold text-white bg-zinc-900 rounded-lg hover:bg-zinc-800 transition-colors inline-flex items-center gap-2 min-h-[44px] whitespace-nowrap"
              >
                <KeyRound className="w-4 h-4" />
                <span>Masuk &amp; Konfigurasi API</span>
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer id="kontak" className="border-t border-zinc-200 bg-white">
        <div className="max-w-7xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-zinc-500">
          <div className="flex items-center gap-3">
            <span className="font-serif text-lg font-semibold text-zinc-900">{brand.brandName}</span>
            <span aria-hidden="true">·</span>
            <span>Sistem Undangan Digital &amp; Buku Tamu QR</span>
          </div>
          <div className="flex items-center gap-6">
            {brand.whatsappAdmin ? (
              <a
                href={`https://wa.me/${brand.whatsappAdmin.replace(/\D/g, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-zinc-700 hover:text-zinc-900 hover:underline underline-offset-4"
              >
                WhatsApp Admin
              </a>
            ) : null}
            <button
              type="button"
              onClick={() => setLoginOpen(true)}
              className="text-zinc-700 hover:text-zinc-900 hover:underline underline-offset-4"
            >
              Login Admin
            </button>
          </div>
        </div>
      </footer>

      {/* PIN Login Modal */}
      {loginOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pin-modal-title"
        >
          <div className="bg-white border border-zinc-200 rounded-2xl max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 id="pin-modal-title" className="font-serif text-2xl font-semibold text-zinc-900">
                  Masuk Dashboard Admin
                </h2>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Masukkan PIN dari konfigurasi brand ({brand.brandName})
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setLoginOpen(false);
                  setPinError('');
                }}
                className="p-2 text-zinc-400 hover:text-zinc-700 rounded-lg"
                aria-label="Tutup modal login"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handlePinSubmit} className="space-y-4">
              <div>
                <label htmlFor="admin-pin-input" className="block text-sm font-medium text-zinc-700 mb-1.5">
                  PIN Admin
                </label>
                <input
                  id="admin-pin-input"
                  type="password"
                  inputMode="numeric"
                  autoFocus
                  value={pinInput}
                  onChange={(e) => {
                    setPinInput(e.target.value);
                    setPinError('');
                  }}
                  placeholder="Masukkan PIN (default demo: 123456)"
                  className="w-full px-4 py-2.5 text-sm font-mono tracking-widest border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-zinc-900"
                />
                {pinError && <p className="mt-1.5 text-xs text-red-600">{pinError}</p>}
                {!isLiveApi && (
                  <p className="mt-2 text-xs text-zinc-500">
                    PIN default mode demo: <span className="font-mono font-semibold text-zinc-800">{brand.pinAdmin}</span>
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setLoginOpen(false)}
                  className="px-4 py-2.5 text-sm font-medium text-zinc-700 bg-zinc-100 rounded-lg hover:bg-zinc-200 transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-zinc-900 rounded-lg hover:bg-zinc-800 transition-colors"
                >
                  Verifikasi PIN
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
