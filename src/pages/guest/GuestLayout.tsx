import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Link, Outlet, useParams } from 'react-router-dom';
import { AlertTriangle, Coffee, Phone, QrCode, ShieldAlert } from 'lucide-react';
import { DemoBanner } from '../../components/DemoBanner';
import { LanguageSwitcher } from '../../components/LanguageSwitcher';
import { ThemeToggle } from '../../components/ThemeToggle';
import { useI18n } from '../../i18n/I18nContext';
import { guestService, RoomResolution } from '../../services/guestService';
import { storageAdapter } from '../../services/storageAdapter';
import { CartState, Hotel, MenuCategory, MenuItem, Room } from '../../types/models';

interface GuestContextValue {
  hotel: Hotel;
  room: Room;
  categories: MenuCategory[];
  menuItems: MenuItem[];
  cart: CartState;
  addToCart: (menuItemId: string) => void;
  updateQuantity: (menuItemId: string, qty: number) => void;
  updateItemNote: (menuItemId: string, note: string) => void;
  removeFromCart: (menuItemId: string) => void;
  setGeneralNote: (note: string) => void;
  setGuestEnteredRoom: (roomText: string) => void;
  clearCart: () => void;
  refreshMenu: () => void;
}

const GuestContext = createContext<GuestContextValue | null>(null);

export function useGuestOrder(): GuestContextValue {
  const ctx = useContext(GuestContext);
  if (!ctx) throw new Error('useGuestOrder must be used within GuestLayout');
  return ctx;
}

