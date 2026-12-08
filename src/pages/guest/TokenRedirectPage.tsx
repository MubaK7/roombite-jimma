import React, { useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { QrCode, ShieldAlert } from 'lucide-react';
import { DemoBanner } from '../../components/DemoBanner';
import { LanguageSwitcher } from '../../components/LanguageSwitcher';
import { ThemeToggle } from '../../components/ThemeToggle';
import { useI18n } from '../../i18n/I18nContext';
import { guestService } from '../../services/guestService';

export const TokenRedirectPage: React.FC = () => {
  const { token = '' } = useParams();
  const navigate = useNavigate();
  const { t } = useI18n();

  const resolution = guestService.resolveByToken(token);

  useEffect(() => {
    if (resolution.status === 'ok') {
      navigate(`/order/${resolution.hotel.slug}/${resolution.room.roomCode}`, {
        replace: true,
      });
    }
  }, [resolution, navigate]);

  if (resolution.status === 'ok') {
    return null;
  }

  const isInactive = resolution.status === 'inactive';

  return (
    <div className="guest-shell">
      <DemoBanner />
      <div className="guest-container">
        <header
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '8px 0 14px',
          }}
        >
          <strong>{t('appName')}</strong>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ThemeToggle />
            <LanguageSwitcher />
          </div>
        </header>

        <div className="card" style={{ textAlign: 'center', padding: 28 }}>
          {isInactive ? (
            <ShieldAlert size={42} color="var(--amber-text)" style={{ marginBottom: 10 }} />
          ) : (
            <QrCode size={42} color="var(--danger)" style={{ marginBottom: 10 }} />
          )}
          <h1 style={{ fontSize: '1.3rem', margin: '0 0 8px' }}>
            {isInactive ? t('guest.qrInactiveTitle') : t('guest.qrNotRecognisedTitle')}
          </h1>
          <p style={{ color: 'var(--text-secondary)', margin: '0 0 18px' }}>
            {isInactive ? t('guest.qrInactiveDesc') : t('guest.qrNotRecognisedDesc')}
          </p>
          <Link to="/" className="btn btn-outline-green">
            {t('backToHome')}
          </Link>
        </div>
      </div>
    </div>
  );
};
