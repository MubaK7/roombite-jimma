import React, { useEffect, useState } from 'react';
import { Link, NavLink, Navigate, Outlet, useNavigate } from 'react-router-dom';
import { ClipboardList, Coffee, LogOut, QrCode, Utensils } from 'lucide-react';
import { DemoBanner } from '../../components/DemoBanner';
import { LanguageSwitcher } from '../../components/LanguageSwitcher';
import { ThemeToggle } from '../../components/ThemeToggle';
import { useI18n } from '../../i18n/I18nContext';
import { authService } from '../../services/authService';
import { staffService } from '../../services/staffService';
import { storageAdapter } from '../../services/storageAdapter';
import { Hotel, User } from '../../types/models';

export const StaffLayout: React.FC = () => {
  const { t, pickText } = useI18n();
  const navigate = useNavigate();

  const [user, setUser] = useState<User | null>(() => authService.getCurrentUser());
  const [hotel, setHotel] = useState<Hotel | null>(() => {
    const u = authService.getCurrentUser();
    if (u && u.role === 'staff') {
      try {
        return staffService.getOwnHotel(u);
      } catch {
        return null;
      }
    }
    return null;
  });

  useEffect(() => {
    const sync = () => {
      const u = authService.getCurrentUser();
      setUser(u);
      if (u && u.role === 'staff') {
        try {
          setHotel(staffService.getOwnHotel(u));
        } catch {
          setHotel(null);
        }
      } else {
        setHotel(null);
      }
    };
    return storageAdapter.subscribe(sync);
  }, []);

  if (!user || user.role !== 'staff' || !hotel) {
    return <Navigate to="/staff/login" replace />;
  }

  const handleLogout = () => {
    authService.logout();
    navigate('/staff/login');
  };

  return (
    <div className="dashboard-shell">
      <DemoBanner />
      <div className="dashboard-container">
        <header
          className="no-print"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
            marginBottom: 18,
            paddingBottom: 14,
            borderBottom: '1px solid var(--border-light)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Link
              to="/"
              style={{
                width: 38,
                height: 38,
                borderRadius: 10,
                background: hotel.accentColor || 'var(--brand-green)',
                color: '#fff',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                textDecoration: 'none',
                fontWeight: 800,
              }}
              title={t('backToHome')}
            >
              <Coffee size={20} />
            </Link>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <strong style={{ fontSize: '1.1rem' }}>{t('staff.portalTitle')}</strong>
                {hotel.isDemo && <span className="badge badge-demo">{t('demoBadge')}</span>}
              </div>
              <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                {t('staff.hotelScopeBadge', {
                  hotel: pickText(hotel.name, hotel.nameAm),
                })}{' '}
                · {user.name}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <ThemeToggle />
            <LanguageSwitcher />
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
              <LogOut size={15} />
              {t('common.logout')}
            </button>
          </div>
        </header>

        <nav className="nav-tabs no-print" aria-label="Staff navigation">
          <NavLink
            to="/staff/orders"
            className={({ isActive }) => `nav-tab ${isActive ? 'active' : ''}`}
          >
            <ClipboardList size={16} />
            {t('staff.navOrders')}
          </NavLink>
          <NavLink
            to="/staff/menu"
            className={({ isActive }) => `nav-tab ${isActive ? 'active' : ''}`}
          >
            <Utensils size={16} />
            {t('staff.navMenu')}
          </NavLink>
          <NavLink
            to="/staff/rooms"
            className={({ isActive }) => `nav-tab ${isActive ? 'active' : ''}`}
          >
            <QrCode size={16} />
            {t('staff.navRooms')}
          </NavLink>
        </nav>

        <main>
          <Outlet context={{ user, hotel }} />
        </main>
      </div>
    </div>
  );
};
