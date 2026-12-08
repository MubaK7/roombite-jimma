import React, { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Edit2, Plus, X } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import { adminService } from '../../services/adminService';
import { storageAdapter } from '../../services/storageAdapter';
import { Hotel, User } from '../../types/models';

export const AdminStaffPage: React.FC = () => {
  const { user } = useOutletContext<{ user: User }>();
  const { t, pickText } = useI18n();

  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [staffUsers, setStaffUsers] = useState<User[]>([]);

  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [hotelId, setHotelId] = useState('');
  const [demoPassword, setDemoPassword] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);

  const loadData = useCallback(() => {
    const overview = adminService.getOverview(user);
    setHotels(overview.hotels);
    setStaffUsers(overview.users.filter((u) => u.role === 'staff'));
  }, [user]);

  useEffect(() => {
    loadData();
    return storageAdapter.subscribe(loadData);
  }, [loadData]);

  const openCreateModal = () => {
    setEditingUser(null);
    setName('');
    setUsername('');
    setHotelId(hotels[0]?.id || '');
    setDemoPassword('');
    setIsActive(true);
    setFormError(null);
    setShowModal(true);
  };

  const openEditModal = (staff: User) => {
    setEditingUser(staff);
    setName(staff.name);
    setUsername(staff.username);
    setHotelId(staff.hotelId || hotels[0]?.id || '');
    setDemoPassword(staff.demoPassword);
    setIsActive(staff.isActive);
    setFormError(null);
    setShowModal(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const res = adminService.saveStaffUser(user, {
      id: editingUser?.id,
      name,
      username,
      hotelId,
      demoPassword,
      isActive,
    });
    if (!res.ok) {
      setFormError(res.error);
      return;
    }
    setShowModal(false);
    loadData();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h1 style={{ margin: '0 0 4px', fontSize: '1.3rem' }}>{t('admin.staffTitle')}</h1>
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            {t('admin.staffSubtitle')}
          </p>
        </div>
        <button type="button" className="btn btn-primary btn-sm" onClick={openCreateModal}>
          <Plus size={16} />
          {t('admin.addStaffBtn')}
        </button>
      </div>

      <div className="grid-2">
        {staffUsers.map((su) => {
          const hotel = hotels.find((h) => h.id === su.hotelId);
          return (
            <div key={su.id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
              <div>
                <div style={{ fontWeight: 800 }}>{su.name}</div>
                <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                  <code>{su.username}</code> · Password: <code>{su.demoPassword}</code>
                </div>
                <div style={{ marginTop: 6, display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  <span className="badge badge-demo">
                    {hotel ? pickText(hotel.name, hotel.nameAm) : su.hotelId}
                  </span>
                  <span
                    className="badge"
                    style={{
                      background: su.isActive ? 'var(--brand-green-soft)' : 'var(--danger-bg)',
                      color: su.isActive ? 'var(--brand-green)' : 'var(--danger)',
                    }}
                  >
                    {su.isActive ? t('common.active') : t('common.inactive')}
                  </span>
                </div>
              </div>

              <button type="button" className="btn btn-secondary btn-sm" onClick={() => openEditModal(su)}>
                <Edit2 size={14} />
                {t('common.edit')}
              </button>
            </div>
          );
        })}
      </div>

      {showModal && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3 style={{ margin: 0 }}>{t('admin.addStaffBtn')}</h3>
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
                <label className="form-label">{t('admin.staffNameLabel')}</label>
                <input type="text" className="form-input" value={name} onChange={(e) => setName(e.target.value)} required />
              </div>
              <div className="form-group">
                <label className="form-label">{t('admin.staffUsernameLabel')}</label>
                <input type="text" className="form-input" value={username} onChange={(e) => setUsername(e.target.value)} required />
              </div>
              <div className="form-group">
                <label className="form-label">{t('admin.staffPasswordLabel')}</label>
                <input
                  type="text"
                  className="form-input"
                  value={demoPassword}
                  onChange={(e) => setDemoPassword(e.target.value)}
                  required={!editingUser}
                />
              </div>
              <div className="form-group">
                <label className="form-label">{t('admin.assignedHotelLabel')}</label>
                <select className="form-select" value={hotelId} onChange={(e) => setHotelId(e.target.value)} required>
                  {hotels.map((h) => (
                    <option key={h.id} value={h.id}>
                      {pickText(h.name, h.nameAm)}
                    </option>
                  ))}
                </select>
              </div>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
                <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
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
