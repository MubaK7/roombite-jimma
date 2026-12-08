import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Download, Printer, RefreshCw, ExternalLink, ShieldCheck } from 'lucide-react';
import { Hotel, Room } from '../types/models';
import { useI18n } from '../i18n/I18nContext';

interface QRCodeCardProps {
  hotel: Hotel;
  room: Room;
  onToggleActive?: (roomId: string) => void;
  onRegenerate?: (roomId: string) => void;
  onPrintSticker?: (hotel: Hotel, room: Room, dataUrl: string, fullUrl: string) => void;
}

export const QRCodeCard: React.FC<QRCodeCardProps> = ({
  hotel,
  room,
  onToggleActive,
  onRegenerate,
  onPrintSticker,
}) => {
  const { t, pickText } = useI18n();
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  const relativePath = `/order/${hotel.slug}/${room.roomCode}`;
  const fullUrl =
    typeof window !== 'undefined' ? `${window.location.origin}${relativePath}` : relativePath;

  useEffect(() => {
    let mounted = true;
    QRCode.toDataURL(fullUrl, {
      width: 320,
      margin: 2,
      color: {
        dark: '#1F1915',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (mounted) setQrDataUrl(url);
      })
      .catch(() => {
        if (mounted) setQrDataUrl('');
      });
    return () => {
      mounted = false;
    };
  }, [fullUrl, room.qrToken]);

  const handleDownloadPng = async () => {
    if (!qrDataUrl) return;
    // Render a labeled PNG canvas with hotel name, room number, and QR code so the downloaded file is self-verifying
    const canvas = document.createElement('canvas');
    canvas.width = 480;
    canvas.height = 580;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#1E6F4E';
    ctx.lineWidth = 6;
    ctx.strokeRect(12, 12, canvas.width - 24, canvas.height - 24);

    ctx.fillStyle = '#1F1915';
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(hotel.name, canvas.width / 2, 58);

    ctx.fillStyle = '#1E6F4E';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText(`Room ${room.roomNumber}`, canvas.width / 2, 98);

    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 90, 120, 300, 300);

      ctx.fillStyle = '#1F1915';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText(`Scan to order food & drinks to Room ${room.roomNumber}`, canvas.width / 2, 458);

      ctx.fillStyle = '#5E5248';
      ctx.font = '13px monospace';
      ctx.fillText(relativePath, canvas.width / 2, 495);

      ctx.font = '12px monospace';
      ctx.fillText(`Token: ${room.qrToken}`, canvas.width / 2, 522);

      const link = document.createElement('a');
      link.download = `roombite-${hotel.slug}-${room.roomCode}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    };
    img.src = qrDataUrl;
  };

  const handleRegenerateClick = () => {
    if (!onRegenerate) return;
    if (window.confirm(t('staff.regenerateConfirm', { room: room.roomNumber }))) {
      onRegenerate(room.id);
    }
  };

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
        <div>
          <div style={{ fontWeight: 800, fontSize: '1.15rem' }}>
            {t('common.room')} {room.roomNumber}
          </div>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            {pickText(hotel.name, hotel.nameAm)}
          </div>
        </div>
        <span
          className="badge"
          style={{
            background: room.isActive ? 'var(--brand-green-soft)' : 'var(--danger-bg)',
            color: room.isActive ? 'var(--brand-green)' : 'var(--danger)',
          }}
        >
          {room.isActive ? t('common.active') : t('common.inactive')}
        </span>
      </div>

      <div
        style={{
          display: 'flex',
          gap: 14,
          alignItems: 'center',
          flexWrap: 'wrap',
          background: 'var(--bg-page)',
          borderRadius: 12,
          padding: 12,
          border: '1px solid var(--border-light)',
        }}
      >
        {qrDataUrl ? (
          <img
            src={qrDataUrl}
            alt={`QR code for ${hotel.name} Room ${room.roomNumber}`}
            style={{
              width: 124,
              height: 124,
              borderRadius: 8,
              background: '#fff',
              padding: 4,
              border: '1px solid var(--border-light)',
              opacity: room.isActive ? 1 : 0.45,
            }}
          />
        ) : (
          <div style={{ width: 124, height: 124, background: '#eee', borderRadius: 8 }} />
        )}

        <div style={{ flex: 1, minWidth: 180, fontSize: '0.84rem' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              fontWeight: 700,
              color: 'var(--brand-green)',
              marginBottom: 6,
            }}
          >
            <ShieldCheck size={15} />
            {t('staff.verifyCardTitle')}
          </div>
          <div style={{ marginBottom: 4 }}>
            <strong>{t('common.hotel')}:</strong> {hotel.name}
          </div>
          <div style={{ marginBottom: 4 }}>
            <strong>{t('common.room')}:</strong> {room.roomNumber}
          </div>
          <div style={{ marginBottom: 4, overflowWrap: 'anywhere' }}>
            <strong>{t('staff.qrUrlLabel')}:</strong>{' '}
            <a href={relativePath} target="_blank" rel="noreferrer">
              {relativePath} <ExternalLink size={12} style={{ verticalAlign: 'middle' }} />
            </a>
          </div>
          <div style={{ color: 'var(--text-muted)', overflowWrap: 'anywhere', fontSize: '0.78rem' }}>
            <strong>{t('staff.qrTokenLabel')}:</strong> <code>{room.qrToken}</code>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={handleDownloadPng}
          disabled={!qrDataUrl}
        >
          <Download size={15} />
          {t('staff.downloadQrBtn')}
        </button>

        {onPrintSticker && (
          <button
            type="button"
            className="btn btn-outline-green btn-sm"
            onClick={() => onPrintSticker(hotel, room, qrDataUrl, fullUrl)}
            disabled={!qrDataUrl}
          >
            <Printer size={15} />
            {t('staff.printQrBtn')}
          </button>
        )}

        {onRegenerate && (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleRegenerateClick}
          >
            <RefreshCw size={15} />
            {t('staff.regenerateQrBtn')}
          </button>
        )}

        {onToggleActive && (
          <button
            type="button"
            className={`btn btn-sm ${room.isActive ? 'btn-danger' : 'btn-primary'}`}
            onClick={() => onToggleActive(room.id)}
          >
            {room.isActive ? t('staff.deactivateRoomBtn') : t('staff.activateRoomBtn')}
          </button>
        )}
      </div>
    </div>
  );
};
