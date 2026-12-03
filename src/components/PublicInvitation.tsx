import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Crown,
  Download,
  Loader2,
  MailOpen,
  MapPin,
  MessageSquareHeart,
  Music,
  Pause,
  Play,
  Send,
  UserCheck,
} from 'lucide-react';
import { submitRsvpWish } from '../config/api';
import { BrandConfig, EventItem, GuestItem, RsvpStatus, WishItem } from '../types';
import { AmbientMusicPlayer } from '../utils/audio';
import { downloadTicketPng, generateQrDataUrl } from '../utils/qrTicket';

interface PublicInvitationProps {
  brand: BrandConfig;
  event?: EventItem;
  guest?: GuestItem;
  wishes: WishItem[];
  onWishSubmitted: (wish: WishItem, updatedGuest?: GuestItem) => void;
  onNotify: (type: 'success' | 'error' | 'warning' | 'info', title: string, description?: string) => void;
  onBackHome: () => void;
}

export function PublicInvitation({
  brand,
  event,
  guest,
  wishes,
  onWishSubmitted,
  onNotify,
  onBackHome,
}: PublicInvitationProps) {
  const [coverOpen, setCoverOpen] = useState(true);
  const [isPlayingMusic, setIsPlayingMusic] = useState(false);
  const [qrUrl, setQrUrl] = useState<string>('');
  const [downloadingTicket, setDownloadingTicket] = useState(false);

  // RSVP form state
  const [namaInput, setNamaInput] = useState(guest?.namaTamu || '');
  const [rsvpStatus, setRsvpStatus] = useState<RsvpStatus>(
    guest?.statusRsvp === 'Tidak Hadir' ? 'Tidak Hadir' : 'Hadir'
  );
  const [jumlahOrang, setJumlahOrang] = useState<number>(guest?.jumlahOrang || 1);
  const [ucapanInput, setUcapanInput] = useState('');
  const [submittingRsvp, setSubmittingRsvp] = useState(false);

  // Countdown state
  const [countdown, setCountdown] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0, passed: false });

  const audioElemRef = useRef<HTMLAudioElement | null>(null);
  const ambientPlayerRef = useRef<AmbientMusicPlayer | null>(null);

  useEffect(() => {
    setNamaInput(guest?.namaTamu || '');
    if (guest?.jumlahOrang) setJumlahOrang(guest.jumlahOrang);
    if (guest?.statusRsvp === 'Hadir' || guest?.statusRsvp === 'Tidak Hadir') {
      setRsvpStatus(guest.statusRsvp);
    }
  }, [guest]);

  // Generate QR code for guest
  useEffect(() => {
    if (!event) return;
    const targetGuestId = guest?.guestId || 'GUEST-PUBLIC';
    generateQrDataUrl(event.eventId, targetGuestId, '#18181B')
      .then((url) => setQrUrl(url))
      .catch(() => {});
  }, [event, guest]);

  // Countdown timer
  useEffect(() => {
    if (!event?.tanggal) return;
    const targetDate = new Date(`${event.tanggal}T09:00:00`).getTime();
    const update = () => {
      const now = Date.now();
      const diff = targetDate - now;
      if (Number.isNaN(targetDate) || diff <= 0) {
        setCountdown({ days: 0, hours: 0, minutes: 0, seconds: 0, passed: true });
        return;
      }
      setCountdown({
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((diff / (1000 * 60)) % 60),
        seconds: Math.floor((diff / 1000) % 60),
        passed: false,
      });
    };
    update();
    const timer = window.setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [event?.tanggal]);

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      if (audioElemRef.current) {
        audioElemRef.current.pause();
      }
      if (ambientPlayerRef.current) {
        ambientPlayerRef.current.stop();
      }
    };
  }, []);

  const eventWishes = useMemo(() => {
    if (!event) return [];
    return wishes.filter((w) => w.eventId === event.eventId);
  }, [wishes, event]);

  if (!event) {
    return (
      <div className="min-h-screen bg-[#F9F8F6] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-zinc-200 rounded-2xl p-8 text-center">
          <h1 className="font-serif text-3xl font-semibold text-zinc-900">Acara Tidak Ditemukan</h1>
          <p className="mt-2 text-sm text-zinc-600">
            Tautan undangan tidak valid atau acara telah dihapus oleh penyelenggara.
          </p>
          <button
            type="button"
            onClick={onBackHome}
            className="mt-6 px-5 py-2.5 text-sm font-semibold text-white bg-zinc-900 rounded-lg hover:bg-zinc-800 transition-colors inline-flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Beranda</span>
          </button>
        </div>
      </div>
    );
  }

  const themeColor = event.warnaTema || '#8C6D46';
  const displayGuestName = guest?.namaTamu || 'Bapak/Ibu/Saudara/i';
  const isVip = guest?.kategori === 'VIP';

  const startMusic = () => {
    if (event.musikLatarUrl && event.musikLatarUrl.trim().length > 0) {
      if (!audioElemRef.current) {
        audioElemRef.current = new Audio(event.musikLatarUrl);
        audioElemRef.current.loop = true;
      }
      audioElemRef.current
        .play()
        .then(() => setIsPlayingMusic(true))
        .catch(() => {
          // Fallback to ambient chime if external audio fails
          if (!ambientPlayerRef.current) ambientPlayerRef.current = new AmbientMusicPlayer();
          ambientPlayerRef.current.start();
          setIsPlayingMusic(true);
        });
    } else {
      if (!ambientPlayerRef.current) ambientPlayerRef.current = new AmbientMusicPlayer();
      ambientPlayerRef.current.start();
      setIsPlayingMusic(true);
    }
  };

  const toggleMusic = () => {
    if (isPlayingMusic) {
      if (audioElemRef.current) audioElemRef.current.pause();
      if (ambientPlayerRef.current) ambientPlayerRef.current.stop();
      setIsPlayingMusic(false);
    } else {
      startMusic();
    }
  };

  const handleOpenInvitation = () => {
    setCoverOpen(false);
    startMusic();
  };

  const handleDownloadTicket = async () => {
    setDownloadingTicket(true);
    try {
      const ticketGuest: GuestItem = guest || {
        guestId: 'GUEST-PUBLIC',
        eventId: event.eventId,
        namaTamu: namaInput.trim() || 'Tamu Undangan',
        kategori: 'Reguler',
        nomorWa: '',
        statusRsvp: rsvpStatus,
        jumlahOrang,
        statusCheckIn: false,
        waktuCheckIn: '',
      };
      await downloadTicketPng(event, ticketGuest, brand.brandName);
      onNotify('success', 'E-Ticket QR berhasil disimpan', 'Tunjukkan gambar tiket saat tiba di lokasi.');
    } catch {
      onNotify('error', 'Gagal mengunduh tiket QR', 'Silakan coba beberapa saat lagi.');
    } finally {
      setDownloadingTicket(false);
    }
  };

  const handleSubmitRsvp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaInput.trim() || !ucapanInput.trim()) {
      onNotify('warning', 'Lengkapi formulir', 'Nama dan ucapan doa wajib diisi.');
      return;
    }
    setSubmittingRsvp(true);
    try {
      const res = await submitRsvpWish({
        eventId: event.eventId,
        guestId: guest?.guestId || 'GUEST-PUBLIC',
        namaTamu: namaInput.trim(),
        statusRsvp: rsvpStatus,
        jumlahOrang: rsvpStatus === 'Hadir' ? jumlahOrang : 0,
        ucapan: ucapanInput.trim(),
      });
      onWishSubmitted(res.wish, res.guest);
      setUcapanInput('');
      onNotify('success', 'Konfirmasi RSVP & ucapan terkirim', 'Terima kasih atas doa restu Anda.');
    } catch (err) {
      onNotify(
        'error',
        'Gagal mengirim RSVP',
        err instanceof Error ? err.message : 'Periksa koneksi API Anda.'
      );
    } finally {
      setSubmittingRsvp(false);
    }
  };

  const buildGoogleCalendarUrl = () => {
    const cleanDate = String(event.tanggal ?? '').replace(/-/g, '') || '20261220';
    const start = `${cleanDate}T090000Z`;
    const end = `${cleanDate}T130000Z`;
    const params = new URLSearchParams({
      action: 'TEMPLATE',
      text: event.judulAcara || 'Acara Undangan',
      dates: `${start}/${end}`,
      details: `Undangan ${event.judulAcara} (${event.mempelai1} & ${event.mempelai2}). Waktu: ${event.waktu}`,
      location: `${event.namaLokasi}, ${event.alamatLengkap}`,
    });
    return `https://calendar.google.com/calendar/render?${params.toString()}`;
  };

  const formattedDate = (() => {
    if (!event.tanggal) return '-';
    try {
      return new Intl.DateTimeFormat('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(new Date(`${event.tanggal}T00:00:00`));
    } catch {
      return event.tanggal;
    }
  })();

  const safeCoverUrl =
    event.fotoSampulUrl && !event.fotoSampulUrl.startsWith('/src/assets/images/')
      ? event.fotoSampulUrl
      : '';

  return (
    <div className="min-h-screen bg-[#F9F8F6] text-zinc-900">
      {/* Cover Overlay (Amplop Sampul) */}
      {coverOpen && (
        <div className="fixed inset-0 z-50 flex flex-col justify-between bg-zinc-950 text-white overflow-y-auto">
          {safeCoverUrl ? (
            <img
              src={safeCoverUrl}
              alt={event.judulAcara}
              referrerPolicy="no-referrer"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
              className="absolute inset-0 w-full h-full object-cover opacity-55"
            />
          ) : null}
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/50 to-black/60" />

          <div className="relative z-10 max-w-5xl w-full mx-auto px-6 pt-8 flex items-center justify-between">
            <button
              type="button"
              onClick={onBackHome}
              className="text-xs font-medium text-white/80 hover:text-white inline-flex items-center gap-1.5 min-h-[40px]"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Beranda</span>
            </button>
            <span className="text-xs font-medium tracking-wider uppercase text-white/75">
              Undangan Digital
            </span>
          </div>

          <div className="relative z-10 max-w-2xl w-full mx-auto px-6 py-12 text-center my-auto">
            <p className="text-xs uppercase tracking-[0.22em] text-amber-200/90 font-medium">
              {event.judulAcara}
            </p>
            <h1 className="mt-4 font-serif text-5xl sm:text-6xl font-semibold tracking-tight text-white">
              {event.mempelai1} &amp; {event.mempelai2}
            </h1>
            <p className="mt-3 text-sm text-zinc-200">
              {formattedDate} · {event.namaLokasi}
            </p>

            {/* Kotak Khusus Tamu */}
            <div className="mt-10 mx-auto max-w-md rounded-2xl bg-white/10 backdrop-blur-md border border-white/25 p-6">
              <p className="text-xs text-zinc-200">Kepada Yth. Bapak/Ibu/Saudara/i:</p>
              <p className="mt-2 font-serif text-2xl sm:text-3xl font-semibold text-white">
                {displayGuestName}
              </p>
              {isVip && (
                <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-amber-400/20 border border-amber-300/50 text-amber-200 text-xs font-semibold">
                  <Crown className="w-3.5 h-3.5" />
                  <span>Tamu Kehormatan VIP</span>
                </div>
              )}
              <p className="mt-3 text-[11px] text-zinc-300">
                Mohon maaf apabila ada kesalahan penulisan nama dan gelar.
              </p>
            </div>

            <button
              type="button"
              onClick={handleOpenInvitation}
              style={{ backgroundColor: themeColor }}
              className="mt-8 px-7 py-3.5 rounded-xl text-sm font-semibold text-white shadow-xl hover:opacity-95 active:scale-[0.98] transition-all inline-flex items-center gap-2.5 min-h-[48px]"
            >
              <MailOpen className="w-4 h-4" />
              <span>Buka Undangan</span>
            </button>
          </div>

          <div className="relative z-10 text-center pb-6 text-xs text-white/60">
            Powered by {brand.brandName}
          </div>
        </div>
      )}

      {/* Floating Play/Pause Music Button */}
      {!coverOpen && (
        <button
          type="button"
          onClick={toggleMusic}
          aria-label={isPlayingMusic ? 'Jeda musik latar' : 'Putar musik latar'}
          className="fixed bottom-5 right-5 z-40 h-12 px-4 rounded-full bg-zinc-900 text-white shadow-lg border border-white/15 flex items-center gap-2 text-xs font-medium hover:bg-zinc-800 transition-colors"
        >
          {isPlayingMusic ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          <Music className="w-3.5 h-3.5 text-amber-300" />
          <span>{isPlayingMusic ? 'Musik Aktif' : 'Putar Musik'}</span>
        </button>
      )}

      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-[#F9F8F6]/90 backdrop-blur-md border-b border-zinc-200">
        <div className="max-w-5xl mx-auto px-6 h-14 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBackHome}
            className="text-xs font-medium text-zinc-600 hover:text-zinc-900 inline-flex items-center gap-1.5 min-h-[40px]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Beranda</span>
          </button>
          <span className="font-serif text-lg font-semibold text-zinc-900 truncate">
            {event.mempelai1} &amp; {event.mempelai2}
          </span>
          <a
            href="#eticket-qr"
            className="text-xs font-semibold px-3 py-1.5 rounded-lg text-white whitespace-nowrap"
            style={{ backgroundColor: themeColor }}
          >
            Tiket QR
          </a>
        </div>
      </header>

      {/* Main Invitation Body */}
      <main className="max-w-5xl mx-auto px-6 py-10 space-y-12">
        {/* Hero Invitation Banner */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-5">
            <div className="relative h-80 lg:h-full min-h-[340px] rounded-2xl overflow-hidden border border-zinc-200 bg-zinc-200">
              {event.fotoSampulUrl ? (
                <img
                  src={event.fotoSampulUrl}
                  alt={event.judulAcara}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-zinc-100 text-zinc-400 font-serif text-xl">
                  {event.mempelai1} &amp; {event.mempelai2}
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-7 bg-white border border-zinc-200 rounded-2xl p-8 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
                {event.judulAcara}
              </p>
              <h2 className="mt-2 font-serif text-4xl sm:text-5xl font-semibold text-zinc-900 tracking-tight">
                {event.mempelai1} &amp; {event.mempelai2}
              </h2>
              <p className="mt-4 text-sm text-zinc-600 leading-relaxed">
                Dengan memohon rahmat dan ridho Tuhan Yang Maha Esa, kami mengundang{' '}
                <span className="font-semibold text-zinc-900">{displayGuestName}</span> untuk hadir
                dan memberikan doa restu pada hari bahagia kami.
              </p>

              {/* Countdown Timer */}
              <div className="mt-7 grid grid-cols-4 gap-3">
                {[
                  { label: 'Hari', value: countdown.days },
                  { label: 'Jam', value: countdown.hours },
                  { label: 'Menit', value: countdown.minutes },
                  { label: 'Detik', value: countdown.seconds },
                ].map((unit) => (
                  <div
                    key={unit.label}
                    className="rounded-xl border border-zinc-200 bg-[#F9F8F6] py-3 px-2 text-center"
                  >
                    <p className="font-mono text-2xl font-semibold text-zinc-900 tabular-nums">
                      {String(unit.value).padStart(2, '0')}
                    </p>
                    <p className="text-[11px] text-zinc-500 mt-0.5">{unit.label}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-zinc-100 space-y-3">
              <div className="flex items-start gap-3 text-sm">
                <Clock className="w-4 h-4 text-zinc-500 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-zinc-900">{formattedDate}</p>
                  <p className="text-zinc-600">{event.waktu}</p>
                </div>
              </div>
              <div className="flex items-start gap-3 text-sm">
                <MapPin className="w-4 h-4 text-zinc-500 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-zinc-900">{event.namaLokasi}</p>
                  <p className="text-zinc-600">{event.alamatLengkap}</p>
                </div>
              </div>

              <div className="pt-3 flex flex-wrap gap-3">
                <a
                  href={buildGoogleCalendarUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2.5 text-sm font-medium text-white rounded-lg inline-flex items-center gap-2 min-h-[44px] transition-opacity hover:opacity-90"
                  style={{ backgroundColor: themeColor }}
                >
                  <CalendarPlus className="w-4 h-4" />
                  <span>Simpan ke Google Calendar</span>
                </a>
                {event.linkMaps ? (
                  <a
                    href={event.linkMaps}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2.5 text-sm font-medium text-zinc-800 bg-white border border-zinc-300 rounded-lg hover:border-zinc-900 transition-colors inline-flex items-center gap-2 min-h-[44px]"
                  >
                    <MapPin className="w-4 h-4" />
                    <span>Buka Google Maps</span>
                  </a>
                ) : null}
              </div>
            </div>
          </div>
        </section>

        {/* E-Ticket QR & RSVP Split */}
        <section id="eticket-qr" className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* E-Ticket QR Card */}
          <div className="lg:col-span-5 bg-white border border-zinc-200 rounded-2xl p-7 text-center">
            <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
              Kartu Akses Buku Tamu
            </p>
            <h3 className="mt-1 font-serif text-2xl font-semibold text-zinc-900">
              E-Ticket QR Code
            </h3>

            <div className="mt-4 py-4 px-5 rounded-xl bg-[#F9F8F6] border border-zinc-200">
              <p className="text-xs text-zinc-500">Nama Tamu</p>
              <p className="mt-0.5 text-lg font-semibold text-zinc-900">{displayGuestName}</p>
              <div className="mt-2 flex items-center justify-center gap-2 text-xs">
                {isVip ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-amber-800 bg-amber-100 border border-amber-300 px-2.5 py-0.5 rounded-md">
                    <Crown className="w-3.5 h-3.5" />
                    <span>VIP</span>
                  </span>
                ) : (
                  <span className="font-medium text-zinc-700 bg-zinc-200/70 px-2.5 py-0.5 rounded-md">
                    Reguler
                  </span>
                )}
                <span aria-hidden="true">·</span>
                <span className="font-mono text-zinc-600">
                  {guest?.guestId || 'GUEST-PUBLIC'}
                </span>
              </div>
            </div>

            <div className="mt-6 flex justify-center">
              <div className="p-3 rounded-2xl border border-zinc-200 bg-white inline-block">
                {qrUrl ? (
                  <img
                    src={qrUrl}
                    alt={`QR Code Tiket ${displayGuestName}`}
                    className="w-52 h-52 object-contain"
                  />
                ) : (
                  <div className="w-52 h-52 flex items-center justify-center text-zinc-400 text-xs">
                    Membuat QR...
                  </div>
                )}
              </div>
            </div>

            {guest?.statusCheckIn && (
              <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                <UserCheck className="w-4 h-4" />
                <span>Sudah Check-In pukul {guest.waktuCheckIn}</span>
              </div>
            )}

            <button
              type="button"
              onClick={handleDownloadTicket}
              disabled={downloadingTicket}
              className="mt-6 w-full px-4 py-3 text-sm font-semibold text-white bg-zinc-900 rounded-lg hover:bg-zinc-800 transition-colors inline-flex items-center justify-center gap-2 min-h-[44px] disabled:opacity-60"
            >
              {downloadingTicket ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              <span>Download / Simpan Tiket QR</span>
            </button>
            <p className="mt-2.5 text-xs text-zinc-500">
              Simpan tiket ini ke galeri HP untuk pemindaian cepat saat sinyal lemah.
            </p>
          </div>

          {/* Form RSVP & Buku Ucapan */}
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white border border-zinc-200 rounded-2xl p-7">
              <div className="flex items-center gap-2 text-xs text-zinc-500 mb-1">
                <MessageSquareHeart className="w-4 h-4" />
                <span>Konfirmasi Kehadiran &amp; Doa Restu</span>
              </div>
              <h3 className="font-serif text-2xl font-semibold text-zinc-900">
                RSVP &amp; Buku Ucapan Digital
              </h3>

              <form onSubmit={handleSubmitRsvp} className="mt-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                      Nama Lengkap
                    </label>
                    <input
                      type="text"
                      value={namaInput}
                      onChange={(e) => setNamaInput(e.target.value)}
                      placeholder="Nama Anda"
                      className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-zinc-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                      Konfirmasi Kehadiran
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {(['Hadir', 'Tidak Hadir'] as const).map((status) => (
                        <button
                          key={status}
                          type="button"
                          onClick={() => setRsvpStatus(status)}
                          className={`py-2.5 px-3 text-xs font-semibold rounded-lg border transition-colors min-h-[42px] ${
                            rsvpStatus === status
                              ? 'bg-zinc-900 text-white border-zinc-900'
                              : 'bg-white text-zinc-700 border-zinc-300 hover:border-zinc-500'
                          }`}
                        >
                          {status}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {rsvpStatus === 'Hadir' && (
                  <div>
                    <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                      Jumlah Tamu Hadir
                    </label>
                    <select
                      value={jumlahOrang}
                      onChange={(e) => setJumlahOrang(Number(e.target.value))}
                      className="w-full sm:w-48 px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-zinc-900"
                    >
                      {[1, 2, 3, 4, 5].map((n) => (
                        <option key={n} value={n}>
                          {n} Orang
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                    Ucapan &amp; Doa untuk Mempelai
                  </label>
                  <textarea
                    rows={3}
                    value={ucapanInput}
                    onChange={(e) => setUcapanInput(e.target.value)}
                    placeholder="Tuliskan doa dan harapan terbaik Anda..."
                    className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-zinc-900"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submittingRsvp}
                  style={{ backgroundColor: themeColor }}
                  className="px-5 py-2.5 text-sm font-semibold text-white rounded-lg hover:opacity-95 transition-opacity inline-flex items-center gap-2 min-h-[44px] disabled:opacity-60"
                >
                  {submittingRsvp ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  <span>Kirim Konfirmasi &amp; Ucapan</span>
                </button>
              </form>
            </div>

            {/* Daftar Ucapan */}
            <div className="bg-white border border-zinc-200 rounded-2xl p-7">
              <div className="flex items-center justify-between mb-5">
                <h4 className="font-serif text-xl font-semibold text-zinc-900">
                  Doa &amp; Ucapan Tamu ({eventWishes.length})
                </h4>
              </div>

              {eventWishes.length === 0 ? (
                <p className="text-sm text-zinc-500 py-4">
                  Belum ada ucapan tertulis. Jadilah tamu pertama yang mengirimkan doa restu.
                </p>
              ) : (
                <div className="divide-y divide-zinc-100">
                  {eventWishes.map((w) => {
                    const initials = w.namaTamu
                      .split(' ')
                      .slice(0, 2)
                      .map((part) => part[0]?.toUpperCase() || '')
                      .join('');
                    return (
                      <div key={w.wishId} className="py-4 first:pt-0 last:pb-0 flex gap-3.5">
                        <div className="w-10 h-10 rounded-full bg-zinc-100 border border-zinc-200 text-zinc-800 font-semibold text-xs flex items-center justify-center shrink-0">
                          {initials || 'TM'}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-semibold text-zinc-900">{w.namaTamu}</p>
                            <span aria-hidden="true" className="text-zinc-300">·</span>
                            <span
                              className={`text-xs font-medium inline-flex items-center gap-1 ${
                                w.statusRsvp === 'Hadir' ? 'text-emerald-700' : 'text-zinc-500'
                              }`}
                            >
                              {w.statusRsvp === 'Hadir' ? (
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              ) : null}
                              <span>
                                {w.statusRsvp}
                                {w.statusRsvp === 'Hadir' ? ` (${w.jumlahOrang} org)` : ''}
                              </span>
                            </span>
                          </div>
                          <p className="mt-1.5 text-sm text-zinc-600 leading-relaxed">{w.ucapan}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* White-Label Organic Promotion Footer */}
      <footer className="border-t border-zinc-200 bg-white mt-12">
        <div className="max-w-5xl mx-auto px-6 py-7 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-500">
          <p>
            Powered by <span className="font-semibold text-zinc-900">{brand.brandName}</span>
          </p>
          {brand.whatsappAdmin ? (
            <a
              href={`https://wa.me/${brand.whatsappAdmin.replace(/\D/g, '')}?text=${encodeURIComponent(
                `Halo ${brand.brandName}, saya tertarik membuat undangan digital seperti milik ${event.mempelai1} & ${event.mempelai2}.`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-zinc-700 hover:text-zinc-900 hover:underline underline-offset-4"
            >
              Ingin buat undangan seperti ini? Hubungi {brand.brandName}
            </a>
          ) : null}
        </div>
      </footer>
    </div>
  );
}
