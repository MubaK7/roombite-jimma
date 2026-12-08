import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, KeyRound, Shield } from 'lucide-react';
import { DemoBanner } from '../../components/DemoBanner';
import { LanguageSwitcher } from '../../components/LanguageSwitcher';
import { ThemeToggle } from '../../components/ThemeToggle';
import { useI18n } from '../../i18n/I18nContext';
import { authService } from '../../services/authService';

export const AdminLoginPage: React.FC = () => {
  const { t } = useI18n();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = authService.login(username, password, 'platform_admin');
    if (res.ok) {
      navigate('/admin/hotels');
      return;
    }
    if (res.errorCode === 'WRONG_PORTAL') {
      setError(t('admin.loginErrorWrongPortal'));
    } else if (res.errorCode === 'INACTIVE_ACCOUNT') {
      setError(t('staff.loginErrorInactive'));
    } else {
      setError(t('staff.loginErrorInvalid'));
    }
  };

  return (
    <div className="dashboard-shell">
      <DemoBanner />
      <div className="dashboard-container" style={{ maxWidth: 500 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 18,
          }}
        >
          <Link to="/" className="btn btn-secondary btn-sm">
            <ArrowLeft size={16} />
            {t('backToHome')}
          </Link>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ThemeToggle />
            <LanguageSwitcher />
          </div>
        </div>

        <div className="card" style={{ padding: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
            <span
              style={{
                width: 38,
                height: 38,
                borderRadius: 10,
                background: 'var(--brand-green)',
                color: '#fff',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Shield size={20} />
            </span>
            <h1 style={{ margin: 0, fontSize: '1.3rem' }}>{t('admin.loginTitle')}</h1>
          </div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', margin: '0 0 18px' }}>
            {t('admin.loginSubtitle')}
          </p>

          {error && (
            <div className="alert alert-danger" role="alert" style={{ marginBottom: 14 }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="admin-username" className="form-label">
                {t('admin.staffUsernameLabel')}
              </label>
              <input
                id="admin-username"
                type="text"
                className="form-input"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                autoComplete="username"
              />
            </div>

            <div className="form-group">
              <label htmlFor="admin-password" className="form-label">
                {t('staff.passwordLabel')}
              </label>
              <input
                id="admin-password"
                type="password"
                className="form-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
              />
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
              {t('staff.signInBtn')}
            </button>
          </form>

          <div className="alert alert-info" style={{ marginTop: 18, fontSize: '0.86rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 800, marginBottom: 6 }}>
              <KeyRound size={15} />
              {t('admin.demoCredentialsTitle')}
            </div>
            <div style={{ marginBottom: 10 }}>
              <strong>Platform Admin:</strong> <code>admin</code> / <code>admin123</code>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setUsername('admin');
                setPassword('admin123');
                setError(null);
              }}
            >
              {t('admin.fillAdminBtn')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
