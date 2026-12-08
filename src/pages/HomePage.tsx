import React from 'react';
import { Link } from 'react-router-dom';
import { Building2, Coffee, QrCode, RotateCcw, Shield, Smartphone } from 'lucide-react';
import { DemoBanner } from '../components/DemoBanner';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { ThemeToggle } from '../components/ThemeToggle';
import { useI18n } from '../i18n/I18nContext';
import { storageAdapter } from '../services/storageAdapter';

export const HomePage: React.FC = () => {
  const { t } = useI18n();

  const handleReset = () => {
    if (window.confirm(t('common.resetDemoConfirm'))) {
      storageAdapter.resetDemoDb();
      window.location.reload();
    }
  };

  return (
    <div className="dashboard-shell">
      <DemoBanner />
      <div className="dashboard-container" style={{ maxWidth: 960 }}>
        <header
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 24,
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span
              style={{
                width: 40,
                height: 40,
                borderRadius: 12,
                background: 'var(--brand-green)',
                color: '#fff',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Coffee size={22} />
            </span>
            <div>
              <strong style={{ fontSize: '1.15rem' }}>{t('appName')}</strong>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                {t('home.heroBadge')}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ThemeToggle />
            <LanguageSwitcher />
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleReset}>
              <RotateCcw size={14} />
              {t('common.resetDemo')}
            </button>
          </div>
        </header>

        <section
          className="card"
          style={{
            padding: 24,
            marginBottom: 20,
            background: 'var(--bg-hero)',
          }}
        >
          <h1 style={{ margin: '0 0 10px', fontSize: '1.65rem', lineHeight: 1.25 }}>
            {t('home.heroTitle')}
          </h1>
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '1rem', maxWidth: 720 }}>
            {t('home.heroSubtitle')}
          </p>
        </section>

        <div className="grid-3">
          {/* Guest QR Experience */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--brand-green)' }}>
              <Smartphone size={20} />
              <h2 style={{ margin: 0, fontSize: '1.08rem' }}>{t('home.guestEntryTitle')}</h2>
            </div>
            <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-secondary)', flex: 1 }}>
              {t('home.guestEntryDesc')}
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <Link to="/order/demo-hotel/room-204" className="btn btn-primary">
                <QrCode size={16} />
                {t('home.openRoomBtn')} 204 (Demo Hotel)
              </Link>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <Link to="/order/demo-hotel/room-101" className="btn btn-outline-green btn-sm" style={{ flex: 1 }}>
                  Room 101
                </Link>
                <Link to="/order/demo-hotel/room-102" className="btn btn-outline-green btn-sm" style={{ flex: 1 }}>
                  Room 102
                </Link>
                <Link to="/order/demo-hotel/room-305" className="btn btn-outline-green btn-sm" style={{ flex: 1 }}>
                  Room 305
                </Link>
              </div>
            </div>
          </div>

          {/* Hotel Staff Dashboard */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--bg-espresso)' }}>
              <Building2 size={20} />
              <h2 style={{ margin: 0, fontSize: '1.08rem' }}>{t('home.staffEntryTitle')}</h2>
            </div>
            <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-secondary)', flex: 1 }}>
              {t('home.staffEntryDesc')}
            </p>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              Demo login: <code>demo-staff</code> / <code>demo123</code>
            </div>
            <Link to="/staff/login" className="btn btn-secondary">
              {t('home.openStaffBtn')}
            </Link>
          </div>

          {/* Platform Admin */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--coffee-warm)' }}>
              <Shield size={20} />
              <h2 style={{ margin: 0, fontSize: '1.08rem' }}>{t('home.adminEntryTitle')}</h2>
            </div>
            <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-secondary)', flex: 1 }}>
              {t('home.adminEntryDesc')}
            </p>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              Demo login: <code>admin</code> / <code>admin123</code>
            </div>
            <Link to="/admin/login" className="btn btn-secondary">
              {t('home.openAdminBtn')}
            </Link>
          </div>
        </div>

        {/* Edge case test links */}
        <section className="card" style={{ marginTop: 18 }}>
          <h3 style={{ margin: '0 0 10px', fontSize: '1rem' }}>{t('home.testEdgeCasesTitle')}</h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <Link to="/r/demo-hotel-r204-x7q3" className="btn btn-secondary btn-sm">
              {t('home.tokenRouteLink')}
            </Link>
            <Link to="/order/demo-hotel/room-205" className="btn btn-secondary btn-sm">
              {t('home.inactiveRoomLink')}
            </Link>
            <Link to="/order/demo-hotel/room-999" className="btn btn-secondary btn-sm">
              {t('home.unknownRoomLink')}
            </Link>
            <Link to="/order/coffee-lodge-demo/room-101" className="btn btn-secondary btn-sm">
              Sample Coffee Lodge · Room 101
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
};
