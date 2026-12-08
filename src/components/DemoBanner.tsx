import React from 'react';
import { useI18n } from '../i18n/I18nContext';

export const DemoBanner: React.FC = () => {
  const { t } = useI18n();
  return <div className="demo-top-banner">{t('demoBanner')}</div>;
};
