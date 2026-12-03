import { useCallback, useEffect, useMemo, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { AdminDashboard } from './components/AdminDashboard';
import { LandingPage } from './components/LandingPage';
import { PublicInvitation } from './components/PublicInvitation';
import { QrScannerMode } from './components/QrScannerMode';
import { ToastContainer } from './components/Toast';
import {
  DEFAULT_BRAND_CONFIG,
  fetchAllData,
  isAdminAuthenticated,
  isLiveApiConfigured,
  LocalDatabase,
  setAdminAuthenticated,
} from './config/api';
import {
  AppViewMode,
  BrandConfig,
  EventItem,
  GuestItem,
  ToastMessage,
  ToastType,
  WishItem,
} from './types';

function safeLower(val: unknown): string {
  return String(val ?? '').trim().toLowerCase();
}

function parseRouteFromSearch(search: string): {
  mode: AppViewMode;
  eventSlugOrId?: string;
  guestId?: string;
} {
  const params = new URLSearchParams(search || '');
  const modeParam = (params.get('mode') || '').trim().toLowerCase();
  const eventParam = (params.get('event') || '').trim() || undefined;
  const guestParam = (params.get('guest') || '').trim() || undefined;

  if (modeParam === 'scanner' && eventParam) {
    return { mode: 'scanner', eventSlugOrId: eventParam };
  }
  if (eventParam) {
    return { mode: 'invitation', eventSlugOrId: eventParam, guestId: guestParam };
  }
  if (isAdminAuthenticated()) {
    return { mode: 'admin' };
  }
  return { mode: 'landing' };
}

export default function App() {
  const [searchQuery, setSearchQuery] = useState<string>(() => window.location.search || '');
  const [adminLoggedIn, setAdminLoggedIn] = useState<boolean>(() => isAdminAuthenticated());
  const [loading, setLoading] = useState<boolean>(true);
  const [db, setDb] = useState<LocalDatabase>({
    brand: DEFAULT_BRAND_CONFIG,
    events: [],
    guests: [],
    wishes: [],
  });
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback(
    (type: ToastType, title: string, description?: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, type, title, description }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchAllData();
      setDb({
        brand: data?.brand ?? DEFAULT_BRAND_CONFIG,
        events: Array.isArray(data?.events) ? data.events : [],
        guests: Array.isArray(data?.guests) ? data.guests : [],
        wishes: Array.isArray(data?.wishes) ? data.wishes : [],
      });
    } catch (err) {
      notify(
        'error',
        'Gagal memuat data dari Google Apps Script',
        err instanceof Error ? err.message : 'Periksa URL Web App API Anda.'
      );
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const onPopState = () => {
      setSearchQuery(window.location.search || '');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (db.brand?.brandName) {
      document.title = `${db.brand.brandName} — Undangan Digital & Buku Tamu QR`;
    }
  }, [db.brand?.brandName]);

  const navigateQuery = useCallback((nextSearch: string) => {
    const normalized = nextSearch ? (nextSearch.startsWith('?') ? nextSearch : `?${nextSearch}`) : '';
    const targetUrl = `${window.location.pathname}${normalized}`;
    window.history.pushState({}, '', targetUrl);
    setSearchQuery(normalized);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const route = useMemo(() => {
    const parsed = parseRouteFromSearch(searchQuery);
    if (parsed.mode === 'landing' && adminLoggedIn) {
      return { mode: 'admin' as AppViewMode };
    }
    return parsed;
  }, [searchQuery, adminLoggedIn]);

  const activeInvitationEvent = useMemo(() => {
    if (route.mode !== 'invitation') return undefined;
    const needle = safeLower(route.eventSlugOrId);
    if (!needle) return undefined;
    return (db.events || []).find(
      (e) => safeLower(e?.slug) === needle || safeLower(e?.eventId) === needle
    );
  }, [db.events, route]);

  const activeInvitationGuest = useMemo(() => {
    if (!activeInvitationEvent) return undefined;
    const needle = safeLower(route.guestId);
    if (!needle) return undefined;
    const activeEvtId = safeLower(activeInvitationEvent.eventId);
    return (db.guests || []).find(
      (g) => safeLower(g?.eventId) === activeEvtId && safeLower(g?.guestId) === needle
    );
  }, [db.guests, activeInvitationEvent, route.guestId]);

  const activeScannerEvent = useMemo(() => {
    if (route.mode !== 'scanner') return undefined;
    const needle = safeLower(route.eventSlugOrId);
    if (!needle) return undefined;
    return (db.events || []).find(
      (e) => safeLower(e?.eventId) === needle || safeLower(e?.slug) === needle
    );
  }, [db.events, route]);

  const handleLoginSuccess = () => {
    setAdminAuthenticated(true);
    setAdminLoggedIn(true);
    navigateQuery('');
    notify('success', 'Login Admin berhasil', `Selamat datang di Console ${db.brand?.brandName || 'Admin'}.`);
  };

  const handleLogout = () => {
    setAdminAuthenticated(false);
    setAdminLoggedIn(false);
    navigateQuery('');
    notify('info', 'Anda telah keluar dari mode Admin');
  };

  const handleBrandUpdated = (brand: BrandConfig) => {
    setDb((prev) => ({ ...prev, brand }));
  };

  const handleEventSaved = (saved: EventItem) => {
    setDb((prev) => {
      const idx = prev.events.findIndex((e) => e.eventId === saved.eventId);
      const events = [...prev.events];
      if (idx >= 0) events[idx] = saved;
      else events.unshift(saved);
      return { ...prev, events };
    });
  };

  const handleEventDeleted = (eventId: string) => {
    setDb((prev) => ({
      ...prev,
      events: prev.events.filter((e) => e.eventId !== eventId),
      guests: prev.guests.filter((g) => g.eventId !== eventId),
      wishes: prev.wishes.filter((w) => w.eventId !== eventId),
    }));
  };

  const handleGuestsAdded = (created: GuestItem[]) => {
    setDb((prev) => ({
      ...prev,
      guests: [...created, ...prev.guests],
    }));
  };

  const handleGuestDeleted = (guestId: string) => {
    setDb((prev) => ({
      ...prev,
      guests: prev.guests.filter((g) => g.guestId !== guestId),
    }));
  };

  const handleGuestResetCheckIn = (guestId: string) => {
    setDb((prev) => ({
      ...prev,
      guests: prev.guests.map((g) =>
        g.guestId === guestId ? { ...g, statusCheckIn: false, waktuCheckIn: '' } : g
      ),
    }));
  };

  const handleWishSubmitted = (wish: WishItem, updatedGuest?: GuestItem) => {
    setDb((prev) => ({
      ...prev,
      wishes: [wish, ...prev.wishes],
      guests: updatedGuest
        ? prev.guests.map((g) => (g.guestId === updatedGuest.guestId ? updatedGuest : g))
        : prev.guests.map((g) =>
            g.eventId === wish.eventId && g.guestId === wish.guestId
              ? { ...g, statusRsvp: wish.statusRsvp, jumlahOrang: wish.jumlahOrang }
              : g
          ),
    }));
  };

  const handleGuestCheckedIn = (updatedGuest: GuestItem) => {
    setDb((prev) => ({
      ...prev,
      guests: prev.guests.map((g) => (g.guestId === updatedGuest.guestId ? updatedGuest : g)),
    }));
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F9F8F6] flex flex-col items-center justify-center p-6 text-zinc-700">
        <Loader2 className="w-8 h-8 animate-spin text-zinc-900 mb-3" />
        <p className="text-sm font-medium">Memuat data aplikasi...</p>
      </div>
    );
  }

  return (
    <>
      {route.mode === 'invitation' ? (
        <PublicInvitation
          brand={db.brand}
          event={activeInvitationEvent}
          guest={activeInvitationGuest}
          wishes={db.wishes}
          onWishSubmitted={handleWishSubmitted}
          onNotify={notify}
          onBackHome={() => navigateQuery('')}
        />
      ) : route.mode === 'scanner' ? (
        <QrScannerMode
          brand={db.brand}
          event={activeScannerEvent}
          guests={db.guests}
          onGuestCheckedIn={handleGuestCheckedIn}
          onNotify={notify}
          onBackHome={() => navigateQuery('')}
        />
      ) : route.mode === 'admin' ? (
        <AdminDashboard
          brand={db.brand}
          events={db.events}
          guests={db.guests}
          onBrandUpdated={handleBrandUpdated}
          onEventSaved={handleEventSaved}
          onEventDeleted={handleEventDeleted}
          onGuestsAdded={handleGuestsAdded}
          onGuestDeleted={handleGuestDeleted}
          onGuestResetCheckIn={handleGuestResetCheckIn}
          onDatabaseReloadRequested={loadData}
          onLogout={handleLogout}
          onNavigateQuery={navigateQuery}
          onNotify={notify}
        />
      ) : (
        <LandingPage
          brand={db.brand}
          events={db.events}
          guests={db.guests}
          isLiveApi={isLiveApiConfigured()}
          onLoginSuccess={handleLoginSuccess}
          onNavigateQuery={navigateQuery}
        />
      )}

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}
