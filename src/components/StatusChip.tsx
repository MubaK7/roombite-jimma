import React from 'react';
import { OrderStatus } from '../types/models';
import { useI18n } from '../i18n/I18nContext';

export const StatusChip: React.FC<{ status: OrderStatus }> = ({ status }) => {
  const { t } = useI18n();
  return <span className={`badge badge-status-${status}`}>{t(`status.${status}`)}</span>;
};
