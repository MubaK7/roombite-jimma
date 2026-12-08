import React, { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { PrintableStickerModal, PrintStickerPayload } from '../../components/PrintableStickerModal';
import { QRCodeCard } from '../../components/QRCodeCard';
import { useI18n } from '../../i18n/I18nContext';
import { staffService } from '../../services/staffService';
import { storageAdapter } from '../../services/storageAdapter';
import { Hotel, QRLinkAuditEvent, Room, User } from '../../types/models';

export const StaffRoomsPage: React.FC = () => {
  const { user } = useOutletContext<{ user: User; hotel: Hotel }>();
  const { t } = useI18n();

  const [hotel, setHotel] = useState<Hotel | null>(null);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [auditLogs, setAuditLogs] = useState<QRLinkAuditEvent[]>([]);
  const [newRoomNumber, setNewRoomNumber] = useState('');
  const [roomError, setRoomError] = useState<string | null>(null);
  const [printPayload, setPrintPayload] = useState<PrintStickerPayload | null>(null);

  const loadRooms = useCallback(() => {
    const data = staffService.getRoomsAndQR(user);
    setHotel(data.hotel);
    setRooms(data.rooms);
    setAuditLogs(data.auditLogs);
  }, [user]);

  useEffect(() => {
    loadRooms();
    return storageAdapter.subscribe(loadRooms);
  }, [loadRooms]);

  const handleAddRoom = (e: React.FormEvent) => {
    e.preventDefault();
    setRoomError(null);
    const res = staffService.createRoom(user, newRoomNumber);
    if (!res.ok) {
      setRoomError(res.error);
      return;
    }
    setNewRoomNumber('');
    loadRooms();
  };

  if (!hotel) return null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="no-print">
        <h1 style={{ margin: '0 0 4px', fontSize: '1.3rem' }}>{t('staff.roomsTitle')}</h1>
        <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
          {t('staff.roomsSubtitle')}
        </p>
      </div>

      {/* Add Room Form */}
      <form
        onSubmit={handleAddRoom}
        className="card no-print"
        style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'flex-end' }}
      >
        <div style={{ flex: '1 1 220px' }}>
          <label htmlFor="new-room-number" className="form-label" style={{ display: 'block', marginBottom: 4 }}>
            {t('staff.addRoomPlaceholder')}
          </label>
          <input
            id="new-room-number"
            type="text"
            className="form-input"
            value={newRoomNumber}
            onChange={(e) => setNewRoomNumber(e.target.value)}
            placeholder="e.g. 306"
            required
          />
        </div>
        <button type="submit" className="btn btn-primary">
          <Plus size={16} />
          {t('staff.addRoomBtn')}
        </button>
        {roomError && (
          <div className="alert alert-danger" style={{ width: '100%' }}>
            {roomError}
          </div>
        )}
      </form>

      {/* Rooms & QR Cards */}
      <div className="grid-2 no-print">
        {rooms.map((room) => (
          <QRCodeCard
            key={room.id}
            hotel={hotel}
            room={room}
            onToggleActive={(roomId) => {
              staffService.toggleRoomActive(user, roomId);
              loadRooms();
            }}
            onRegenerate={(roomId) => {
              staffService.regenerateQRToken(user, roomId);
              loadRooms();
            }}
            onPrintSticker={(h, r, dataUrl, fullUrl) =>
              setPrintPayload({ hotel: h, room: r, qrDataUrl: dataUrl, fullUrl })
            }
          />
        ))}
      </div>

      {/* QR Audit Log */}
      {auditLogs.length > 0 && (
        <section className="card no-print">
          <h2 style={{ margin: '0 0 10px', fontSize: '1.05rem' }}>{t('staff.auditLogTitle')}</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.86rem' }}>
            {auditLogs.slice(0, 10).map((log) => {
              const room = rooms.find((r) => r.id === log.roomId);
              return (
                <div
                  key={log.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 8,
                    paddingBottom: 6,
                    borderBottom: '1px solid var(--border-light)',
                  }}
                >
                  <div>
                    <strong>{log.action.toUpperCase()}</strong> · {t('common.room')}{' '}
                    {room?.roomNumber || log.roomId} · <code>{log.newToken || log.oldToken}</code>
                  </div>
                  <div style={{ color: 'var(--text-muted)' }}>
                    {log.changedBy} · {new Date(log.changedAt).toLocaleString()}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <PrintableStickerModal payload={printPayload} onClose={() => setPrintPayload(null)} />
    </div>
  );
};
