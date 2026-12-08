import React, { useCallback, useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { Edit2, Plus, Settings2, X } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import { adminService } from '../../services/adminService';
import { storageAdapter } from '../../services/storageAdapter';
import { Hotel, Order, Room, User } from '../../types/models';

export const AdminHotelsPage: React.FC = () => {
  const { user } = useOutletContext<{ user: User }>();
  const { t, pickText } = useI18n();

  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);

  const [showModal, setShowModal] = useState(false);
  const [editingHotel, setEditingHotel] = useState<Hotel | null>(null);
  const [name, setName] = useState('');
  const [nameAm, setNameAm] = useState('');
  const [slug, setSlug] = useState('');
  const [logoText, setLogoText] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [isDemo, setIsDemo] = useState(true);
  const [isActive, setIsActive] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);

  const loadOverview = useCallback(() => {
    const data = adminService.getOverview(user);
    setHotels(data.hotels);
    setRooms(data.rooms);
    setOrders(data.orders);
  }, [user]);

  useEffect(() => {
    loadOverview();
    return storageAdapter.subscribe(loadOverview);
  }, [loadOverview]);

  const openCreateModal = () => {
    setEditingHotel(null);
    setName('');
    setNameAm('');
    setSlug('');
    setLogoText('');
    setContactPhone('');
    setIsDemo(false);
    setIsActive(true);
    setFormError(null);
    setShowModal(true);
  };

  const openEditModal = (hotel: Hotel) => {
    setEditingHotel(hotel);
    setName(hotel.name);
    setNameAm(hotel.nameAm || '');
    setSlug(hotel.slug);
    setLogoText(hotel.logoText);
    setContactPhone(hotel.contactPhone);
    setIsDemo(hotel.isDemo);
    setIsActive(hotel.isActive);
    setFormError(null);
    setShowModal(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const res = adminService.saveHotel(user, {
      id: editingHotel?.id,
      name,
      nameAm,
      slug,
      logoText,
      contactPhone,
      isDemo,
      isActive,
    });
    if (!res.ok) {
      setFormError(res.error);
      return;
    }
    setShowModal(false);
    loadOverview();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <h1 style={{ margin: 0, fontSize: '1.3rem' }}>{t('admin.hotelsTitle')}</h1>
        <button type="button" className="btn btn-primary btn-sm" onClick={openCreateModal}>
          <Plus size={16} />
          {t('admin.addHotelBtn')}
        </button>
      </div>

      <div className="grid-2">
        {hotels.map((hotel) => {
          const roomCount = rooms.filter((r) => r.hotelId === hotel.id).length;
          const orderCount = orders.filter((o) => o.hotelId === hotel.id).length;

          return (
            <div key={hotel.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  <div
                    style={{
                      width: 42,
                      height: 42,
                      borderRadius: 12,
                      background: hotel.accentColor || 'var(--brand-green)',
                      color: '#fff',
                      fontWeight: 800,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {hotel.logoText}
                  </div>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: '1.08rem' }}>
                        {pickText(hotel.name, hotel.nameAm)}
                      </strong>
                      {hotel.isDemo && <span className="badge badge-demo">{t('demoBadge')}</span>}
                    </div>
                    <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                      <code>/{hotel.slug}</code> · {hotel.contactPhone}
                    </div>
                  </div>
                </div>

                <span
                  className="badge"
                  style={{
                    background: hotel.isActive ? 'var(--brand-green-soft)' : 'var(--danger-bg)',
                    color: hotel.isActive ? 'var(--brand-green)' : 'var(--danger)',
                  }}
                >
                  {hotel.isActive ? t('common.active') : t('common.inactive')}
                </span>
              </div>

              <div style={{ display: 'flex', gap: 16, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                <span>{t('admin.roomsCount', { count: roomCount })}</span>
                <span>{t('admin.ordersCount', { count: orderCount })}</span>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                <Link to={`/admin/hotels/${hotel.id}`} className="btn btn-primary btn-sm">
                  <Settings2 size={15} />
                  {t('admin.manageHotelBtn')}
                </Link>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => openEditModal(hotel)}
                >
                  <Edit2 size={14} />
                  {t('common.edit')}
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${hotel.isActive ? 'btn-danger' : 'btn-outline-green'}`}
                  onClick={() => {
                    adminService.toggleHotelActive(user, hotel.id);
                    loadOverview();
                  }}
                >
                  {hotel.isActive ? t('staff.deactivateRoomBtn') : t('staff.activateRoomBtn')}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {showModal && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ margin: 0 }}>
                {editingHotel ? t('admin.editHotelTitle') : t('admin.newHotelTitle')}
              </h3>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowModal(false)}>
                <X size={16} />
              </button>
            </div>

            {formError && (
              <div className="alert alert-danger" style={{ marginBottom: 12 }}>
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">{t('admin.hotelNameLabel')}</label>
                <input
                  type="text"
                  className="form-input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">{t('admin.hotelNameAmLabel')}</label>
                <input
                  type="text"
                  className="form-input"
                  value={nameAm}
                  onChange={(e) => setNameAm(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label">{t('admin.hotelSlugLabel')}</label>
                <input
                  type="text"
                  className="form-input"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="my-jimma-hotel"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">{t('admin.hotelLogoLabel')}</label>
                <input
                  type="text"
                  className="form-input"
                  maxLength={4}
                  value={logoText}
                  onChange={(e) => setLogoText(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label">{t('admin.hotelPhoneLabel')}</label>
                <input
                  type="text"
                  className="form-input"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                />
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                <input
                  type="checkbox"
                  checked={isDemo}
                  onChange={(e) => setIsDemo(e.target.checked)}
                />
                <span>{t('admin.isDemoLabel')}</span>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                />
                <span>{t('common.active')}</span>
              </label>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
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
