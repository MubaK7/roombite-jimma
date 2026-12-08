import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, RefreshCw } from 'lucide-react';
import { StatusChip } from '../../components/StatusChip';
import { useI18n } from '../../i18n/I18nContext';
import { guestService } from '../../services/guestService';
import { storageAdapter } from '../../services/storageAdapter';
import { Order } from '../../types/models';
import { useGuestOrder } from './GuestLayout';

export const GuestConfirmationPage: React.FC = () => {
  const { orderNumber = '' } = useParams();
  const { t, pickText, formatETB } = useI18n();
  const { hotel, room } = useGuestOrder();

  const [order, setOrder] = useState<Order | null>(() =>
    guestService.getOrderByNumber(hotel.slug, room.roomCode, orderNumber)
  );

  const reloadOrder = useCallback(() => {
    setOrder(guestService.getOrderByNumber(hotel.slug, room.roomCode, orderNumber));
  }, [hotel.slug, room.roomCode, orderNumber]);

  useEffect(() => {
    reloadOrder();
    return storageAdapter.subscribe(reloadOrder);
  }, [reloadOrder]);

  const menuPath = `/order/${hotel.slug}/${room.roomCode}`;

  if (!order) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: 26 }}>
        <h2 style={{ margin: '0 0 8px' }}>{t('staff.orderNotFound')}</h2>
        <Link to={menuPath} className="btn btn-primary" style={{ marginTop: 12 }}>
          {t('guest.browseMenu')}
        </Link>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="card" style={{ textAlign: 'center', padding: 24 }}>
        <CheckCircle2 size={46} color="var(--brand-green)" style={{ marginBottom: 8 }} />
        <h2 style={{ margin: '0 0 6px', fontSize: '1.3rem' }}>{t('guest.confirmationTitle')}</h2>
        <p style={{ margin: '0 0 18px', color: 'var(--text-secondary)', fontSize: '0.94rem' }}>
          {t('guest.confirmationSubtitle')}
        </p>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, 1fr)',
            gap: 10,
            textAlign: 'left',
            background: 'var(--bg-page)',
            padding: 14,
            borderRadius: 12,
            border: '1px solid var(--border-light)',
          }}
        >
          <div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              {t('guest.orderNumberLabel')}
            </div>
            <div style={{ fontWeight: 800, fontSize: '1.1rem' }}>{order.orderNumber}</div>
          </div>
          <div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              {t('guest.roomNumberLabel')}
            </div>
            <div style={{ fontWeight: 800, fontSize: '1.1rem' }}>
              {t('common.room')} {order.roomNumberSnapshot}
            </div>
          </div>
          <div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 4 }}>
              {t('guest.currentStatusLabel')}
            </div>
            <StatusChip status={order.status} />
          </div>
          <div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              {t('guest.paymentMethodLabel')}
            </div>
            <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>{t('guest.payAtHotel')}</div>
          </div>
        </div>

        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={reloadOrder}
          style={{ marginTop: 14 }}
        >
          <RefreshCw size={14} />
          {t('guest.refreshStatusBtn')}
        </button>
      </div>

      <div className="card">
        <h3 style={{ margin: '0 0 10px', fontSize: '1rem' }}>{t('guest.orderSummary')}</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {order.items.map((item) => (
            <div
              key={item.id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                paddingBottom: 6,
                borderBottom: '1px solid var(--border-light)',
              }}
            >
              <div>
                <div style={{ fontWeight: 700 }}>
                  {item.quantity}× {pickText(item.nameSnapshotEn, item.nameSnapshotAm)}
                </div>
                {item.itemNote && (
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    {t('staff.itemNote')}: {item.itemNote}
                  </div>
                )}
              </div>
              <div style={{ fontWeight: 700 }}>{formatETB(item.priceSnapshot * item.quantity)}</div>
            </div>
          ))}
          {order.guestEnteredRoom && (
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              <strong>{t('guest.guestRefLabel')}:</strong> {order.guestEnteredRoom}
            </div>
          )}
          {order.generalNote && (
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              <strong>{t('staff.generalNote')}:</strong> {order.generalNote}
            </div>
          )}
          <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, paddingTop: 4 }}>
            <span>{t('common.total')}</span>
            <span>{formatETB(order.totalETB)}</span>
          </div>
        </div>
      </div>

      <Link to={menuPath} className="btn btn-primary" style={{ width: '100%' }}>
        {t('guest.orderAgainBtn')}
      </Link>
    </div>
  );
};
