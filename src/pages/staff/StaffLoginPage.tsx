import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Coffee, KeyRound } from 'lucide-react';
import { DemoBanner } from '../../components/DemoBanner';
import { LanguageSwitcher } from '../../components/LanguageSwitcher';
import { ThemeToggle } from '../../components/ThemeToggle';
import { useI18n } from '../../i18n/I18nContext';
import { authService } from '../../services/authService';

export const StaffLoginPage: React.FC = () => {
  const { t } = useI18n();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = authService.login(username, password, 'staff');
    if (res.ok) {
      navigate('/staff/orders');
      return;
    }
    if (res.errorCode === 'WRONG_PORTAL') {
      setError(t('staff.loginErrorWrongPortal'));
    } else if (res.errorCode === 'INACTIVE_ACCOUNT' || res.errorCode === 'MISSING_HOTEL') {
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
                background: 'var(--bg-espresso)',
                color: '#fff',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Coffee size={20} />
            </span>
            <div>
              <h1 style={{ margin: 0, fontSize: '1.3rem' }}>{t('staff.loginTitle')}</h1>
            </div>
          </div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', margin: '0 0 18px' }}>
            {t('staff.loginSubtitle')}
          </p>

          {error && (
            <div className="alert alert-danger" role="alert" style={{ marginBottom: 14 }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="staff-username" className="form-label">
                {t('staff.usernameLabel')}
              </label>
              <input
                id="staff-username"
                type="text"
                className="form-input"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                autoComplete="username"
              />
            </div>

            <div className="form-group">
              <label htmlFor="staff-password" className="form-label">
                {t('staff.passwordLabel')}
              </label>
              <input
                id="staff-password"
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

          <div
            className="alert alert-info"
            style={{ marginTop: 18, fontSize: '0.86rem' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 800, marginBottom: 6 }}>
              <KeyRound size={15} />
              {t('staff.demoCredentialsTitle')}
            </div>
            <div style={{ marginBottom: 6 }}>
              <strong>Demo Hotel Jimma:</strong> <code>demo-staff</code> / <code>demo123</code>
            </div>
            <div style={{ marginBottom: 10 }}>
              <strong>Sample Coffee Lodge:</strong> <code>lodge-staff</code> / <code>demo123</code>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setUsername('demo-staff');
                  setPassword('demo123');
                  setError(null);
                }}
              >
                {t('staff.fillDemoBtn')}
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setUsername('lodge-staff');
                  setPassword('demo123');
                  setError(null);
                }}
              >
                {t('staff.fillLodgeBtn')}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
