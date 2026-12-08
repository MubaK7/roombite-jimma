import React from 'react';
import { Printer, X } from 'lucide-react';
import { Hotel, Room } from '../types/models';
import { useI18n } from '../i18n/I18nContext';

export interface PrintStickerPayload {
  hotel: Hotel;
  room: Room;
  qrDataUrl: string;
  fullUrl: string;
}

interface PrintableStickerModalProps {
  payload: PrintStickerPayload | null;
  onClose: () => void;
}

export const PrintableStickerModal: React.FC<PrintableStickerModalProps> = ({
  payload,
  onClose,
}) => {
  const { t } = useI18n();
  if (!payload) return null;

  const { hotel, room, qrDataUrl } = payload;

  return (
    <>
      {/* Modal preview on screen */}
      <div className="modal-backdrop no-print" role="dialog" aria-modal="true">
        <div className="modal-panel">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 14,
            }}
          >
            <h3 style={{ margin: 0 }}>{t('staff.printQrBtn')}</h3>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onClose}
              aria-label={t('common.close')}
            >
              <X size={16} />
            </button>
          </div>

          <div
            style={{
              border: '3px solid #1E6F4E',
              borderRadius: 18,
              padding: 24,
              textAlign: 'center',
              background: '#fff',
              color: '#1F1915',
            }}
          >
            <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#8C4F2B', marginBottom: 4 }}>
              RoomBite Jimma {hotel.isDemo ? `· ${t('demoBadge')}` : ''}
            </div>
            <div style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: 4, color: '#1F1915' }}>
              {hotel.name}
            </div>
            <div
              style={{
                fontSize: '1.75rem',
                fontWeight: 800,
                color: '#1E6F4E',
                marginBottom: 12,
              }}
            >
              Room {room.roomNumber} / ክፍል {room.roomNumber}
            </div>
            <img
              src={qrDataUrl}
              alt={`Room ${room.roomNumber} QR`}
              style={{ width: 220, height: 220, display: 'block', margin: '0 auto 14px' }}
            />
            <p style={{ margin: '0 0 6px', fontWeight: 700, fontSize: '0.98rem', color: '#1F1915' }}>
              {t('staff.printInstructionEn', { room: room.roomNumber })}
            </p>
            <p style={{ margin: '0 0 10px', fontWeight: 600, fontSize: '0.95rem', color: '#5E5248' }}>
              {t('staff.printInstructionAm', { room: room.roomNumber })}
            </p>
            <div style={{ fontSize: '0.78rem', color: '#5E5248' }}>
              <code>/order/{hotel.slug}/{room.roomCode}</code>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 16 }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              {t('common.close')}
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => window.print()}
            >
              <Printer size={16} />
              {t('staff.printQrBtn')}
            </button>
          </div>
        </div>
      </div>

      {/* Dedicated print-only sticker sheet */}
      <div className="print-only-sticker" style={{ padding: 32, textAlign: 'center' }}>
        <div
          style={{
            border: '4px solid #1E6F4E',
            borderRadius: 20,
            padding: 32,
            maxWidth: 420,
            margin: '0 auto',
          }}
        >
          <div style={{ fontSize: 13, fontWeight: 700, color: '#8C4F2B', marginBottom: 6 }}>
            RoomBite Jimma {hotel.isDemo ? '· DEMO' : ''}
          </div>
          <div style={{ fontSize: 22, fontWeight: 800, marginBottom: 6 }}>{hotel.name}</div>
          <div style={{ fontSize: 30, fontWeight: 800, color: '#1E6F4E', marginBottom: 16 }}>
            Room {room.roomNumber} · ክፍል {room.roomNumber}
          </div>
          <img
            src={qrDataUrl}
            alt={`Room ${room.roomNumber} QR`}
            style={{ width: 250, height: 250, display: 'block', margin: '0 auto 18px' }}
          />
          <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 6 }}>
            Scan to order food & drinks to Room {room.roomNumber}
          </div>
          <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 12 }}>
            ወደ ክፍል {room.roomNumber} ምግብ እና መጠጥ ለማዘዝ ይህን QR ኮድ ይቃኙ
          </div>
          <div style={{ fontSize: 12, color: '#5E5248' }}>
            /order/{hotel.slug}/{room.roomCode} · {room.qrToken}
          </div>
        </div>
      </div>
    </>
  );
};
