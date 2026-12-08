import React, { useCallback, useEffect, useState } from 'react';
import { Link, useOutletContext, useParams } from 'react-router-dom';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { StatusChip } from '../../components/StatusChip';
import { useI18n } from '../../i18n/I18nContext';
import { staffService, VALID_STATUS_TRANSITIONS } from '../../services/staffService';
import { storageAdapter } from '../../services/storageAdapter';
import { Hotel, Order, OrderStatus, User } from '../../types/models';

export const StaffOrderDetailPage: React.FC = () => {
  const { id = '' } = useParams();
  const { user } = useOutletContext<{ user: User; hotel: Hotel }>();
  const { t, pickText, formatETB } = useI18n();

  const [order, setOrder] = useState<Order | null>(() =>
    staffService.getOrderById(user, id)
  );

  const loadOrder = useCallback(() => {
    setOrder(staffService.getOrderById(user, id));
  }, [user, id]);

  useEffect(() => {
    loadOrder();
    return storageAdapter.subscribe(loadOrder);
  }, [loadOrder]);

  if (!order) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: 28 }}>
        <h2 style={{ margin: '0 0 10px' }}>{t('staff.orderNotFound')}</h2>
        <Link to="/staff/orders" className="btn btn-secondary">
          <ArrowLeft size={16} />
          {t('staff.backToOrders')}
        </Link>
      </div>
    );
  }

  const nextStatuses = VALID_STATUS_TRANSITIONS[order.status];

  const handleStatusChange = (nextStatus: OrderStatus) => {
    if (nextStatus === 'Cancelled') {
      if (!window.confirm(t('staff.confirmCancel', { orderNumber: order.orderNumber }))) {
        return;
      }
    }
    staffService.updateOrderStatus(user, order.id, nextStatus);
    loadOrder();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <Link to="/staff/orders" className="btn btn-secondary btn-sm">
          <ArrowLeft size={16} />
          {t('staff.backToOrders')}
        </Link>
        <StatusChip status={order.status} />
      </div>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h1 style={{ margin: '0 0 4px', fontSize: '1.4rem' }}>{order.orderNumber}</h1>
            <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              {new Date(order.createdAt).toLocaleString()} · {t('guest.payAtHotel')}
            </div>
          </div>
          <div style={{ fontWeight: 800, fontSize: '1.3rem' }}>{formatETB(order.totalETB)}</div>
        </div>

        <div
          className="alert alert-success"
          style={{ marginTop: 14, display: 'flex', alignItems: 'center', gap: 10 }}
        >
          <ShieldCheck size={20} />
          <div>
            <strong>
              {t('staff.qrVerifiedRoom')}: {t('common.room')} {order.roomNumberSnapshot}
            </strong>
            <div style={{ fontSize: '0.82rem' }}>
              Token: <code>{order.qrTokenSnapshot}</code>
            </div>
          </div>
        </div>

        {order.guestEnteredRoom && (
          <div className="alert alert-info" style={{ marginTop: 10 }}>
            <strong>{t('staff.guestEnteredRoom')}:</strong> {order.guestEnteredRoom}
          </div>
        )}

        {order.generalNote && (
          <div className="alert alert-warning" style={{ marginTop: 10 }}>
            <strong>{t('staff.generalNote')}:</strong> {order.generalNote}
          </div>
        )}

        {nextStatuses.length > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginTop: 16 }}>
            <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>{t('staff.nextActionLabel')}:</span>
            {nextStatuses.map((ns) => (
              <button
                key={ns}
                type="button"
                className={`btn btn-sm ${ns === 'Cancelled' ? 'btn-danger' : 'btn-primary'}`}
                onClick={() => handleStatusChange(ns)}
              >
                {t(`status.${ns}`)}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="card">
        <h2 style={{ margin: '0 0 12px', fontSize: '1.08rem' }}>{t('guest.orderSummary')}</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {order.items.map((item) => (
            <div
              key={item.id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                paddingBottom: 8,
                borderBottom: '1px solid var(--border-light)',
              }}
            >
              <div>
                <div style={{ fontWeight: 700 }}>
                  {item.quantity}× {pickText(item.nameSnapshotEn, item.nameSnapshotAm)}
                </div>
                {item.itemNote && (
                  <div style={{ fontSize: '0.84rem', color: 'var(--coffee-warm)' }}>
                    {t('staff.itemNote')}: {item.itemNote}
                  </div>
                )}
              </div>
              <div style={{ fontWeight: 700 }}>{formatETB(item.priceSnapshot * item.quantity)}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="card">
        <h2 style={{ margin: '0 0 12px', fontSize: '1.08rem' }}>{t('staff.statusHistory')}</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {order.statusHistory.map((ev) => (
            <div
              key={ev.id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 8,
                paddingBottom: 8,
                borderBottom: '1px solid var(--border-light)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <StatusChip status={ev.status} />
                <span style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                  {t('staff.changedBy', { name: ev.changedBy })}
                </span>
              </div>
              <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                {new Date(ev.changedAt).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
