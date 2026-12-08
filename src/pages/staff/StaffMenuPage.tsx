import React, { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Edit2, FolderPlus, Plus, X } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import { staffService } from '../../services/staffService';
import { storageAdapter } from '../../services/storageAdapter';
import { Hotel, MenuCategory, MenuItem, User } from '../../types/models';

export const StaffMenuPage: React.FC = () => {
  const { user, hotel } = useOutletContext<{ user: User; hotel: Hotel }>();
  const { t, pickText, formatETB } = useI18n();

  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);

  // Category modal state
  const [showCatModal, setShowCatModal] = useState(false);
  const [catNameEn, setCatNameEn] = useState('');
  const [catNameAm, setCatNameAm] = useState('');

  // Item modal state
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [showItemModal, setShowItemModal] = useState(false);
  const [itemCatId, setItemCatId] = useState('');
  const [itemNameEn, setItemNameEn] = useState('');
  const [itemNameAm, setItemNameAm] = useState('');
  const [itemDescEn, setItemDescEn] = useState('');
  const [itemDescAm, setItemDescAm] = useState('');
  const [itemPrice, setItemPrice] = useState('120');
  const [itemAvailable, setItemAvailable] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);

  const loadMenu = useCallback(() => {
    const res = staffService.getMenu(user);
    setCategories(res.categories);
    setItems(res.items);
  }, [user]);

  useEffect(() => {
    loadMenu();
    return storageAdapter.subscribe(loadMenu);
  }, [loadMenu]);

  const openNewItemModal = () => {
    setEditingItem(null);
    setItemCatId(categories[0]?.id || '');
    setItemNameEn('');
    setItemNameAm('');
    setItemDescEn('');
    setItemDescAm('');
    setItemPrice('120');
    setItemAvailable(true);
    setFormError(null);
    setShowItemModal(true);
  };

  const openEditItemModal = (item: MenuItem) => {
    setEditingItem(item);
    setItemCatId(item.categoryId);
    setItemNameEn(item.nameEn);
    setItemNameAm(item.nameAm);
    setItemDescEn(item.descriptionEn);
    setItemDescAm(item.descriptionAm);
    setItemPrice(String(item.priceETB));
    setItemAvailable(item.isAvailable);
    setFormError(null);
    setShowItemModal(true);
  };

  const handleSaveItem = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const res = staffService.saveMenuItem(user, {
      id: editingItem?.id,
      categoryId: itemCatId,
      nameEn: itemNameEn,
      nameAm: itemNameAm,
      descriptionEn: itemDescEn,
      descriptionAm: itemDescAm,
      priceETB: Number(itemPrice),
      isAvailable: itemAvailable,
    });
    if (!res.ok) {
      setFormError(res.error);
      return;
    }
    setShowItemModal(false);
    loadMenu();
  };

  const handleSaveCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const res = staffService.createCategory(user, catNameEn, catNameAm);
    if (res.ok) {
      setCatNameEn('');
      setCatNameAm('');
      setShowCatModal(false);
      loadMenu();
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div>
          <h1 style={{ margin: '0 0 4px', fontSize: '1.3rem' }}>{t('staff.menuTitle')}</h1>
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            {t('staff.menuSubtitle', { hotel: pickText(hotel.name, hotel.nameAm) })}
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setShowCatModal(true)}
          >
            <FolderPlus size={16} />
            {t('staff.addCategoryBtn')}
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={openNewItemModal}
            disabled={categories.length === 0}
          >
            <Plus size={16} />
            {t('staff.addItemBtn')}
          </button>
        </div>
      </div>

      {categories.map((cat) => {
        const catItems = items.filter((i) => i.categoryId === cat.id);
        return (
          <section key={cat.id} className="card">
            <h2 style={{ margin: '0 0 12px', fontSize: '1.08rem' }}>
              {cat.nameEn} / {cat.nameAm} ({catItems.length})
            </h2>

            {catItems.length === 0 ? (
              <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                {t('guest.noCategoryItems')}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {catItems.map((item) => (
                  <div
                    key={item.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 10,
                      padding: 12,
                      borderRadius: 12,
                      border: '1px solid var(--border-light)',
                      background: item.isAvailable ? 'var(--bg-page)' : 'var(--bg-unavailable)',
                      opacity: item.isAvailable ? 1 : 0.72,
                    }}
                  >
                    <div style={{ flex: '1 1 260px' }}>
                      <div style={{ fontWeight: 800 }}>
                        {item.nameEn} · <span style={{ color: 'var(--text-secondary)' }}>{item.nameAm}</span>
                      </div>
                      <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                        {pickText(item.descriptionEn, item.descriptionAm)}
                      </div>
                      <div style={{ fontWeight: 800, marginTop: 4 }}>{formatETB(item.priceETB)}</div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <button
                        type="button"
                        className={`btn btn-sm ${
                          item.isAvailable ? 'btn-outline-green' : 'btn-secondary'
                        }`}
                        onClick={() => {
                          staffService.toggleMenuItemAvailability(user, item.id);
                          loadMenu();
                        }}
                      >
                        {item.isAvailable ? t('common.available') : t('common.unavailable')}
                      </button>

                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => openEditItemModal(item)}
                      >
                        <Edit2 size={14} />
                        {t('common.edit')}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        );
      })}

      {/* Add Category Modal */}
      {showCatModal && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ margin: 0 }}>{t('staff.addCategoryBtn')}</h3>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowCatModal(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSaveCategory}>
              <div className="form-group">
                <label className="form-label">{t('staff.categoryNameEn')}</label>
                <input
                  type="text"
                  className="form-input"
                  value={catNameEn}
                  onChange={(e) => setCatNameEn(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">{t('staff.categoryNameAm')}</label>
                <input
                  type="text"
                  className="form-input"
                  value={catNameAm}
                  onChange={(e) => setCatNameAm(e.target.value)}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowCatModal(false)}>
                  {t('common.cancel')}
                </button>
                <button type="submit" className="btn btn-primary">
                  {t('common.save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add/Edit Menu Item Modal */}
      {showItemModal && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ margin: 0 }}>
                {editingItem ? t('staff.editItemTitle') : t('staff.newItemTitle')}
              </h3>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowItemModal(false)}>
                <X size={16} />
              </button>
            </div>

            {formError && (
              <div className="alert alert-danger" style={{ marginBottom: 12 }}>
                {formError}
              </div>
            )}

            <form onSubmit={handleSaveItem}>
              <div className="form-group">
                <label className="form-label">{t('staff.categoryLabel')}</label>
                <select
                  className="form-select"
                  value={itemCatId}
                  onChange={(e) => setItemCatId(e.target.value)}
                  required
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nameEn} ({c.nameAm})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">{t('staff.itemNameEn')}</label>
                <input
                  type="text"
                  className="form-input"
                  value={itemNameEn}
                  onChange={(e) => setItemNameEn(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">{t('staff.itemNameAm')}</label>
                <input
                  type="text"
                  className="form-input"
                  value={itemNameAm}
                  onChange={(e) => setItemNameAm(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">{t('staff.itemDescEn')}</label>
                <textarea
                  className="form-textarea"
                  value={itemDescEn}
                  onChange={(e) => setItemDescEn(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">{t('staff.itemDescAm')}</label>
                <textarea
                  className="form-textarea"
                  value={itemDescAm}
                  onChange={(e) => setItemDescAm(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">{t('staff.priceEtbLabel')}</label>
                <input
                  type="number"
                  min={1}
                  step="1"
                  className="form-input"
                  value={itemPrice}
                  onChange={(e) => setItemPrice(e.target.value)}
                  required
                />
              </div>

              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
                <input
                  type="checkbox"
                  checked={itemAvailable}
                  onChange={(e) => setItemAvailable(e.target.checked)}
                />
                <strong>{t('staff.isAvailableLabel')}</strong>
              </label>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowItemModal(false)}>
                  {t('common.cancel')}
                </button>
                <button type="submit" className="btn btn-primary">
                  {t('common.save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
