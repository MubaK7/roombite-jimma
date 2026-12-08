import React, { useCallback, useEffect, useState } from 'react';
import { Link, useOutletContext, useParams } from 'react-router-dom';
import { ArrowLeft, Edit2, Plus, X } from 'lucide-react';
import { PrintableStickerModal, PrintStickerPayload } from '../../components/PrintableStickerModal';
import { QRCodeCard } from '../../components/QRCodeCard';
import { useI18n } from '../../i18n/I18nContext';
import { adminService } from '../../services/adminService';
import { storageAdapter } from '../../services/storageAdapter';
import { Hotel, MenuCategory, MenuItem, Room, User } from '../../types/models';

export const AdminHotelDetailPage: React.FC = () => {
  const { id = '' } = useParams();
  const { user } = useOutletContext<{ user: User }>();
  const { t, pickText, formatETB } = useI18n();

  const [hotel, setHotel] = useState<Hotel | null>(null);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [staffUsers, setStaffUsers] = useState<User[]>([]);

  const [newRoomNumber, setNewRoomNumber] = useState('');
  const [roomError, setRoomError] = useState<string | null>(null);
  const [printPayload, setPrintPayload] = useState<PrintStickerPayload | null>(null);

  // Menu modal state
  const [showItemModal, setShowItemModal] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [itemCatId, setItemCatId] = useState('');
  const [itemNameEn, setItemNameEn] = useState('');
  const [itemNameAm, setItemNameAm] = useState('');
  const [itemDescEn, setItemDescEn] = useState('');
  const [itemDescAm, setItemDescAm] = useState('');
  const [itemPrice, setItemPrice] = useState('120');
  const [itemAvailable, setItemAvailable] = useState(true);

  const loadDetail = useCallback(() => {
    const data = adminService.getHotelDetail(user, id);
    if (!data) {
      setHotel(null);
      return;
    }
    setHotel(data.hotel);
    setRooms(data.rooms);
    setCategories(data.categories);
    setMenuItems(data.menuItems);
    setStaffUsers(data.staffUsers);
  }, [user, id]);

  useEffect(() => {
    loadDetail();
    return storageAdapter.subscribe(loadDetail);
  }, [loadDetail]);

  if (!hotel) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: 28 }}>
        <p>Hotel not found.</p>
        <Link to="/admin/hotels" className="btn btn-secondary">
          <ArrowLeft size={16} />
          {t('admin.hotelDetailBack')}
        </Link>
      </div>
    );
  }

  const handleCreateRoom = (e: React.FormEvent) => {
    e.preventDefault();
    setRoomError(null);
    const res = adminService.createRoomForHotel(user, hotel.id, newRoomNumber);
    if (!res.ok) {
      setRoomError(res.error);
      return;
    }
    setNewRoomNumber('');
    loadDetail();
  };

  const openNewItemModal = () => {
    setEditingItem(null);
    setItemCatId(categories[0]?.id || '');
    setItemNameEn('');
    setItemNameAm('');
    setItemDescEn('');
    setItemDescAm('');
    setItemPrice('120');
    setItemAvailable(true);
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
    setShowItemModal(true);
  };

  const handleSaveItem = (e: React.FormEvent) => {
    e.preventDefault();
    const res = adminService.saveMenuItemForHotel(user, hotel.id, {
      id: editingItem?.id,
      categoryId: itemCatId,
      nameEn: itemNameEn,
      nameAm: itemNameAm,
      descriptionEn: itemDescEn,
      descriptionAm: itemDescAm,
      priceETB: Number(itemPrice),
      isAvailable: itemAvailable,
    });
    if (res.ok) {
      setShowItemModal(false);
      loadDetail();
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <Link to="/admin/hotels" className="btn btn-secondary btn-sm">
          <ArrowLeft size={16} />
          {t('admin.hotelDetailBack')}
        </Link>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <strong>{pickText(hotel.name, hotel.nameAm)}</strong>
          {hotel.isDemo && <span className="badge badge-demo">{t('demoBadge')}</span>}
        </div>
      </div>

      {/* Assigned Staff summary */}
      <section className="card no-print">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <h2 style={{ margin: 0, fontSize: '1.1rem' }}>{t('admin.staffTitle')}</h2>
          <Link to="/admin/staff" className="btn btn-secondary btn-sm">
            {t('admin.navStaff')}
          </Link>
        </div>
        {staffUsers.length === 0 ? (
          <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>No staff accounts assigned yet.</div>
        ) : (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            {staffUsers.map((su) => (
              <div key={su.id} className="badge" style={{ background: 'var(--bg-subtle)', color: 'var(--text-primary)', padding: '6px 12px' }}>
                {su.name} (<code>{su.username}</code>)
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Rooms & QR Links */}
      <section className="no-print" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <h2 style={{ margin: 0, fontSize: '1.15rem' }}>{t('staff.roomsTitle')}</h2>
        <form
          onSubmit={handleCreateRoom}
          className="card"
          style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'flex-end' }}
        >
          <div style={{ flex: '1 1 220px' }}>
            <label className="form-label" style={{ display: 'block', marginBottom: 4 }}>
              {t('staff.addRoomPlaceholder')}
            </label>
            <input
              type="text"
              className="form-input"
              value={newRoomNumber}
              onChange={(e) => setNewRoomNumber(e.target.value)}
              placeholder="e.g. 105"
              required
            />
          </div>
          <button type="submit" className="btn btn-primary">
            <Plus size={16} />
            {t('staff.addRoomBtn')}
          </button>
          {roomError && <div className="alert alert-danger" style={{ width: '100%' }}>{roomError}</div>}
        </form>

        <div className="grid-2">
          {rooms.map((room) => (
            <QRCodeCard
              key={room.id}
              hotel={hotel}
              room={room}
              onToggleActive={(roomId) => {
                adminService.toggleRoomActive(user, roomId);
                loadDetail();
              }}
              onRegenerate={(roomId) => {
                adminService.regenerateQRToken(user, roomId);
                loadDetail();
              }}
              onPrintSticker={(h, r, dataUrl, fullUrl) =>
                setPrintPayload({ hotel: h, room: r, qrDataUrl: dataUrl, fullUrl })
              }
            />
          ))}
        </div>
      </section>

      {/* Menu items */}
      <section className="card no-print">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 10 }}>
          <h2 style={{ margin: 0, fontSize: '1.15rem' }}>{t('staff.menuTitle')} ({menuItems.length})</h2>
          <button type="button" className="btn btn-primary btn-sm" onClick={openNewItemModal}>
            <Plus size={16} />
            {t('staff.addItemBtn')}
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {menuItems.map((item) => {
            const cat = categories.find((c) => c.id === item.categoryId);
            return (
              <div
                key={item.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 10,
                  padding: 10,
                  borderRadius: 10,
                  border: '1px solid var(--border-light)',
                  background: 'var(--bg-page)',
                }}
              >
                <div>
                  <strong>{pickText(item.nameEn, item.nameAm)}</strong>{' '}
                  <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    ({cat ? pickText(cat.nameEn, cat.nameAm) : ''})
                  </span>
                  <div style={{ fontSize: '0.86rem', fontWeight: 700 }}>{formatETB(item.priceETB)}</div>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => openEditItemModal(item)}
                >
                  <Edit2 size={14} />
                  {t('common.edit')}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {showItemModal && (
        <div className="modal-backdrop no-print" role="dialog" aria-modal="true">
          <div className="modal-panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ margin: 0 }}>
                {editingItem ? t('staff.editItemTitle') : t('staff.newItemTitle')}
              </h3>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowItemModal(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSaveItem}>
              <div className="form-group">
                <label className="form-label">{t('staff.categoryLabel')}</label>
                <select className="form-select" value={itemCatId} onChange={(e) => setItemCatId(e.target.value)}>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nameEn}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">{t('staff.itemNameEn')}</label>
                <input type="text" className="form-input" value={itemNameEn} onChange={(e) => setItemNameEn(e.target.value)} required />
              </div>
              <div className="form-group">
                <label className="form-label">{t('staff.itemNameAm')}</label>
                <input type="text" className="form-input" value={itemNameAm} onChange={(e) => setItemNameAm(e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">{t('staff.itemDescEn')}</label>
                <textarea className="form-textarea" value={itemDescEn} onChange={(e) => setItemDescEn(e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">{t('staff.itemDescAm')}</label>
                <textarea className="form-textarea" value={itemDescAm} onChange={(e) => setItemDescAm(e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">{t('staff.priceEtbLabel')}</label>
                <input type="number" min={1} className="form-input" value={itemPrice} onChange={(e) => setItemPrice(e.target.value)} required />
              </div>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
                <input type="checkbox" checked={itemAvailable} onChange={(e) => setItemAvailable(e.target.checked)} />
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

      <PrintableStickerModal payload={printPayload} onClose={() => setPrintPayload(null)} />
    </div>
  );
};
