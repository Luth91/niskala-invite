import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Crown,
  ExternalLink,
  Pause,
  Play,
  RotateCcw,
  Send,
  Square,
  X,
} from 'lucide-react';
import { EventItem, GuestItem } from '../types';
import { normalizePhoneNumber } from '../utils/guestImport';

interface BulkWhatsAppModalProps {
  isOpen: boolean;
  event: EventItem;
  allEventGuests: GuestItem[];
  filteredGuests: GuestItem[];
  buildWhatsAppUrl: (guest: GuestItem) => string;
  onClose: () => void;
  onNotify: (type: 'success' | 'error' | 'warning' | 'info', title: string, description?: string) => void;
}

type ScopeMode = 'all' | 'filtered';

function getSentStorageKey(eventId: string): string {
  return `wl_wa_sent_${eventId}`;
}

function loadSentIds(eventId: string): string[] {
  try {
    const raw = localStorage.getItem(getSentStorageKey(eventId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function saveSentIds(eventId: string, ids: string[]): void {
  localStorage.setItem(getSentStorageKey(eventId), JSON.stringify(ids));
}

function openExternalLink(url: string): void {
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.target = '_blank';
  anchor.rel = 'noopener noreferrer';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
}

export function BulkWhatsAppModal({
  isOpen,
  event,
  allEventGuests,
  filteredGuests,
  buildWhatsAppUrl,
  onClose,
  onNotify,
}: BulkWhatsAppModalProps) {
  const [scope, setScope] = useState<ScopeMode>('all');
  const [delaySeconds, setDelaySeconds] = useState<number>(5);
  const [skipAlreadySent, setSkipAlreadySent] = useState<boolean>(true);
  const [sentIds, setSentIds] = useState<string[]>(() => loadSentIds(event.eventId));

  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [countdown, setCountdown] = useState<number>(0);
  const [activeGuestId, setActiveGuestId] = useState<string | null>(null);

  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    setSentIds(loadSentIds(event.eventId));
  }, [event.eventId]);

  const sourceList = scope === 'all' ? allEventGuests : filteredGuests;

  const guestsWithPhone = useMemo(
    () => sourceList.filter((g) => normalizePhoneNumber(g.nomorWa).length >= 8),
    [sourceList]
  );

  const guestsWithoutPhoneCount = sourceList.length - guestsWithPhone.length;

  const sentSet = useMemo(() => new Set(sentIds), [sentIds]);

  const pendingQueue = useMemo(() => {
    if (!skipAlreadySent) return guestsWithPhone;
    return guestsWithPhone.filter((g) => !sentSet.has(g.guestId));
  }, [guestsWithPhone, sentSet, skipAlreadySent]);

  const sentInScopeCount = useMemo(
    () => guestsWithPhone.filter((g) => sentSet.has(g.guestId)).length,
    [guestsWithPhone, sentSet]
  );

  const progressPct =
    guestsWithPhone.length > 0
      ? Math.round((sentInScopeCount / guestsWithPhone.length) * 100)
      : 0;

  const markGuestSent = useCallback(
    (guestId: string) => {
      setSentIds((prev) => {
        if (prev.includes(guestId)) return prev;
        const next = [...prev, guestId];
        saveSentIds(event.eventId, next);
        return next;
      });
    },
    [event.eventId]
  );

  const dispatchGuest = useCallback(
    (guest: GuestItem) => {
      const url = buildWhatsAppUrl(guest);
      setActiveGuestId(guest.guestId);
      openExternalLink(url);
      markGuestSent(guest.guestId);
    },
    [buildWhatsAppUrl, markGuestSent]
  );

  const stopAutoSend = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setIsRunning(false);
    setIsPaused(false);
    setCountdown(0);
    setActiveGuestId(null);
  }, []);

  useEffect(() => {
    if (!isOpen) {
      stopAutoSend();
    }
  }, [isOpen, stopAutoSend]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
      }
    };
  }, []);

  // Auto-queue countdown loop
  useEffect(() => {
    if (!isRunning || isPaused) {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    if (pendingQueue.length === 0) {
      stopAutoSend();
      onNotify(
        'success',
        'Pengiriman WhatsApp Massal Selesai',
        `Seluruh ${guestsWithPhone.length} tamu bernomor WA telah diproses.`
      );
      return;
    }

    timerRef.current = window.setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          const nextGuest = pendingQueue[0];
          if (nextGuest) {
            dispatchGuest(nextGuest);
          }
          return delaySeconds;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [isRunning, isPaused, pendingQueue, delaySeconds, dispatchGuest, stopAutoSend, guestsWithPhone.length, onNotify]);

  const handleStartAuto = () => {
    if (pendingQueue.length === 0) {
      onNotify(
        'info',
        'Tidak ada antrean tersisa',
        'Semua tamu sudah ditandai terkirim. Klik "Reset Status Kirim" untuk mengirim ulang.'
      );
      return;
    }
    // Langsung kirim tamu pertama di dalam event klik user agar tidak diblokir pop-up blocker
    const first = pendingQueue[0];
    dispatchGuest(first);
    if (pendingQueue.length > 1) {
      setIsRunning(true);
      setIsPaused(false);
      setCountdown(delaySeconds);
    } else {
      onNotify('success', 'Pengiriman selesai', `Undangan untuk ${first.namaTamu} telah dibuka.`);
    }
  };

  const handleSendNextManual = () => {
    if (pendingQueue.length === 0) {
      onNotify('info', 'Semua tamu pada daftar sudah dikirim');
      return;
    }
    const next = pendingQueue[0];
    dispatchGuest(next);
  };

  const handleResetSentStatus = () => {
    stopAutoSend();
    setSentIds([]);
    saveSentIds(event.eventId, []);
    onNotify('info', 'Status pengiriman direset', 'Seluruh tamu siap dikirim ulang.');
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bulk-wa-title"
    >
      <div className="bg-white border border-zinc-200 rounded-2xl max-w-2xl w-full my-6 shadow-xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-5 border-b border-zinc-200 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-emerald-700">
              WhatsApp Broadcast Otomatis · {event.judulAcara}
            </p>
            <h2 id="bulk-wa-title" className="font-serif text-2xl font-semibold text-zinc-900 mt-0.5">
              Kirim Undangan ke Semua Tamu
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              stopAutoSend();
              onClose();
            }}
            className="p-2 text-zinc-400 hover:text-zinc-700 rounded-lg"
            aria-label="Tutup modal kirim WhatsApp massal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Controls & Progress */}
        <div className="p-6 space-y-5 border-b border-zinc-100 bg-[#F9F8F6]/70">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-600 mb-1">
                Target Penerima
              </label>
              <select
                value={scope}
                disabled={isRunning}
                onChange={(e) => setScope(e.target.value as ScopeMode)}
                className="w-full px-3 py-2 text-xs font-medium bg-white border border-zinc-300 rounded-lg disabled:opacity-60"
              >
                <option value="all">Semua Tamu Acara ({allEventGuests.length})</option>
                <option value="filtered">Sesuai Filter Tabel ({filteredGuests.length})</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-600 mb-1">
                Jeda Kirim Otomatis
              </label>
              <select
                value={delaySeconds}
                disabled={isRunning}
                onChange={(e) => setDelaySeconds(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs font-medium bg-white border border-zinc-300 rounded-lg disabled:opacity-60"
              >
                <option value={3}>Setiap 3 detik</option>
                <option value={5}>Setiap 5 detik (Disarankan)</option>
                <option value={8}>Setiap 8 detik</option>
                <option value={10}>Setiap 10 detik</option>
                <option value={15}>Setiap 15 detik</option>
              </select>
            </div>

            <div className="flex items-end">
              <label className="flex items-center gap-2 text-xs text-zinc-700 cursor-pointer pb-2 select-none">
                <input
                  type="checkbox"
                  checked={skipAlreadySent}
                  disabled={isRunning}
                  onChange={(e) => setSkipAlreadySent(e.target.checked)}
                  className="rounded border-zinc-300 text-zinc-900 focus:ring-zinc-900"
                />
                <span>Lewati yang sudah terkirim</span>
              </label>
            </div>
          </div>

          {/* Progress Summary */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-3 text-zinc-600 tabular-nums">
                <span>
                  Siap Kirim: <strong className="text-zinc-900">{guestsWithPhone.length}</strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Terkirim: <strong className="text-emerald-700">{sentInScopeCount}</strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Antrean: <strong className="text-amber-700">{pendingQueue.length}</strong>
                </span>
                {guestsWithoutPhoneCount > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-zinc-400">{guestsWithoutPhoneCount} tanpa nomor WA</span>
                  </>
                )}
              </div>
              <span className="font-mono font-semibold text-zinc-800 tabular-nums">
                {progressPct}%
              </span>
            </div>

            <div className="w-full h-2 bg-zinc-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-600 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            {isRunning && (
              <div className="flex items-center gap-2 text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                <Clock className="w-4 h-4 shrink-0" />
                <span>
                  {isPaused
                    ? 'Pengiriman otomatis dijeda. Tekan Lanjutkan untuk meneruskan antrean.'
                    : `Mengirim tamu berikutnya secara otomatis dalam ${countdown} detik...`}
                </span>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5">
            {!isRunning ? (
              <button
                type="button"
                onClick={handleStartAuto}
                disabled={pendingQueue.length === 0}
                className="px-4 py-2.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors inline-flex items-center gap-2 disabled:opacity-50 min-h-[40px]"
              >
                <Play className="w-4 h-4" />
                <span>Mulai Kirim Otomatis ({pendingQueue.length})</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setIsPaused((p) => !p)}
                  className="px-4 py-2.5 text-xs font-semibold text-zinc-900 bg-amber-100 border border-amber-300 hover:bg-amber-200 rounded-lg inline-flex items-center gap-1.5 min-h-[40px]"
                >
                  {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                  <span>{isPaused ? 'Lanjutkan' : 'Jeda'}</span>
                </button>
                <button
                  type="button"
                  onClick={stopAutoSend}
                  className="px-4 py-2.5 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 hover:bg-red-100 rounded-lg inline-flex items-center gap-1.5 min-h-[40px]"
                >
                  <Square className="w-3.5 h-3.5" />
                  <span>Berhenti</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={handleSendNextManual}
              disabled={pendingQueue.length === 0}
              className="px-3.5 py-2.5 text-xs font-medium text-zinc-800 bg-white border border-zinc-300 hover:border-zinc-900 rounded-lg inline-flex items-center gap-1.5 disabled:opacity-50 min-h-[40px]"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Kirim Berikutnya (1-Klik)</span>
            </button>

            {sentIds.length > 0 && (
              <button
                type="button"
                onClick={handleResetSentStatus}
                className="px-3 py-2.5 text-xs font-medium text-zinc-600 hover:text-zinc-900 ml-auto inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Status Kirim</span>
              </button>
            )}
          </div>

          <p className="text-[11px] text-zinc-500 leading-relaxed">
            Pastikan browser mengizinkan <strong>Pop-up</strong> untuk situs ini agar antrean
            WhatsApp otomatis membuka chat tiap tamu secara berurutan. Jika pop-up diblokir, Anda
            dapat menekan <strong>Kirim Berikutnya (1-Klik)</strong> atau klik tombol Kirim pada
            daftar di bawah.
          </p>
        </div>

        {/* Queue List */}
        <div className="flex-1 overflow-y-auto divide-y divide-zinc-100">
          {guestsWithPhone.length === 0 ? (
            <div className="p-8 text-center text-sm text-zinc-500">
              Belum ada tamu dengan nomor WhatsApp valid pada pilihan ini.
            </div>
          ) : (
            guestsWithPhone.map((g) => {
              const isSent = sentSet.has(g.guestId);
              const isActive = activeGuestId === g.guestId;
              const waUrl = buildWhatsAppUrl(g);

              return (
                <div
                  key={g.guestId}
                  className={`px-6 py-3 flex items-center justify-between gap-3 ${
                    isActive ? 'bg-emerald-50/70' : 'hover:bg-zinc-50/80'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-zinc-900 truncate">{g.namaTamu}</p>
                      {g.kategori === 'VIP' && (
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-amber-800 bg-amber-100 border border-amber-300 px-1.5 py-0.5 rounded">
                          <Crown className="w-3 h-3" />
                          <span>VIP</span>
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-zinc-500 font-mono">
                      {g.guestId} · {normalizePhoneNumber(g.nomorWa)}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    {isSent ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Terkirim</span>
                      </span>
                    ) : (
                      <span className="text-xs text-zinc-400">Menunggu</span>
                    )}

                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => markGuestSent(g.guestId)}
                      className="px-2.5 py-1.5 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-md inline-flex items-center gap-1"
                    >
                      <span>{isSent ? 'Kirim Ulang' : 'Kirim'}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
