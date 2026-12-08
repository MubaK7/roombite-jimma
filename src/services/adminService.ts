import {
  Hotel,
  MenuCategory,
  MenuItem,
  Order,
  QRLink,
  QRLinkAuditEvent,
  Room,
  User,
} from '../types/models';
import { generateId, generateQRToken, sanitizeText, slugify } from './idUtils';
import { storageAdapter } from './storageAdapter';

function requirePlatformAdmin(user: User | null): User {
  if (!user || user.role !== 'platform_admin') {
    throw new Error('UNAUTHORIZED_ADMIN');
  }
  return user;
}

export const adminService = {
  getOverview(user: User | null): {
    hotels: Hotel[];
    rooms: Room[];
    users: User[];
    orders: Order[];
    qrLinks: QRLink[];
    qrAuditLogs: QRLinkAuditEvent[];
  } {
    requirePlatformAdmin(user);
    const db = storageAdapter.readDb();
    return {
      hotels: db.hotels,
      rooms: db.rooms,
      users: db.users,
      orders: db.orders,
      qrLinks: db.qrLinks,
      qrAuditLogs: db.qrAuditLogs,
    };
  },

  getHotelDetail(
    user: User | null,
    hotelId: string
  ): {
    hotel: Hotel;
    rooms: Room[];
    categories: MenuCategory[];
    menuItems: MenuItem[];
    staffUsers: User[];
    orders: Order[];
    qrLinks: QRLink[];
    auditLogs: QRLinkAuditEvent[];
  } | null {
    requirePlatformAdmin(user);
    const db = storageAdapter.readDb();
    const hotel = db.hotels.find((h) => h.id === hotelId);
    if (!hotel) return null;
    return {
      hotel,
      rooms: db.rooms
        .filter((r) => r.hotelId === hotelId)
        .sort((a, b) => a.roomNumber.localeCompare(b.roomNumber, undefined, { numeric: true })),
      categories: db.categories
        .filter((c) => c.hotelId === hotelId)
        .sort((a, b) => a.sortOrder - b.sortOrder),
      menuItems: db.menuItems.filter((i) => i.hotelId === hotelId),
      staffUsers: db.users.filter((u) => u.role === 'staff' && u.hotelId === hotelId),
      orders: db.orders.filter((o) => o.hotelId === hotelId),
      qrLinks: db.qrLinks.filter((q) => q.hotelId === hotelId),
      auditLogs: db.qrAuditLogs
        .filter((l) => l.hotelId === hotelId)
        .sort((a, b) => new Date(b.changedAt).getTime() - new Date(a.changedAt).getTime()),
    };
  },

  saveHotel(
    user: User | null,
    input: {
      id?: string;
      name: string;
      nameAm?: string;
      slug: string;
      logoText: string;
      contactPhone: string;
      isDemo: boolean;
      isActive: boolean;
    }
  ): { ok: true; hotel: Hotel } | { ok: false; error: string } {
    requirePlatformAdmin(user);
    const db = storageAdapter.readDb();

    const name = sanitizeText(input.name, 80);
    const nameAm = sanitizeText(input.nameAm || '', 80);
    const cleanSlug = slugify(input.slug || name);
    const logoText = sanitizeText(input.logoText || name.slice(0, 2).toUpperCase(), 4).toUpperCase();
    const contactPhone = sanitizeText(input.contactPhone, 40);

    if (!name || !cleanSlug) {
      return { ok: false, error: 'HOTEL_NAME_AND_SLUG_REQUIRED' };
    }

    const slugConflict = db.hotels.find(
      (h) => h.slug.toLowerCase() === cleanSlug && h.id !== input.id
    );
    if (slugConflict) {
      return { ok: false, error: 'DUPLICATE_HOTEL_SLUG' };
    }

    if (input.id) {
      const idx = db.hotels.findIndex((h) => h.id === input.id);
      if (idx === -1) return { ok: false, error: 'HOTEL_NOT_FOUND' };
      const updated: Hotel = {
        ...db.hotels[idx],
        name,
        nameAm: nameAm || undefined,
        slug: cleanSlug,
        logoText: logoText || 'RB',
        contactPhone,
        isDemo: input.isDemo,
        isActive: input.isActive,
      };
      const nextHotels = [...db.hotels];
      nextHotels[idx] = updated;
      storageAdapter.writeDb({ ...db, hotels: nextHotels });
      return { ok: true, hotel: updated };
    }

    const created: Hotel = {
      id: generateId('hotel'),
      slug: cleanSlug,
      name,
      nameAm: nameAm || undefined,
      logoText: logoText || 'RB',
      accentColor: '#1E6F4E',
      contactPhone,
      isDemo: input.isDemo,
      isActive: input.isActive,
      createdAt: new Date().toISOString(),
    };

    // Seed default categories so new hotel is ready for menu items immediately
    const defaultCats: MenuCategory[] = [
      { id: generateId('cat'), hotelId: created.id, nameEn: 'Breakfast', nameAm: 'ቁርስ', sortOrder: 1 },
      { id: generateId('cat'), hotelId: created.id, nameEn: 'Main Dishes', nameAm: 'ዋና ምግቦች', sortOrder: 2 },
      { id: generateId('cat'), hotelId: created.id, nameEn: 'Snacks', nameAm: 'መክሰስ', sortOrder: 3 },
      { id: generateId('cat'), hotelId: created.id, nameEn: 'Drinks', nameAm: 'መጠጦች', sortOrder: 4 },
      { id: generateId('cat'), hotelId: created.id, nameEn: 'Desserts', nameAm: 'ጣፋጮች', sortOrder: 5 },
    ];

    storageAdapter.writeDb({
      ...db,
      hotels: [...db.hotels, created],
      categories: [...db.categories, ...defaultCats],
    });
    return { ok: true, hotel: created };
  },

  toggleHotelActive(user: User | null, hotelId: string): Hotel | null {
    requirePlatformAdmin(user);
    const db = storageAdapter.readDb();
    const idx = db.hotels.findIndex((h) => h.id === hotelId);
    if (idx === -1) return null;
    const updated = { ...db.hotels[idx], isActive: !db.hotels[idx].isActive };
    const nextHotels = [...db.hotels];
    nextHotels[idx] = updated;
    storageAdapter.writeDb({ ...db, hotels: nextHotels });
    return updated;
  },

  saveStaffUser(
    user: User | null,
    input: {
      id?: string;
      name: string;
      username: string;
      hotelId: string;
      demoPassword: string;
      isActive: boolean;
    }
  ): { ok: true; staff: User } | { ok: false; error: string } {
    requirePlatformAdmin(user);
    const db = storageAdapter.readDb();

    const name = sanitizeText(input.name, 80);
    const username = sanitizeText(input.username, 50).toLowerCase();
    const demoPassword = input.demoPassword.trim();

    if (!name || !username || !input.hotelId) {
      return { ok: false, error: 'STAFF_FIELDS_REQUIRED' };
    }
    if (!input.id && demoPassword.length < 4) {
      return { ok: false, error: 'PASSWORD_TOO_SHORT' };
    }

    const hotel = db.hotels.find((h) => h.id === input.hotelId);
    if (!hotel) return { ok: false, error: 'HOTEL_NOT_FOUND' };

    const usernameConflict = db.users.find(
      (u) => u.username.toLowerCase() === username && u.id !== input.id
    );
    if (usernameConflict) return { ok: false, error: 'DUPLICATE_USERNAME' };

    if (input.id) {
      const idx = db.users.findIndex((u) => u.id === input.id && u.role === 'staff');
      if (idx === -1) return { ok: false, error: 'USER_NOT_FOUND' };
      const updated: User = {
        ...db.users[idx],
        name,
        username,
        hotelId: hotel.id,
        demoPassword: demoPassword || db.users[idx].demoPassword,
        isActive: input.isActive,
      };
      const nextUsers = [...db.users];
      nextUsers[idx] = updated;
      storageAdapter.writeDb({ ...db, users: nextUsers });
      return { ok: true, staff: updated };
    }

    const created: User = {
      id: generateId('user'),
      name,
      username,
      role: 'staff',
      hotelId: hotel.id,
      demoPassword,
      isActive: input.isActive,
    };

    storageAdapter.writeDb({
      ...db,
      users: [...db.users, created],
    });
    return { ok: true, staff: created };
  },

  createRoomForHotel(
    user: User | null,
    hotelId: string,
    roomNumberInput: string
  ): { ok: true; room: Room } | { ok: false; error: string } {
    const admin = requirePlatformAdmin(user);
    const roomNumber = sanitizeText(roomNumberInput, 20);
    if (!roomNumber) return { ok: false, error: 'ROOM_NUMBER_REQUIRED' };

    const db = storageAdapter.readDb();
    const hotel = db.hotels.find((h) => h.id === hotelId);
    if (!hotel) return { ok: false, error: 'HOTEL_NOT_FOUND' };

    const duplicate = db.rooms.find(
      (r) => r.hotelId === hotelId && r.roomNumber.toLowerCase() === roomNumber.toLowerCase()
    );
    if (duplicate) return { ok: false, error: 'DUPLICATE_ROOM_NUMBER' };

    const roomCode = `room-${slugify(roomNumber) || generateId('r')}`;
    const duplicateCode = db.rooms.find(
      (r) => r.hotelId === hotelId && r.roomCode === roomCode
    );
    if (duplicateCode) return { ok: false, error: 'DUPLICATE_ROOM_CODE' };

    const token = generateQRToken(hotel.slug, roomCode);
    const roomId = generateId('room');
    const nowIso = new Date().toISOString();

    const room: Room = {
      id: roomId,
      hotelId,
      roomNumber,
      roomCode,
      qrToken: token,
      isActive: true,
    };

    const qrLink: QRLink = {
      id: generateId('qr'),
      hotelId,
      roomId,
      token,
      createdAt: nowIso,
      status: 'active',
    };

    const audit: QRLinkAuditEvent = {
      id: generateId('qra'),
      hotelId,
      roomId,
      action: 'created',
      newToken: token,
      changedBy: admin.name,
      changedAt: nowIso,
    };

    storageAdapter.writeDb({
      ...db,
      rooms: [...db.rooms, room],
      qrLinks: [...db.qrLinks, qrLink],
      qrAuditLogs: [audit, ...db.qrAuditLogs],
    });

    return { ok: true, room };
  },

  toggleRoomActive(user: User | null, roomId: string): Room | null {
    const admin = requirePlatformAdmin(user);
    const db = storageAdapter.readDb();
    const idx = db.rooms.findIndex((r) => r.id === roomId);
    if (idx === -1) return null;

    const room = db.rooms[idx];
    const nextActive = !room.isActive;
    const updated: Room = { ...room, isActive: nextActive };
    const nextRooms = [...db.rooms];
    nextRooms[idx] = updated;

    const nextQRLinks = db.qrLinks.map((q) =>
      q.roomId === room.id && q.token === room.qrToken
        ? { ...q, status: nextActive ? ('active' as const) : ('inactive' as const) }
        : q
    );

    const audit: QRLinkAuditEvent = {
      id: generateId('qra'),
      hotelId: room.hotelId,
      roomId: room.id,
      action: nextActive ? 'created' : 'deactivated',
      oldToken: room.qrToken,
      newToken: nextActive ? room.qrToken : undefined,
      changedBy: admin.name,
      changedAt: new Date().toISOString(),
    };

    storageAdapter.writeDb({
      ...db,
      rooms: nextRooms,
      qrLinks: nextQRLinks,
      qrAuditLogs: [audit, ...db.qrAuditLogs],
    });
    return updated;
  },

  regenerateQRToken(user: User | null, roomId: string): Room | null {
    const admin = requirePlatformAdmin(user);
    const db = storageAdapter.readDb();
    const idx = db.rooms.findIndex((r) => r.id === roomId);
    if (idx === -1) return null;

    const room = db.rooms[idx];
    const hotel = db.hotels.find((h) => h.id === room.hotelId)!;
    const oldToken = room.qrToken;
    const newToken = generateQRToken(hotel.slug, room.roomCode);
    const nowIso = new Date().toISOString();

    const updated: Room = { ...room, qrToken: newToken };
    const nextRooms = [...db.rooms];
    nextRooms[idx] = updated;

    const nextQRLinks = db.qrLinks.map((q) =>
      q.roomId === room.id ? { ...q, status: 'inactive' as const } : q
    );
    nextQRLinks.push({
      id: generateId('qr'),
      hotelId: room.hotelId,
      roomId: room.id,
      token: newToken,
      createdAt: nowIso,
      status: room.isActive ? 'active' : 'inactive',
    });

    const audit: QRLinkAuditEvent = {
      id: generateId('qra'),
      hotelId: room.hotelId,
      roomId: room.id,
      action: 'regenerated',
      oldToken,
      newToken,
      changedBy: admin.name,
      changedAt: nowIso,
    };

    storageAdapter.writeDb({
      ...db,
      rooms: nextRooms,
      qrLinks: nextQRLinks,
      qrAuditLogs: [audit, ...db.qrAuditLogs],
    });
    return updated;
  },

  saveMenuItemForHotel(
    user: User | null,
    hotelId: string,
    input: {
      id?: string;
      categoryId: string;
      nameEn: string;
      nameAm: string;
      descriptionEn: string;
      descriptionAm: string;
      priceETB: number;
      isAvailable: boolean;
    }
  ): { ok: true; item: MenuItem } | { ok: false; error: string } {
    requirePlatformAdmin(user);
    const db = storageAdapter.readDb();
    const hotel = db.hotels.find((h) => h.id === hotelId);
    if (!hotel) return { ok: false, error: 'HOTEL_NOT_FOUND' };

    const category = db.categories.find(
      (c) => c.id === input.categoryId && c.hotelId === hotelId
    );
    if (!category) return { ok: false, error: 'INVALID_CATEGORY' };

    const nameEn = sanitizeText(input.nameEn, 80);
    const nameAm = sanitizeText(input.nameAm, 80);
    const descriptionEn = sanitizeText(input.descriptionEn, 240);
    const descriptionAm = sanitizeText(input.descriptionAm, 240);
    const price = Number(input.priceETB);

    if (!nameEn) return { ok: false, error: 'NAME_REQUIRED' };
    if (!Number.isFinite(price) || price <= 0 || price > 100000) {
      return { ok: false, error: 'INVALID_PRICE' };
    }

    if (input.id) {
      const idx = db.menuItems.findIndex(
        (m) => m.id === input.id && m.hotelId === hotelId
      );
      if (idx === -1) return { ok: false, error: 'ITEM_NOT_FOUND' };
      const updated: MenuItem = {
        ...db.menuItems[idx],
        categoryId: category.id,
        nameEn,
        nameAm: nameAm || nameEn,
        descriptionEn,
        descriptionAm: descriptionAm || descriptionEn,
        priceETB: Math.round(price * 100) / 100,
        isAvailable: input.isAvailable,
      };
      const nextItems = [...db.menuItems];
      nextItems[idx] = updated;
      storageAdapter.writeDb({ ...db, menuItems: nextItems });
      return { ok: true, item: updated };
    }

    const created: MenuItem = {
      id: generateId('item'),
      hotelId,
      categoryId: category.id,
      nameEn,
      nameAm: nameAm || nameEn,
      descriptionEn,
      descriptionAm: descriptionAm || descriptionEn,
      priceETB: Math.round(price * 100) / 100,
      isAvailable: input.isAvailable,
      isDemo: hotel.isDemo,
    };
    storageAdapter.writeDb({ ...db, menuItems: [...db.menuItems, created] });
    return { ok: true, item: created };
  },
};
