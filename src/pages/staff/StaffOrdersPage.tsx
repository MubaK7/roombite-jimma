import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { Bell, Eye, Volume2, VolumeX } from 'lucide-react';
import { StatusChip } from '../../components/StatusChip';
import { useI18n } from '../../i18n/I18nContext';
import { staffService, VALID_STATUS_TRANSITIONS } from '../../services/staffService';
import { storageAdapter } from '../../services/storageAdapter';
import { Hotel, Order, OrderStatus, Room, User } from '../../types/models';

const ALL_STATUSES: OrderStatus[] = [
  'New',
  'Accepted',
  'Preparing',
  'Ready',
  'Delivered',
  'Cancelled',
];

function playNotificationBeep() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 660;
    gain.gain.value = 0.08;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.16);
  } catch {
    // Ignore autoplay blocks
  }
}

export const StaffOrdersPage: React.FC = () => {
  const { user } = useOutletContext<{ user: User; hotel: Hotel }>();
  const { t, pickText, formatETB } = useI18n();

  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'ALL'>('ALL');
  const [roomFilter, setRoomFilter] = useState<string>('ALL');
  const [dateFilter, setDateFilter] = useState<string>('');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  const [orders, setOrders] = useState<Order[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const prevNewCountRef = useRef<number | null>(null);

  const loadData = useCallback(() => {
    const nextOrders = staffService.getOrders(user, {
      status: statusFilter,
      roomId: roomFilter,
      date: dateFilter || undefined,
    });
    const allOwnOrders = staffService.getOrders(user, {});
    const newCount = allOwnOrders.filter((o) => o.status === 'New').length;

    if (
      soundEnabled &&
      prevNewCountRef.current !== null &&
      newCount > prevNewCountRef.current
    ) {
      playNotificationBeep();
    }
    prevNewCountRef.current = newCount;

    setOrders(nextOrders);
    setRooms(staffService.getRoomsAndQR(user).rooms);
  }, [user, statusFilter, roomFilter, dateFilter, soundEnabled]);

  useEffect(() => {
    loadData();
    return storageAdapter.subscribe(loadData);
  }, [loadData]);

  const newOrdersCount = orders.filter((o) => o.status === 'New').length;

  const handleStatusChange = (order: Order, nextStatus: OrderStatus) => {
    if (nextStatus === 'Cancelled') {
      if (!window.confirm(t('staff.confirmCancel', { orderNumber: order.orderNumber }))) {
        return;
      }
    }
    staffService.updateOrderStatus(user, order.id, nextStatus);
    loadData();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Prominent New Orders Alert + Sound toggle */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 10,
        }}
      >
        {newOrdersCount > 0 ? (
          <div
            className="alert alert-warning"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              fontWeight: 800,
              padding: '10px 14px',
            }}
          >
            <Bell size={18} />
            {t('staff.newOrdersAlert', { count: newOrdersCount })}
          </div>
        ) : (
          <div style={{ fontWeight: 700, color: 'var(--text-secondary)' }}>
            {t('staff.navOrders')} ({orders.length})
          </div>
        )}

        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => setSoundEnabled((v) => !v)}
        >
          {soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
          {t('staff.soundAlertToggle')}: {soundEnabled ? 'ON' : 'OFF'}
        </button>
      </div>

      {/* Filters */}
      <div className="card" style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'flex-end' }}>
        <div style={{ flex: '1 1 160px' }}>
          <label htmlFor="filter-status" className="form-label" style={{ display: 'block', marginBottom: 4 }}>
            {t('staff.filterStatus')}
          </label>
          <select
            id="filter-status"
            className="form-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as OrderStatus | 'ALL')}
          >
            <option value="ALL">{t('common.all')}</option>
            {ALL_STATUSES.map((s) => (
              <option key={s} value={s}>
                {t(`status.${s}`)}
              </option>
            ))}
          </select>
        </div>

        <div style={{ flex: '1 1 160px' }}>
          <label htmlFor="filter-room" className="form-label" style={{ display: 'block', marginBottom: 4 }}>
            {t('staff.filterRoom')}
          </label>
          <select
            id="filter-room"
            className="form-select"
            value={roomFilter}
            onChange={(e) => setRoomFilter(e.target.value)}
          >
            <option value="ALL">{t('common.all')}</option>
            {rooms.map((r) => (
              <option key={r.id} value={r.id}>
                {t('common.room')} {r.roomNumber}
              </option>
            ))}
          </select>
        </div>

        <div style={{ flex: '1 1 160px' }}>
          <label htmlFor="filter-date" className="form-label" style={{ display: 'block', marginBottom: 4 }}>
            {t('staff.filterDate')}
          </label>
          <input
            id="filter-date"
            type="date"
            className="form-input"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
          />
        </div>

        {(statusFilter !== 'ALL' || roomFilter !== 'ALL' || dateFilter) && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              setStatusFilter('ALL');
              setRoomFilter('ALL');
              setDateFilter('');
            }}
          >
            {t('common.clearFilters')}
          </button>
        )}
      </div>

      {/* Orders List */}
      {orders.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 32 }}>
          <h3 style={{ margin: '0 0 8px' }}>{t('staff.noOrdersTitle')}</h3>
          <p style={{ margin: 0, color: 'var(--text-secondary)' }}>{t('staff.noOrdersDesc')}</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {orders.map((order) => {
            const nextStatuses = VALID_STATUS_TRANSITIONS[order.status];
            const isNew = order.status === 'New';

            return (
              <article
                key={order.id}
                className={`card ${isNew ? 'card-highlight-new' : ''}`}
                style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    flexWrap: 'wrap',
                    gap: 10,
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                      <span style={{ fontWeight: 800, fontSize: '1.15rem' }}>
                        {order.orderNumber}
                      </span>
                      <span
                        className="badge"
                        style={{
                          background: 'var(--brand-green-soft)',
                          color: 'var(--brand-green)',
                          fontSize: '0.88rem',
                        }}
                      >
                        {t('common.room')} {order.roomNumberSnapshot}
                      </span>
                      <StatusChip status={order.status} />
                    </div>
                    <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                      {new Date(order.createdAt).toLocaleString()} · {t('guest.payAtHotel')}
                    </div>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: 800, fontSize: '1.1rem' }}>
                      {formatETB(order.totalETB)}
                    </div>
                    <Link
                      to={`/staff/orders/${order.id}`}
                      className="btn btn-secondary btn-sm"
                      style={{ marginTop: 6 }}
                    >
                      <Eye size={14} />
                      {t('staff.orderDetailTitle')}
                    </Link>
                  </div>
                </div>

                {/* Items */}
                <div
                  style={{
                    background: 'var(--bg-page)',
                    borderRadius: 10,
                    padding: '10px 12px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                  }}
                >
                  {order.items.map((item) => (
                    <div key={item.id} style={{ fontSize: '0.94rem' }}>
                      <strong>
                        {item.quantity}× {pickText(item.nameSnapshotEn, item.nameSnapshotAm)}
                      </strong>{' '}
                      <span style={{ color: 'var(--text-secondary)' }}>
                        ({formatETB(item.priceSnapshot * item.quantity)})
                      </span>
                      {item.itemNote && (
                        <div style={{ fontSize: '0.82rem', color: 'var(--coffee-warm)', marginLeft: 16 }}>
                          • {t('staff.itemNote')}: {item.itemNote}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {/* Notes / Guest extra room */}
                {(order.generalNote || order.guestEnteredRoom) && (
                  <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: 4 }}>
                    {order.generalNote && (
                      <div>
                        <strong>{t('staff.generalNote')}:</strong> {order.generalNote}
                      </div>
                    )}
                    {order.guestEnteredRoom && (
                      <div>
                        <strong>{t('staff.guestEnteredRoom')}:</strong> {order.guestEnteredRoom}
                      </div>
                    )}
                  </div>
                )}

                {/* Status transition actions */}
                {nextStatuses.length > 0 && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
                      {t('staff.nextActionLabel')}:
                    </span>
                    {nextStatuses.map((ns) => (
                      <button
                        key={ns}
                        type="button"
                        className={`btn btn-sm ${
                          ns === 'Cancelled' ? 'btn-danger' : 'btn-primary'
                        }`}
                        onClick={() => handleStatusChange(order, ns)}
                      >
                        {t(`status.${ns}`)}
                      </button>
                    ))}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
