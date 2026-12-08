import React, { useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Banknote, Lock, RefreshCw } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import { guestService } from '../../services/guestService';
import { generateId } from '../../services/idUtils';
import { useGuestOrder } from './GuestLayout';

export const GuestCheckoutPage: React.FC = () => {
  const { lang, t, pickText, formatETB } = useI18n();
  const navigate = useNavigate();
  const {
    hotel,
    room,
    menuItems,
    cart,
    setGeneralNote,
    setGuestEnteredRoom,
    removeFromCart,
    refreshMenu,
  } = useGuestOrder();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [priceUpdatedNotice, setPriceUpdatedNotice] = useState<number | null>(null);
  const [simulateError, setSimulateError] = useState(false);
  const clientRequestIdRef = useRef<string>(generateId('req'));

  const resolvedRows = useMemo(
    () =>
      cart.items
        .map((ci) => ({
          cartItem: ci,
          menuItem: menuItems.find((m) => m.id === ci.menuItemId),
        }))
        .filter((row) => Boolean(row.menuItem)),
    [cart.items, menuItems]
  );

  const unavailableRows = resolvedRows.filter((r) => !r.menuItem!.isAvailable);
  const totalETB = resolvedRows.reduce(
    (sum, r) => sum + (r.menuItem!.isAvailable ? r.menuItem!.priceETB * r.cartItem.quantity : 0),
    0
  );

  const menuPath = `/order/${hotel.slug}/${room.roomCode}`;
  const cartPath = `${menuPath}/cart`;

  const canSubmit =
    !isSubmitting && resolvedRows.length > 0 && unavailableRows.length === 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;

    setIsSubmitting(true);
    setErrorMsg(null);
    setPriceUpdatedNotice(null);

    const result = guestService.submitOrder({
      hotelSlug: hotel.slug,
      roomCode: room.roomCode,
      items: cart.items,
      guestEnteredRoom: cart.guestEnteredRoom,
      generalNote: cart.generalNote,
      language: lang,
      expectedTotalETB: totalETB,
      clientRequestId: clientRequestIdRef.current,
      simulateError,
    });

    if (result.ok) {
      navigate(`${menuPath}/confirmation/${result.order.orderNumber}`, {
        replace: true,
      });
      return;
    }

    setIsSubmitting(false);

    if (result.errorCode === 'PRICE_CHANGED' && typeof result.updatedTotalETB === 'number') {
      refreshMenu();
      setPriceUpdatedNotice(result.updatedTotalETB);
      clientRequestIdRef.current = generateId('req');
      return;
    }

    if (result.errorCode === 'UNAVAILABLE_ITEMS') {
      refreshMenu();
      setErrorMsg(t('guest.unavailableInCartDesc'));
      clientRequestIdRef.current = generateId('req');
      return;
    }

    if (result.errorCode === 'EMPTY_CART') {
      setErrorMsg(t('guest.emptyCartError'));
      return;
    }

    if (result.errorCode === 'SIMULATED_NETWORK_ERROR') {
      setErrorMsg(t('guest.submitErrorDesc'));
      return;
    }

    setErrorMsg(t('guest.submitErrorDesc'));
  };

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Link to={cartPath} className="btn btn-secondary btn-sm">
          <ArrowLeft size={16} />
          {t('guest.cartTitle')}
        </Link>
        <h2 style={{ margin: 0, fontSize: '1.15rem' }}>{t('guest.checkoutTitle')}</h2>
      </div>

      {/* Empty cart warning */}
      {resolvedRows.length === 0 && (
        <div className="alert alert-warning">
          <strong>{t('guest.emptyCartTitle')}</strong>
          <div style={{ marginTop: 4 }}>{t('guest.emptyCartError')}</div>
          <div style={{ marginTop: 10 }}>
            <Link to={menuPath} className="btn btn-outline-green btn-sm">
              {t('guest.browseMenu')}
            </Link>
          </div>
        </div>
      )}

      {/* Unavailable item warning */}
      {unavailableRows.length > 0 && (
        <div className="alert alert-warning">
          <strong>{t('guest.unavailableInCartTitle')}</strong>
          <div style={{ marginTop: 4 }}>{t('guest.unavailableInCartDesc')}</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
            {unavailableRows.map(({ menuItem }) => (
              <button
                key={menuItem!.id}
                type="button"
                className="btn btn-danger btn-sm"
                onClick={() => removeFromCart(menuItem!.id)}
              >
                {t('guest.removeItem')}: {pickText(menuItem!.nameEn, menuItem!.nameAm)}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Price changed notice */}
      {priceUpdatedNotice !== null && (
        <div className="alert alert-info">
          {t('guest.priceChangedNotice', { total: priceUpdatedNotice })}
        </div>
      )}

      {/* Submission error with retry */}
      {errorMsg && (
        <div className="alert alert-danger" role="alert">
          <strong>{t('guest.submitErrorTitle')}</strong>
          <div style={{ marginTop: 4 }}>{errorMsg}</div>
          <div style={{ marginTop: 10, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setSimulateError(false);
                setErrorMsg(null);
              }}
            >
              <RefreshCw size={14} />
              {t('common.retry')}
            </button>
          </div>
        </div>
      )}

      {/* QR-Linked Room Source of Truth */}
      <div
        className="card"
        style={{
          background: 'var(--brand-green-soft)',
          borderColor: 'var(--brand-green-border)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, color: 'var(--brand-green-ink)' }}>
          <Lock size={16} />
          {t('guest.deliveryLocationTitle')}
        </div>
        <div style={{ fontSize: '1.15rem', fontWeight: 800, marginTop: 6 }}>
          {pickText(hotel.name, hotel.nameAm)} · {t('common.room')} {room.roomNumber}
        </div>
        <div style={{ fontSize: '0.84rem', color: 'var(--brand-green-ink-sub)', marginTop: 4 }}>
          {t('guest.deliveryLocationHelper')}
        </div>
      </div>

      {/* Order Summary */}
      {resolvedRows.length > 0 && (
        <div className="card">
          <h3 style={{ margin: '0 0 10px', fontSize: '1rem' }}>{t('guest.orderSummary')}</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {resolvedRows.map(({ cartItem, menuItem }) => {
              const item = menuItem!;
              return (
                <div
                  key={item.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    gap: 8,
                    paddingBottom: 8,
                    borderBottom: '1px solid var(--border-light)',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700 }}>
                      {cartItem.quantity}× {pickText(item.nameEn, item.nameAm)}
                    </div>
                    {cartItem.itemNote && (
                      <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                        {t('staff.itemNote')}: {cartItem.itemNote}
                      </div>
                    )}
                  </div>
                  <div style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>
                    {formatETB(item.priceETB * cartItem.quantity)}
                  </div>
                </div>
              );
            })}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontWeight: 800,
                fontSize: '1.1rem',
                paddingTop: 4,
              }}
            >
              <span>{t('common.total')}</span>
              <span>{formatETB(totalETB)}</span>
            </div>
          </div>
        </div>
      )}

      {/* Optional Room & General Notes */}
      <div className="card">
        <div className="form-group">
          <label htmlFor="guest-entered-room" className="form-label">
            {t('guest.optionalRoomLabel')}
          </label>
          <input
            id="guest-entered-room"
            type="text"
            className="form-input"
            maxLength={30}
            value={cart.guestEnteredRoom}
            onChange={(e) => setGuestEnteredRoom(e.target.value)}
            placeholder={t('guest.optionalRoomPlaceholder')}
          />
          <span className="form-hint">
            {t('guest.optionalRoomHint', { room: room.roomNumber })}
          </span>
        </div>

        <div className="form-group" style={{ marginBottom: 0 }}>
          <label htmlFor="general-note" className="form-label">
            {t('guest.generalNoteLabel')}
          </label>
          <textarea
            id="general-note"
            className="form-textarea"
            maxLength={300}
            value={cart.generalNote}
            onChange={(e) => setGeneralNote(e.target.value)}
            placeholder={t('guest.generalNotePlaceholder')}
          />
        </div>
      </div>

      {/* Payment Method: Pay at the hotel ONLY */}
      <div className="card">
        <div style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 6 }}>
          {t('guest.paymentMethodLabel')}
        </div>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
          <Banknote size={22} color="var(--brand-green)" style={{ marginTop: 2, flexShrink: 0 }} />
          <div>
            <div style={{ fontWeight: 800, fontSize: '1.02rem' }}>{t('guest.payAtHotel')}</div>
            <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
              {t('guest.payAtHotelDesc')}
            </div>
          </div>
        </div>
      </div>

      {/* Optional prototype toggle to demonstrate error + retry without losing cart */}
      <label
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 8,
          fontSize: '0.82rem',
          color: 'var(--text-muted)',
          cursor: 'pointer',
        }}
      >
        <input
          type="checkbox"
          checked={simulateError}
          onChange={(e) => setSimulateError(e.target.checked)}
        />
        {t('guest.simulateErrorLabel')}
      </label>

      <button type="submit" className="btn btn-primary" disabled={!canSubmit} style={{ width: '100%' }}>
        {isSubmitting
          ? t('guest.placingOrder')
          : t('guest.placeOrderBtn', { total: totalETB.toLocaleString('en-US') })}
      </button>
    </form>
  );
};
