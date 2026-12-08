import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ShoppingBag, Trash2 } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import { useGuestOrder } from './GuestLayout';

export const GuestCartPage: React.FC = () => {
  const { t, pickText, formatETB } = useI18n();
  const {
    hotel,
    room,
    menuItems,
    cart,
    updateQuantity,
    updateItemNote,
    removeFromCart,
  } = useGuestOrder();

  const resolvedRows = cart.items
    .map((ci) => ({
      cartItem: ci,
      menuItem: menuItems.find((m) => m.id === ci.menuItemId),
    }))
    .filter((row) => Boolean(row.menuItem));

  const hasUnavailable = resolvedRows.some((r) => !r.menuItem!.isAvailable);
  const totalETB = resolvedRows.reduce(
    (sum, r) => sum + (r.menuItem!.isAvailable ? r.menuItem!.priceETB * r.cartItem.quantity : 0),
    0
  );

  const menuPath = `/order/${hotel.slug}/${room.roomCode}`;
  const checkoutPath = `${menuPath}/checkout`;

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
        <Link to={menuPath} className="btn btn-secondary btn-sm">
          <ArrowLeft size={16} />
          {t('guest.backToMenu')}
        </Link>
        <h2 style={{ margin: 0, fontSize: '1.15rem' }}>{t('guest.cartTitle')}</h2>
      </div>

      {resolvedRows.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 28 }}>
          <ShoppingBag size={40} color="var(--text-muted)" style={{ marginBottom: 10 }} />
          <h3 style={{ margin: '0 0 8px' }}>{t('guest.emptyCartTitle')}</h3>
          <p style={{ margin: '0 0 18px', color: 'var(--text-secondary)' }}>
            {t('guest.emptyCartDesc')}
          </p>
          <Link to={menuPath} className="btn btn-primary">
            {t('guest.browseMenu')}
          </Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {hasUnavailable && (
            <div className="alert alert-warning">
              <strong>{t('guest.unavailableInCartTitle')}</strong>
              <div style={{ marginTop: 4 }}>{t('guest.unavailableInCartDesc')}</div>
            </div>
          )}

          {resolvedRows.map(({ cartItem, menuItem }) => {
            const item = menuItem!;
            return (
              <div
                key={item.id}
                className="card"
                style={{
                  borderColor: item.isAvailable ? 'var(--border-light)' : 'var(--amber-border)',
                  background: item.isAvailable ? 'var(--bg-surface)' : 'var(--bg-unavailable-cart)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '1.02rem' }}>
                      {pickText(item.nameEn, item.nameAm)}
                    </div>
                    <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                      {formatETB(item.priceETB)} × {cartItem.quantity} ={' '}
                      <strong>{formatETB(item.priceETB * cartItem.quantity)}</strong>
                    </div>
                    {!item.isAvailable && (
                      <div style={{ marginTop: 6 }}>
                        <span className="badge badge-status-New">{t('common.unavailable')}</span>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => removeFromCart(item.id)}
                    aria-label={`${t('guest.removeItem')} ${pickText(item.nameEn, item.nameAm)}`}
                  >
                    <Trash2 size={15} />
                    {t('guest.removeItem')}
                  </button>
                </div>

                {item.isAvailable && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      marginTop: 12,
                      flexWrap: 'wrap',
                    }}
                  >
                    <div className="qty-stepper">
                      <button
                        type="button"
                        className="qty-btn"
                        onClick={() => updateQuantity(item.id, cartItem.quantity - 1)}
                        aria-label="Decrease quantity"
                      >
                        −
                      </button>
                      <span className="qty-val">{cartItem.quantity}</span>
                      <button
                        type="button"
                        className="qty-btn"
                        onClick={() => updateQuantity(item.id, cartItem.quantity + 1)}
                        disabled={cartItem.quantity >= 20}
                        aria-label="Increase quantity"
                      >
                        +
                      </button>
                    </div>
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      {t('guest.maxQtyHint')}
                    </span>
                  </div>
                )}

                <div style={{ marginTop: 10 }}>
                  <label
                    htmlFor={`cart-note-${item.id}`}
                    style={{
                      display: 'block',
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      marginBottom: 4,
                      color: 'var(--text-secondary)',
                    }}
                  >
                    {t('staff.itemNote')}
                  </label>
                  <input
                    id={`cart-note-${item.id}`}
                    type="text"
                    className="form-input"
                    style={{ minHeight: 40, fontSize: '0.9rem' }}
                    value={cartItem.itemNote}
                    maxLength={200}
                    placeholder={t('guest.itemNotePlaceholder')}
                    onChange={(e) => updateItemNote(item.id, e.target.value)}
                  />
                </div>
              </div>
            );
          })}

          <div className="card" style={{ background: 'var(--bg-subtle)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: '1.1rem' }}>
              <span>{t('common.total')}</span>
              <span>{formatETB(totalETB)}</span>
            </div>
          </div>

          {hasUnavailable ? (
            <button type="button" className="btn btn-primary" disabled style={{ width: '100%' }}>
              {t('guest.proceedCheckout')}
            </button>
          ) : (
            <Link to={checkoutPath} className="btn btn-primary" style={{ width: '100%' }}>
              {t('guest.proceedCheckout')} · {formatETB(totalETB)}
            </Link>
          )}
        </div>
      )}
    </div>
  );
};
