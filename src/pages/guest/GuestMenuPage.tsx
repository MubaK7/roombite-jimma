import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageSquarePlus, ShoppingBag, UtensilsCrossed } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import { useGuestOrder } from './GuestLayout';

export const GuestMenuPage: React.FC = () => {
  const { t, pickText, formatETB } = useI18n();
  const {
    hotel,
    room,
    categories,
    menuItems,
    cart,
    addToCart,
    updateQuantity,
    updateItemNote,
  } = useGuestOrder();

  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('ALL');
  const [openNoteForId, setOpenNoteForId] = useState<string | null>(null);

  const visibleCategories = useMemo(() => {
    if (selectedCategoryId === 'ALL') return categories;
    return categories.filter((c) => c.id === selectedCategoryId);
  }, [categories, selectedCategoryId]);

  const cartSummary = useMemo(() => {
    let totalCount = 0;
    let totalETB = 0;
    for (const ci of cart.items) {
      const found = menuItems.find((m) => m.id === ci.menuItemId);
      if (found) {
        totalCount += ci.quantity;
        totalETB += found.priceETB * ci.quantity;
      }
    }
    return { totalCount, totalETB };
  }, [cart.items, menuItems]);

  if (menuItems.length === 0) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: 28 }}>
        <UtensilsCrossed size={38} color="var(--text-muted)" style={{ marginBottom: 10 }} />
        <h2 style={{ margin: '0 0 8px', fontSize: '1.2rem' }}>{t('guest.emptyMenuTitle')}</h2>
        <p style={{ margin: 0, color: 'var(--text-secondary)' }}>{t('guest.emptyMenuDesc')}</p>
      </div>
    );
  }

  return (
    <div>
      {/* Category Pills */}
      <nav className="category-tabs" aria-label="Menu categories">
        <button
          type="button"
          className={`category-pill ${selectedCategoryId === 'ALL' ? 'active' : ''}`}
          onClick={() => setSelectedCategoryId('ALL')}
        >
          {t('guest.allCategories')}
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            className={`category-pill ${selectedCategoryId === cat.id ? 'active' : ''}`}
            onClick={() => setSelectedCategoryId(cat.id)}
          >
            {pickText(cat.nameEn, cat.nameAm)}
          </button>
        ))}
      </nav>

      {/* Menu Sections */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20, marginTop: 8 }}>
        {visibleCategories.map((cat) => {
          const catItems = menuItems.filter((m) => m.categoryId === cat.id);
          return (
            <section key={cat.id} aria-labelledby={`cat-heading-${cat.id}`}>
              <h2
                id={`cat-heading-${cat.id}`}
                style={{
                  margin: '0 0 10px',
                  fontSize: '1.05rem',
                  color: 'var(--text-secondary)',
                  fontWeight: 800,
                }}
              >
                {pickText(cat.nameEn, cat.nameAm)}
              </h2>

              {catItems.length === 0 ? (
                <div className="card" style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                  {t('guest.noCategoryItems')}
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {catItems.map((item) => {
                    const cartItem = cart.items.find((ci) => ci.menuItemId === item.id);
                    const qty = cartItem?.quantity ?? 0;
                    const noteOpen = openNoteForId === item.id;

                    return (
                      <article
                        key={item.id}
                        className="card"
                        style={{
                          opacity: item.isAvailable ? 1 : 0.65,
                          background: item.isAvailable ? 'var(--bg-surface)' : 'var(--bg-unavailable)',
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 12,
                          }}
                        >
                          <div style={{ flex: 1 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                              <h3 style={{ margin: 0, fontSize: '1.02rem', fontWeight: 700 }}>
                                {pickText(item.nameEn, item.nameAm)}
                              </h3>
                              {!item.isAvailable && (
                                <span
                                  className="badge"
                                  style={{
                                    background: 'var(--badge-unavail-bg)',
                                    color: 'var(--badge-unavail-text)',
                                  }}
                                >
                                  {t('common.unavailable')}
                                </span>
                              )}
                            </div>
                            <p
                              style={{
                                margin: '4px 0 8px',
                                fontSize: '0.88rem',
                                color: 'var(--text-secondary)',
                              }}
                            >
                              {pickText(item.descriptionEn, item.descriptionAm)}
                            </p>
                            <div style={{ fontWeight: 800, color: 'var(--text-primary)' }}>
                              {formatETB(item.priceETB)}
                            </div>
                          </div>

                          <div style={{ flexShrink: 0 }}>
                            {!item.isAvailable ? (
                              <button type="button" className="btn btn-secondary btn-sm" disabled>
                                {t('common.unavailable')}
                              </button>
                            ) : qty === 0 ? (
                              <button
                                type="button"
                                className="btn btn-outline-green"
                                onClick={() => addToCart(item.id)}
                                aria-label={`${t('guest.add')} ${pickText(item.nameEn, item.nameAm)}`}
                              >
                                {t('guest.add')}
                              </button>
                            ) : (
                              <div className="qty-stepper" aria-label="Quantity">
                                <button
                                  type="button"
                                  className="qty-btn"
                                  onClick={() => updateQuantity(item.id, qty - 1)}
                                  aria-label="Decrease quantity"
                                >
                                  −
                                </button>
                                <span className="qty-val">{qty}</span>
                                <button
                                  type="button"
                                  className="qty-btn"
                                  onClick={() => updateQuantity(item.id, qty + 1)}
                                  disabled={qty >= 20}
                                  aria-label="Increase quantity"
                                >
                                  +
                                </button>
                              </div>
                            )}
                          </div>
                        </div>

                        {qty > 0 && item.isAvailable && (
                          <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px dashed var(--border-light)' }}>
                            {!noteOpen && !cartItem?.itemNote ? (
                              <button
                                type="button"
                                onClick={() => setOpenNoteForId(item.id)}
                                style={{
                                  background: 'none',
                                  border: 'none',
                                  color: 'var(--brand-green)',
                                  fontWeight: 700,
                                  fontSize: '0.84rem',
                                  cursor: 'pointer',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 6,
                                  padding: '4px 0',
                                }}
                              >
                                <MessageSquarePlus size={14} />
                                {t('guest.addNoteBtn')}
                              </button>
                            ) : (
                              <div>
                                <label
                                  htmlFor={`note-${item.id}`}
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
                                  id={`note-${item.id}`}
                                  type="text"
                                  className="form-input"
                                  style={{ minHeight: 40, fontSize: '0.9rem' }}
                                  value={cartItem?.itemNote || ''}
                                  maxLength={200}
                                  placeholder={t('guest.itemNotePlaceholder')}
                                  onChange={(e) => updateItemNote(item.id, e.target.value)}
                                />
                              </div>
                            )}
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* Sticky Bottom Cart Bar */}
      {cartSummary.totalCount > 0 && (
        <div className="sticky-cart-bar">
          <div className="sticky-cart-inner">
            <Link
              to={`/order/${hotel.slug}/${room.roomCode}/cart`}
              className="btn btn-primary"
              style={{
                width: '100%',
                justifyContent: 'space-between',
                padding: '12px 18px',
                fontSize: '1rem',
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <ShoppingBag size={18} />
                <span>
                  {cartSummary.totalCount === 1
                    ? t('guest.itemsCountSingular')
                    : t('guest.itemsCountPlural', { count: cartSummary.totalCount })}
                </span>
              </span>
              <span>
                {t('guest.viewCart')} · {formatETB(cartSummary.totalETB)}
              </span>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};