export const GuestLayout: React.FC = () => {
  const { hotelSlug = '', roomCode = '' } = useParams();
  const { t, pickText } = useI18n();

  const [loading, setLoading] = useState(true);
  const [resolution, setResolution] = useState<RoomResolution>({ status: 'not_found' });
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [cart, setCart] = useState<CartState>(() =>
    storageAdapter.readCart(hotelSlug, roomCode)
  );

  const loadRoomAndMenu = useCallback(() => {
    const res = guestService.resolveRoom(hotelSlug, roomCode);
    setResolution(res);
    if (res.status === 'ok') {
      const menu = guestService.getMenuForHotel(res.hotel.id);
      setCategories(menu.categories);
      setMenuItems(menu.items);
    } else {
      setCategories([]);
      setMenuItems([]);
    }
  }, [hotelSlug, roomCode]);

  useEffect(() => {
    setLoading(true);
    setCart(storageAdapter.readCart(hotelSlug, roomCode));
    const timer = window.setTimeout(() => {
      loadRoomAndMenu();
      setLoading(false);
    }, 120);

    const unsub = storageAdapter.subscribe(() => {
      loadRoomAndMenu();
    });

    return () => {
      window.clearTimeout(timer);
      unsub();
    };
  }, [hotelSlug, roomCode, loadRoomAndMenu]);

  const persistCart = (updater: (prev: CartState) => CartState) => {
    setCart((prev) => {
      const next = updater(prev);
      storageAdapter.writeCart(next);
      return next;
    });
  };

  const addToCart = (menuItemId: string) => {
    const item = menuItems.find((m) => m.id === menuItemId);
    if (!item || !item.isAvailable) return;

    persistCart((prev) => {
      const existing = prev.items.find((ci) => ci.menuItemId === menuItemId);
      if (existing) {
        return {
          ...prev,
          items: prev.items.map((ci) =>
            ci.menuItemId === menuItemId
              ? { ...ci, quantity: Math.min(20, ci.quantity + 1) }
              : ci
          ),
        };
      }
      return {
        ...prev,
        items: [...prev.items, { menuItemId, quantity: 1, itemNote: '' }],
      };
    });
  };

  const updateQuantity = (menuItemId: string, qty: number) => {
    if (qty <= 0) {
      removeFromCart(menuItemId);
      return;
    }
    const clamped = Math.max(1, Math.min(20, Math.floor(qty)));
    persistCart((prev) => ({
      ...prev,
      items: prev.items.map((ci) =>
        ci.menuItemId === menuItemId ? { ...ci, quantity: clamped } : ci
      ),
    }));
  };

  const updateItemNote = (menuItemId: string, note: string) => {
    persistCart((prev) => ({
      ...prev,
      items: prev.items.map((ci) =>
        ci.menuItemId === menuItemId ? { ...ci, itemNote: note.slice(0, 200) } : ci
      ),
    }));
  };

  const removeFromCart = (menuItemId: string) => {
    persistCart((prev) => ({
      ...prev,
      items: prev.items.filter((ci) => ci.menuItemId !== menuItemId),
    }));
  };

  const setGeneralNote = (note: string) => {
    persistCart((prev) => ({ ...prev, generalNote: note.slice(0, 300) }));
  };

  const setGuestEnteredRoom = (roomText: string) => {
    persistCart((prev) => ({ ...prev, guestEnteredRoom: roomText.slice(0, 30) }));
  };

  const clearCart = () => {
    storageAdapter.clearCart(hotelSlug, roomCode);
    setCart({
      hotelSlug,
      roomCode,
      items: [],
      generalNote: '',
      guestEnteredRoom: '',
    });
  };

  const renderTopBar = () => (
    <header
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '8px 0 12px',
        gap: 10,
      }}
    >
      <Link
        to="/"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 8,
          textDecoration: 'none',
          color: 'var(--text-primary)',
          fontWeight: 800,
          fontSize: '1.05rem',
        }}
      >
        <span
          style={{
            width: 32,
            height: 32,
            borderRadius: 10,
            background: 'var(--brand-green)',
            color: '#fff',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Coffee size={18} />
        </span>
        <span>{t('appName')}</span>
      </Link>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <ThemeToggle />
        <LanguageSwitcher />
      </div>
    </header>
  );

  const renderFooter = () => (
    <footer
      style={{
        textAlign: 'center',
        marginTop: 32,
        paddingTop: 18,
        borderTop: '1px solid var(--border-light)',
        fontSize: '0.84rem',
        color: 'var(--text-secondary)',
      }}
    >
      <p style={{ margin: '0 0 8px' }}>{t('prototypeFooter')}</p>
      <div style={{ display: 'flex', justifyContent: 'center', gap: 16, flexWrap: 'wrap' }}>
        <Link to="/staff/login" style={{ fontWeight: 700 }}>
          {t('staffPreviewLink')}
        </Link>
        <Link to="/admin/login" style={{ fontWeight: 700 }}>
          {t('adminPreviewLink')}
        </Link>
        <Link to="/" style={{ fontWeight: 700 }}>
          {t('backToHome')}
        </Link>
      </div>
    </footer>
  );

  if (loading) {
    return (
      <div className="guest-shell">
        <DemoBanner />
        <div className="guest-container">
          {renderTopBar()}
          <div className="card" style={{ padding: 28, textAlign: 'center', marginTop: 16 }}>
            <div style={{ fontWeight: 700, color: 'var(--text-secondary)' }}>
              {t('common.loading')}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (resolution.status === 'not_found') {
    return (
      <div className="guest-shell">
        <DemoBanner />
        <div className="guest-container">
          {renderTopBar()}
          <div className="card" style={{ textAlign: 'center', padding: 28, marginTop: 16 }}>
            <QrCode size={42} color="var(--danger)" style={{ marginBottom: 10 }} />
            <h1 style={{ fontSize: '1.35rem', margin: '0 0 8px' }}>
              {t('guest.qrNotRecognisedTitle')}
            </h1>
            <p style={{ color: 'var(--text-secondary)', margin: '0 0 18px' }}>
              {t('guest.qrNotRecognisedDesc')}
            </p>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: 18 }}>
              <code>/order/{hotelSlug}/{roomCode}</code>
            </div>
            <Link to="/" className="btn btn-outline-green">
              {t('backToHome')}
            </Link>
          </div>
          {renderFooter()}
        </div>
      </div>
    );
  }

  if (resolution.status === 'inactive') {
    return (
      <div className="guest-shell">
        <DemoBanner />
        <div className="guest-container">
          {renderTopBar()}
          <div className="card" style={{ textAlign: 'center', padding: 28, marginTop: 16 }}>
            <ShieldAlert size={42} color="var(--amber-text)" style={{ marginBottom: 10 }} />
            <h1 style={{ fontSize: '1.35rem', margin: '0 0 8px' }}>
              {t('guest.qrInactiveTitle')}
            </h1>
            <p style={{ color: 'var(--text-secondary)', margin: '0 0 16px' }}>
              {t('guest.qrInactiveDesc')}
            </p>
            {resolution.hotel && (
              <div className="alert alert-warning" style={{ marginBottom: 16, textAlign: 'left' }}>
                <div>
                  <strong>{pickText(resolution.hotel.name, resolution.hotel.nameAm)}</strong>
                  {resolution.room ? ` · ${t('common.room')} ${resolution.room.roomNumber}` : ''}
                </div>
                {resolution.hotel.contactPhone && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 6 }}>
                    <Phone size={14} />
                    <span>
                      {t('guest.contactHotel')}: {resolution.hotel.contactPhone}
                    </span>
                  </div>
                )}
              </div>
            )}
            <Link to="/" className="btn btn-outline-green">
              {t('backToHome')}
            </Link>
          </div>
          {renderFooter()}
        </div>
      </div>
    );
  }

  const { hotel, room } = resolution;

  return (
    <GuestContext.Provider
      value={{
        hotel,
        room,
        categories,
        menuItems,
        cart,
        addToCart,
        updateQuantity,
        updateItemNote,
        removeFromCart,
        setGeneralNote,
        setGuestEnteredRoom,
        clearCart,
        refreshMenu: loadRoomAndMenu,
      }}
    >
      <div className="guest-shell">
        <DemoBanner />
        <div className="guest-container">
          {renderTopBar()}

          {/* Hotel & QR-linked Room Header (matches wireframe!) */}
          <section style={{ marginBottom: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <div
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 12,
                  background: hotel.accentColor || 'var(--brand-green)',
                  color: '#fff',
                  fontWeight: 800,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
                aria-hidden="true"
              >
                {hotel.logoText}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <h1 style={{ margin: 0, fontSize: '1.35rem', lineHeight: 1.2 }}>
                    {pickText(hotel.name, hotel.nameAm)}
                  </h1>
                  {hotel.isDemo && (
                    <span className="badge badge-demo">
                      <AlertTriangle size={12} />
                      {t('demoBadge')}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div
              className="card"
              style={{
                marginTop: 12,
                padding: '12px 14px',
                background: 'var(--brand-green-soft)',
                borderColor: 'var(--brand-green-border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
              }}
            >
              <div>
                <div style={{ fontWeight: 800, fontSize: '1.08rem', color: 'var(--brand-green-ink)' }}>
                  {t('guest.yourRoom')}: {room.roomNumber}
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--brand-green-ink-sub)' }}>
                  {t('guest.linkedToQr')} · <code>/order/{hotel.slug}/{room.roomCode}</code>
                </div>
              </div>
              <QrCode size={24} color="var(--brand-green)" />
            </div>
          </section>

          <main>
            <Outlet />
          </main>

          {renderFooter()}
        </div>
      </div>
    </GuestContext.Provider>
  );
};
