import React from 'react';
import { useI18n } from '../i18n/I18nContext';

export const LanguageSwitcher: React.FC = () => {
  const { lang, setLang, t } = useI18n();

  return (
    <div className="lang-pill" role="group" aria-label={t('language.switchLabel')}>
      <button
        type="button"
        className={`lang-pill-btn ${lang === 'en' ? 'active' : ''}`}
        onClick={() => setLang('en')}
        aria-pressed={lang === 'en'}
      >
        {t('language.en')}
      </button>
      <button
        type="button"
        className={`lang-pill-btn ${lang === 'am' ? 'active' : ''}`}
        onClick={() => setLang('am')}
        aria-pressed={lang === 'am'}
      >
        {t('language.am')}
      </button>
    </div>
  );
};
