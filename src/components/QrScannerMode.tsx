import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import {
  AlertTriangle,
  ArrowLeft,
  Camera,
  CameraOff,
  CheckCircle2,
  Crown,
  Loader2,
  RefreshCw,
  Search,
  UserCheck,
  X,
  XCircle,
} from 'lucide-react';
import { checkInGuest } from '../config/api';
import { BrandConfig, CheckInResult, EventItem, GuestItem } from '../types';
import { playDuplicateWarningBeep, playErrorBeep, playSuccessBeep } from '../utils/audio';

interface QrScannerModeProps {
  brand: BrandConfig;
  event?: EventItem;
  guests: GuestItem[];
  onGuestCheckedIn: (updatedGuest: GuestItem) => void;
  onNotify: (type: 'success' | 'error' | 'warning' | 'info', title: string, description?: string) => void;
  onBackHome: () => void;
}

export function QrScannerMode({
  brand,
  event,
  guests,
  onGuestCheckedIn,
  onNotify,
  onBackHome,
}: QrScannerModeProps) {
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraStarting, setCameraStarting] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [cameras, setCameras] = useState<Array<{ id: string; label: string }>>([]);
  const [cameraIndex, setCameraIndex] = useState(0);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');

  const [manualQuery, setManualQuery] = useState('');
  const [checkingIn, setCheckingIn] = useState(false);
  const [scanResult, setScanResult] = useState<CheckInResult | null>(null);

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const scanLockedRef = useRef(false);
  const readerElementId = 'qr-reader-viewport';

  const eventGuests = useMemo(() => {
    if (!event) return [];
    return guests.filter((g) => g.eventId === event.eventId);
  }, [guests, event]);

  const stats = useMemo(() => {
    const total = eventGuests.length;
    const hadir = eventGuests.filter((g) => g.statusCheckIn).length;
    const belum = total - hadir;
    const pct = total > 0 ? Math.round((hadir / total) * 100) : 0;
    return { total, hadir, belum, pct };
  }, [eventGuests]);

  const recentCheckIns = useMemo(() => {
    return eventGuests.filter((g) => g.statusCheckIn);
  }, [eventGuests]);

  const matchingManualGuests = useMemo(() => {
    const q = (manualQuery || '').trim().toLowerCase();
    if (!q) return [];
    return eventGuests
      .filter(
        (g) =>
          String(g.namaTamu ?? '').toLowerCase().includes(q) ||
          String(g.guestId ?? '').toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [eventGuests, manualQuery]);

  const stopCamera = useCallback(async () => {
    if (scannerRef.current) {
      try {
        if (scannerRef.current.isScanning) {
          await scannerRef.current.stop();
        }
        scannerRef.current.clear();
      } catch {
        // Ignore cleanup errors
      }
      scannerRef.current = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  const handleDecodedValue = useCallback(
    async (rawText: string) => {
      if (!event || scanLockedRef.current) return;
      scanLockedRef.current = true;
      setCheckingIn(true);

      try {
        let targetGuestQuery = rawText.trim();
        try {
          const parsed = JSON.parse(rawText);
          if (parsed && typeof parsed === 'object') {
            if (parsed.event_id && parsed.event_id !== event.eventId) {
              playErrorBeep();
              setScanResult({
                status: 'wrong_event',
                message: `QR Code ini milik acara (${parsed.event_id}), bukan ${event.judulAcara} (${event.eventId}).`,
              });
              return;
            }
            if (parsed.guest_id) {
              targetGuestQuery = String(parsed.guest_id);
            }
          }
        } catch {
          // Raw string ID or name
        }

        const result = await checkInGuest(event.eventId, targetGuestQuery);
        setScanResult(result);

        if (result.status === 'success' && result.guest) {
          playSuccessBeep(result.guest.kategori === 'VIP');
          onGuestCheckedIn(result.guest);
        } else if (result.status === 'already_checked_in') {
          playDuplicateWarningBeep();
        } else {
          playErrorBeep();
        }
      } catch (err) {
        playErrorBeep();
        onNotify(
          'error',
          'Gagal memproses Check-In',
          err instanceof Error ? err.message : 'Coba pindai ulang.'
        );
      } finally {
        setCheckingIn(false);
      }
    },
    [event, onGuestCheckedIn, onNotify]
  );

  const startCamera = async (overrideIndex?: number, overrideFacing?: 'environment' | 'user') => {
    if (!event) return;
    setCameraStarting(true);
    setCameraError('');
    await stopCamera();

    try {
      const available = await Html5Qrcode.getCameras().catch(() => []);
      setCameras(available);

      const qr = new Html5Qrcode(readerElementId);
      scannerRef.current = qr;

      const idx = overrideIndex ?? cameraIndex;
      const facing = overrideFacing ?? facingMode;
      const cameraConfig: string | MediaTrackConstraints =
        available.length > 0 && available[idx]
          ? available[idx].id
          : { facingMode: facing };

      await qr.start(
        cameraConfig,
        {
          fps: 10,
          qrbox: { width: 240, height: 240 },
          aspectRatio: 1.0,
        },
        (decodedText) => {
          handleDecodedValue(decodedText);
        },
        () => {
          // Ignore per-frame decode misses
        }
      );

      setCameraActive(true);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Izin kamera ditolak atau perangkat tidak memiliki kamera.';
      setCameraError(
        `Tidak dapat membuka kamera (${msg}). Gunakan kolom Input Manual Nama/ID di bawah ini.`
      );
      setCameraActive(false);
    } finally {
      setCameraStarting(false);
    }
  };

  const handleSwitchCamera = async () => {
    if (cameras.length > 1) {
      const nextIdx = (cameraIndex + 1) % cameras.length;
      setCameraIndex(nextIdx);
      if (cameraActive) {
        await startCamera(nextIdx, facingMode);
      }
    } else {
      const nextFacing = facingMode === 'environment' ? 'user' : 'environment';
      setFacingMode(nextFacing);
      if (cameraActive) {
        await startCamera(cameraIndex, nextFacing);
      }
    }
  };

  const closeResultModal = () => {
    setScanResult(null);
    window.setTimeout(() => {
      scanLockedRef.current = false;
    }, 600);
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualQuery.trim()) return;
    scanLockedRef.current = false;
    handleDecodedValue(manualQuery.trim());
  };

  if (!event) {
    return (
      <div className="min-h-screen bg-[#F9F8F6] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-zinc-200 rounded-2xl p-8 text-center">
          <h1 className="font-serif text-3xl font-semibold text-zinc-900">
            Acara Scanner Tidak Ditemukan
          </h1>
          <p className="mt-2 text-sm text-zinc-600">
            Pastikan parameter <span className="font-mono text-xs">?mode=scanner&amp;event=...</span> benar.
          </p>
          <button
            type="button"
            onClick={onBackHome}
            className="mt-6 px-5 py-2.5 text-sm font-semibold text-white bg-zinc-900 rounded-lg hover:bg-zinc-800 inline-flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Beranda</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F9F8F6] text-zinc-900 flex flex-col">
      {/* Header Real-Time Stats */}
      <header className="bg-white border-b border-zinc-200 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBackHome}
              className="p-2 rounded-lg border border-zinc-200 text-zinc-600 hover:text-zinc-900 hover:bg-zinc-50 shrink-0 min-h-[40px] min-w-[40px] flex items-center justify-center"
              aria-label="Kembali ke beranda"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                Meja Resepsionis · {brand.brandName}
              </p>
              <h1 className="font-serif text-xl font-semibold text-zinc-900 truncate">
                {event.judulAcara}
              </h1>
            </div>
          </div>

          {/* Live Attendance Stats */}
          <div className="grid grid-cols-3 gap-2 sm:gap-4 shrink-0">
            <div className="px-3.5 py-2 rounded-xl bg-[#F9F8F6] border border-zinc-200">
              <p className="text-[11px] text-zinc-500">Diundang</p>
              <p className="text-lg font-semibold text-zinc-900 tabular-nums">{stats.total}</p>
            </div>
            <div className="px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200">
              <p className="text-[11px] text-emerald-700 font-medium">Sudah Hadir</p>
              <p className="text-lg font-semibold text-emerald-900 tabular-nums">{stats.hadir}</p>
            </div>
            <div className="px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200">
              <p className="text-[11px] text-amber-800 font-medium">Persentase</p>
              <p className="text-lg font-semibold text-amber-900 tabular-nums">{stats.pct}%</p>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1">
        {/* Left: Camera Scanner + Manual Input */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white border border-zinc-200 rounded-2xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="text-base font-semibold text-zinc-900">Pemindai QR Code Kamera</h2>
                <p className="text-xs text-zinc-500">
                  Arahkan kamera ke E-Ticket QR tamu untuk check-in otomatis
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSwitchCamera}
                  className="px-3 py-2 text-xs font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-lg transition-colors inline-flex items-center gap-1.5 min-h-[40px]"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Ganti Kamera</span>
                </button>
                {cameraActive ? (
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="px-3.5 py-2 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 hover:bg-red-100 rounded-lg transition-colors inline-flex items-center gap-1.5 min-h-[40px]"
                  >
                    <CameraOff className="w-3.5 h-3.5" />
                    <span>Matikan Kamera</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => startCamera()}
                    disabled={cameraStarting}
                    className="px-4 py-2 text-xs font-semibold text-white bg-zinc-900 hover:bg-zinc-800 rounded-lg transition-colors inline-flex items-center gap-1.5 min-h-[40px] disabled:opacity-60"
                  >
                    {cameraStarting ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Camera className="w-3.5 h-3.5" />
                    )}
                    <span>Aktifkan Kamera</span>
                  </button>
                )}
              </div>
            </div>

            {/* Viewport Kamera */}
            <div className="relative rounded-xl overflow-hidden bg-zinc-950 border border-zinc-800 min-h-[280px] flex items-center justify-center">
              <div id={readerElementId} className="w-full" />
              {!cameraActive && (
                <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center text-white">
                  <Camera className="w-10 h-10 text-zinc-400 mb-3" />
                  <p className="text-sm font-medium">Kamera Belum Aktif</p>
                  <p className="text-xs text-zinc-400 mt-1 max-w-xs">
                    Tekan tombol &ldquo;Aktifkan Kamera&rdquo; di atas atau gunakan input manual di
                    bawah jika kamera tidak tersedia.
                  </p>
                </div>
              )}
            </div>

            {cameraError && (
              <div className="mt-3 p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
                {cameraError}
              </div>
            )}
          </div>

          {/* Input Manual Nama / Guest ID */}
          <div className="bg-white border border-zinc-200 rounded-2xl p-6">
            <h2 className="text-base font-semibold text-zinc-900">
              Input Manual Nama atau ID Tamu
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              Cadangan jika HP tamu kehabisan baterai atau QR sulit terbaca
            </p>

            <form onSubmit={handleManualSubmit} className="mt-4 flex gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={manualQuery}
                  onChange={(e) => setManualQuery(e.target.value)}
                  placeholder="Ketik nama tamu atau GST-001..."
                  className="w-full pl-10 pr-4 py-2.5 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-zinc-900 min-h-[44px]"
                />
              </div>
              <button
                type="submit"
                disabled={checkingIn || !manualQuery.trim()}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-zinc-900 rounded-lg hover:bg-zinc-800 transition-colors disabled:opacity-50 min-h-[44px] whitespace-nowrap"
              >
                {checkingIn ? 'Memeriksa...' : 'Check-In'}
              </button>
            </form>

            {matchingManualGuests.length > 0 && (
              <div className="mt-3 border border-zinc-200 rounded-xl divide-y divide-zinc-100 overflow-hidden">
                {matchingManualGuests.map((g) => (
                  <button
                    key={g.guestId}
                    type="button"
                    onClick={() => {
                      scanLockedRef.current = false;
                      handleDecodedValue(g.guestId);
                    }}
                    className="w-full px-4 py-3 text-left hover:bg-zinc-50 flex items-center justify-between gap-3 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-zinc-900 truncate">{g.namaTamu}</p>
                      <p className="text-xs text-zinc-500 font-mono">
                        {g.guestId} · {g.kategori} · {g.jumlahOrang} org
                      </p>
                    </div>
                    <span
                      className={`text-xs font-semibold shrink-0 ${
                        g.statusCheckIn ? 'text-amber-700' : 'text-emerald-700'
                      }`}
                    >
                      {g.statusCheckIn ? `Sudah (${g.waktuCheckIn})` : 'Pilih & Check-In'}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Daftar Kehadiran Real-Time */}
        <div className="lg:col-span-5 bg-white border border-zinc-200 rounded-2xl p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-zinc-900">Riwayat Check-In</h2>
              <p className="text-xs text-zinc-500">
                {stats.hadir} dari {stats.total} tamu telah hadir
              </p>
            </div>
            <UserCheck className="w-5 h-5 text-emerald-700" />
          </div>

          {recentCheckIns.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-12 text-center text-zinc-500">
              <p className="text-sm font-medium text-zinc-700">Belum ada tamu yang Check-In</p>
              <p className="text-xs mt-1 max-w-xs">
                Pindai QR Code tamu atau lakukan Check-In manual untuk mencatat kehadiran.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-zinc-100 overflow-y-auto max-h-[460px]">
              {recentCheckIns.map((g) => (
                <div key={g.guestId} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-zinc-900 truncate">{g.namaTamu}</p>
                      {g.kategori === 'VIP' && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-800 bg-amber-100 border border-amber-300 px-1.5 py-0.5 rounded">
                          <Crown className="w-3 h-3" />
                          <span>VIP</span>
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-zinc-500 font-mono mt-0.5">
                      {g.guestId} · {g.jumlahOrang} Orang
                    </p>
                  </div>
                  <span className="text-xs font-mono font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-md shrink-0 tabular-nums">
                    {g.waktuCheckIn}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Validasi Cerdas Modal (Sukses / VIP / Duplikat / Error) */}
      {scanResult && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          role="alertdialog"
          aria-modal="true"
        >
          {scanResult.status === 'success' && scanResult.guest ? (
            <div className="max-w-lg w-full rounded-3xl bg-emerald-700 text-white p-8 text-center shadow-2xl border-2 border-emerald-400">
              {scanResult.guest.kategori === 'VIP' && (
                <div className="mb-5 py-3 px-4 rounded-2xl bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-300 text-amber-950 border-2 border-amber-100 shadow-lg flex items-center justify-center gap-2.5 animate-bounce">
                  <Crown className="w-7 h-7 fill-amber-700 text-amber-900" />
                  <span className="text-lg font-extrabold tracking-wider uppercase">
                    TAMU VIP
                  </span>
                  <Crown className="w-7 h-7 fill-amber-700 text-amber-900" />
                </div>
              )}

              <CheckCircle2 className="w-16 h-16 mx-auto text-emerald-200 mb-3" />
              <p className="text-xs font-semibold uppercase tracking-widest text-emerald-200">
                Check-In Berhasil
              </p>
              <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-bold leading-tight">
                SELAMAT DATANG, {scanResult.guest.namaTamu.toUpperCase()}
              </h2>
              <p className="mt-2 text-lg font-semibold text-emerald-100 tabular-nums">
                ({scanResult.guest.jumlahOrang} ORANG · {scanResult.guest.guestId})
              </p>

              {scanResult.guest.kategori === 'VIP' && (
                <p className="mt-3 text-sm text-amber-100 font-medium">
                  Mohon panitia mengarahkan ke meja/kursi khusus Tamu VIP.
                </p>
              )}

              <button
                type="button"
                onClick={closeResultModal}
                className="mt-7 w-full py-3.5 px-6 rounded-xl bg-white text-emerald-900 font-bold text-sm hover:bg-emerald-50 transition-colors min-h-[48px]"
              >
                Lanjut Pindai Tamu Berikutnya
              </button>
            </div>
          ) : scanResult.status === 'already_checked_in' ? (
            <div className="max-w-lg w-full rounded-3xl bg-amber-500 text-amber-950 p-8 text-center shadow-2xl border-2 border-amber-200">
              <AlertTriangle className="w-16 h-16 mx-auto text-amber-950 mb-3" />
              <p className="text-xs font-bold uppercase tracking-widest">Tiket Sudah Dipakai</p>
              <h2 className="mt-2 font-serif text-2xl sm:text-3xl font-bold leading-snug">
                {scanResult.message}
              </h2>
              {scanResult.guest && (
                <p className="mt-2 text-sm font-semibold">
                  {scanResult.guest.namaTamu} · {scanResult.guest.guestId}
                </p>
              )}
              <button
                type="button"
                onClick={closeResultModal}
                className="mt-7 w-full py-3.5 px-6 rounded-xl bg-amber-950 text-white font-bold text-sm hover:bg-amber-900 transition-colors min-h-[48px]"
              >
                Tutup Peringatan
              </button>
            </div>
          ) : (
            <div className="max-w-lg w-full rounded-3xl bg-red-700 text-white p-8 text-center shadow-2xl border-2 border-red-400">
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={closeResultModal}
                  className="p-1 text-red-200 hover:text-white"
                  aria-label="Tutup error"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <XCircle className="w-16 h-16 mx-auto text-red-200 mb-3" />
              <p className="text-xs font-bold uppercase tracking-widest text-red-200">
                QR Tidak Valid
              </p>
              <h2 className="mt-2 font-serif text-2xl font-bold">{scanResult.message}</h2>
              <button
                type="button"
                onClick={closeResultModal}
                className="mt-7 w-full py-3.5 px-6 rounded-xl bg-white text-red-900 font-bold text-sm hover:bg-red-50 transition-colors min-h-[48px]"
              >
                Coba Pindai Ulang
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
