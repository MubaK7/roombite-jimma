import React, { useEffect, useState } from 'react';
import { Link, NavLink, Navigate, Outlet, useNavigate } from 'react-router-dom';
import { Building2, LogOut, RotateCcw, Shield, Users } from 'lucide-react';
import { DemoBanner } from '../../components/DemoBanner';
import { LanguageSwitcher } from '../../components/LanguageSwitcher';
import { ThemeToggle } from '../../components/ThemeToggle';
import { useI18n } from '../../i18n/I18nContext';
import { authService } from '../../services/authService';
import { storageAdapter } from '../../services/storageAdapter';
import { User } from '../../types/models';

export const AdminLayout: React.FC = () => {
  const { t } = useI18n();
  const navigate = useNavigate();

  const [user, setUser] = useState<User | null>(() => authService.getCurrentUser());

  useEffect(() => {
    const sync = () => setUser(authService.getCurrentUser());
    return storageAdapter.subscribe(sync);
  }, []);

  if (!user || user.role !== 'platform_admin') {
    return <Navigate to="/admin/login" replace />;
  }

  const handleLogout = () => {
    authService.logout();
    navigate('/admin/login');
  };

  const handleResetDemo = () => {
    if (window.confirm(t('common.resetDemoConfirm'))) {
      storageAdapter.resetDemoDb();
    }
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
                background: 'var(--brand-green)',
                color: '#fff',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                textDecoration: 'none',
              }}
              title={t('backToHome')}
            >
              <Shield size={20} />
            </Link>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <strong style={{ fontSize: '1.1rem' }}>{t('admin.portalTitle')}</strong>
                <span className="badge badge-demo">{t('demoBadge')}</span>
              </div>
              <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                {user.name}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <ThemeToggle />
            <LanguageSwitcher />
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleResetDemo}>
              <RotateCcw size={14} />
              {t('common.resetDemo')}
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
              <LogOut size={15} />
              {t('common.logout')}
            </button>
          </div>
        </header>

        <nav className="nav-tabs no-print" aria-label="Admin navigation">
          <NavLink
            to="/admin/hotels"
            className={({ isActive }) => `nav-tab ${isActive ? 'active' : ''}`}
          >
            <Building2 size={16} />
            {t('admin.navHotels')}
          </NavLink>
          <NavLink
            to="/admin/staff"
            className={({ isActive }) => `nav-tab ${isActive ? 'active' : ''}`}
          >
            <Users size={16} />
            {t('admin.navStaff')}
          </NavLink>
        </nav>

        <main>
          <Outlet context={{ user }} />
        </main>
      </div>
    </div>
  );
};
