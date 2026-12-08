import {
  Hotel,
  MenuCategory,
  MenuItem,
  Order,
  OrderStatus,
  QRLink,
  QRLinkAuditEvent,
  Room,
  User,
} from '../types/models';
import { generateId, generateQRToken, sanitizeText, slugify } from './idUtils';
import { storageAdapter } from './storageAdapter';

export interface OrderFilters {
  status?: OrderStatus | 'ALL';
  roomId?: string | 'ALL';
  date?: string; // YYYY-MM-DD
}

export const VALID_STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  New: ['Accepted', 'Cancelled'],
  Accepted: ['Preparing', 'Cancelled'],
  Preparing: ['Ready', 'Cancelled'],
  Ready: ['Delivered'],
  Delivered: [],
  Cancelled: [],
};

function requireStaffHotelId(user: User | null): string {
  if (!user || user.role !== 'staff' || !user.hotelId) {
    throw new Error('UNAUTHORIZED_STAFF');
  }
  return user.hotelId;
}

export const staffService = {
  getOwnHotel(user: User | null): Hotel {
    const hotelId = requireStaffHotelId(user);
    const db = storageAdapter.readDb();
    const hotel = db.hotels.find((h) => h.id === hotelId);
    if (!hotel) throw new Error('HOTEL_NOT_FOUND');
    return hotel;
  },

  getOrders(user: User | null, filters: OrderFilters = {}): Order[] {
    const hotelId = requireStaffHotelId(user);
    const db = storageAdapter.readDb();

    let orders = db.orders.filter((o) => o.hotelId === hotelId);

    if (filters.status && filters.status !== 'ALL') {
      orders = orders.filter((o) => o.status === filters.status);
    }

    if (filters.roomId && filters.roomId !== 'ALL') {
      orders = orders.filter((o) => o.roomId === filters.roomId);
    }

    if (filters.date) {
      orders = orders.filter((o) => {
        const localDate = new Date(o.createdAt);
        const yyyy = localDate.getFullYear();
        const mm = String(localDate.getMonth() + 1).padStart(2, '0');
        const dd = String(localDate.getDate()).padStart(2, '0');
        return `${yyyy}-${mm}-${dd}` === filters.date;
      });
    }

    // Sort: New orders first, then newest first
    return orders.sort((a, b) => {
      if (a.status === 'New' && b.status !== 'New') return -1;
      if (b.status === 'New' && a.status !== 'New') return 1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  },

  getOrderById(user: User | null, orderId: string): Order | null {
    const hotelId = requireStaffHotelId(user);
    const db = storageAdapter.readDb();
    const order = db.orders.find((o) => o.id === orderId);
    // Strict multi-hotel isolation: never return another hotel's order
    if (!order || order.hotelId !== hotelId) {
      return null;
    }
    return order;
  },

  updateOrderStatus(
    user: User | null,
    orderId: string,
    nextStatus: OrderStatus
  ): { ok: true; order: Order } | { ok: false; error: string } {
    const hotelId = requireStaffHotelId(user);
    const db = storageAdapter.readDb();
    const idx = db.orders.findIndex((o) => o.id === orderId && o.hotelId === hotelId);
    if (idx === -1) {
      return { ok: false, error: 'ORDER_NOT_FOUND_OR_FORBIDDEN' };
    }

    const order = db.orders[idx];
    const allowed = VALID_STATUS_TRANSITIONS[order.status];
    if (!allowed.includes(nextStatus)) {
      return { ok: false, error: 'INVALID_STATUS_TRANSITION' };
    }

    const updatedOrder: Order = {
      ...order,
      status: nextStatus,
      statusHistory: [
        ...order.statusHistory,
        {
          id: generateId('ose'),
          orderId: order.id,
          status: nextStatus,
          changedBy: user!.name,
          changedAt: new Date().toISOString(),
        },
      ],
    };

    const nextOrders = [...db.orders];
    nextOrders[idx] = updatedOrder;
    storageAdapter.writeDb({ ...db, orders: nextOrders });
    return { ok: true, order: updatedOrder };
  },

  getMenu(user: User | null): { categories: MenuCategory[]; items: MenuItem[] } {
    const hotelId = requireStaffHotelId(user);
    const db = storageAdapter.readDb();
    return {
      categories: db.categories
        .filter((c) => c.hotelId === hotelId)
        .sort((a, b) => a.sortOrder - b.sortOrder),
      items: db.menuItems.filter((i) => i.hotelId === hotelId),
    };
  },

  createCategory(
    user: User | null,
    nameEn: string,
    nameAm: string
  ): { ok: true; category: MenuCategory } | { ok: false; error: string } {
    const hotelId = requireStaffHotelId(user);
    const cleanEn = sanitizeText(nameEn, 60);
    const cleanAm = sanitizeText(nameAm, 60);
    if (!cleanEn) return { ok: false, error: 'CATEGORY_NAME_REQUIRED' };

    const db = storageAdapter.readDb();
    const hotelCats = db.categories.filter((c) => c.hotelId === hotelId);
    const maxSort = hotelCats.reduce((m, c) => Math.max(m, c.sortOrder), 0);

    const category: MenuCategory = {
      id: generateId('cat'),
      hotelId,
      nameEn: cleanEn,
      nameAm: cleanAm || cleanEn,
      sortOrder: maxSort + 1,
    };

    storageAdapter.writeDb({ ...db, categories: [...db.categories, category] });
    return { ok: true, category };
  },

  saveMenuItem(
    user: User | null,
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
    const hotelId = requireStaffHotelId(user);
    const db = storageAdapter.readDb();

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

    const hotel = db.hotels.find((h) => h.id === hotelId);

    if (input.id) {
      const idx = db.menuItems.findIndex(
        (m) => m.id === input.id && m.hotelId === hotelId
      );
      if (idx === -1) return { ok: false, error: 'ITEM_NOT_FOUND_OR_FORBIDDEN' };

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
    } else {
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
        isDemo: Boolean(hotel?.isDemo),
      };
      storageAdapter.writeDb({
        ...db,
        menuItems: [...db.menuItems, created],
      });
      return { ok: true, item: created };
    }
  },

  toggleMenuItemAvailability(user: User | null, itemId: string): MenuItem | null {
    const hotelId = requireStaffHotelId(user);
    const db = storageAdapter.readDb();
    const idx = db.menuItems.findIndex((m) => m.id === itemId && m.hotelId === hotelId);
    if (idx === -1) return null;

    const updated = {
      ...db.menuItems[idx],
      isAvailable: !db.menuItems[idx].isAvailable,
    };
    const nextItems = [...db.menuItems];
    nextItems[idx] = updated;
    storageAdapter.writeDb({ ...db, menuItems: nextItems });
    return updated;
  },

  getRoomsAndQR(user: User | null): {
    hotel: Hotel;
    rooms: Room[];
    qrLinks: QRLink[];
    auditLogs: QRLinkAuditEvent[];
  } {
    const hotelId = requireStaffHotelId(user);
    const db = storageAdapter.readDb();
    const hotel = db.hotels.find((h) => h.id === hotelId)!;
    const rooms = db.rooms
      .filter((r) => r.hotelId === hotelId)
      .sort((a, b) => a.roomNumber.localeCompare(b.roomNumber, undefined, { numeric: true }));
    const qrLinks = db.qrLinks.filter((q) => q.hotelId === hotelId);
    const auditLogs = db.qrAuditLogs
      .filter((l) => l.hotelId === hotelId)
      .sort((a, b) => new Date(b.changedAt).getTime() - new Date(a.changedAt).getTime());
    return { hotel, rooms, qrLinks, auditLogs };
  },

  createRoom(
    user: User | null,
    roomNumberInput: string
  ): { ok: true; room: Room } | { ok: false; error: string } {
    const hotelId = requireStaffHotelId(user);
    const roomNumber = sanitizeText(roomNumberInput, 20);
    if (!roomNumber) return { ok: false, error: 'ROOM_NUMBER_REQUIRED' };

    const db = storageAdapter.readDb();
    const hotel = db.hotels.find((h) => h.id === hotelId);
    if (!hotel) return { ok: false, error: 'HOTEL_NOT_FOUND' };

    const duplicate = db.rooms.find(
      (r) =>
        r.hotelId === hotelId &&
        r.roomNumber.toLowerCase() === roomNumber.toLowerCase()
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
      changedBy: user!.name,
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
    const hotelId = requireStaffHotelId(user);
    const db = storageAdapter.readDb();
    const idx = db.rooms.findIndex((r) => r.id === roomId && r.hotelId === hotelId);
    if (idx === -1) return null;

    const room = db.rooms[idx];
    const nextActive = !room.isActive;
    const updatedRoom: Room = { ...room, isActive: nextActive };

    const nextRooms = [...db.rooms];
    nextRooms[idx] = updatedRoom;

    const nextQRLinks = db.qrLinks.map((q) =>
      q.roomId === room.id && q.token === room.qrToken
        ? { ...q, status: nextActive ? ('active' as const) : ('inactive' as const) }
        : q
    );

    const audit: QRLinkAuditEvent = {
      id: generateId('qra'),
      hotelId,
      roomId: room.id,
      action: nextActive ? 'created' : 'deactivated',
      oldToken: room.qrToken,
      newToken: nextActive ? room.qrToken : undefined,
      changedBy: user!.name,
      changedAt: new Date().toISOString(),
    };

    storageAdapter.writeDb({
      ...db,
      rooms: nextRooms,
      qrLinks: nextQRLinks,
      qrAuditLogs: [audit, ...db.qrAuditLogs],
    });

    return updatedRoom;
  },

  regenerateQRToken(user: User | null, roomId: string): Room | null {
    const hotelId = requireStaffHotelId(user);
    const db = storageAdapter.readDb();
    const idx = db.rooms.findIndex((r) => r.id === roomId && r.hotelId === hotelId);
    if (idx === -1) return null;

    const room = db.rooms[idx];
    const hotel = db.hotels.find((h) => h.id === hotelId)!;
    const oldToken = room.qrToken;
    const newToken = generateQRToken(hotel.slug, room.roomCode);
    const nowIso = new Date().toISOString();

    const updatedRoom: Room = { ...room, qrToken: newToken };
    const nextRooms = [...db.rooms];
    nextRooms[idx] = updatedRoom;

    // Deactivate old QRLink(s) for this room and add new active QRLink
    const nextQRLinks = db.qrLinks.map((q) =>
      q.roomId === room.id ? { ...q, status: 'inactive' as const } : q
    );
    nextQRLinks.push({
      id: generateId('qr'),
      hotelId,
      roomId: room.id,
      token: newToken,
      createdAt: nowIso,
      status: room.isActive ? 'active' : 'inactive',
    });

    const audit: QRLinkAuditEvent = {
      id: generateId('qra'),
      hotelId,
      roomId: room.id,
      action: 'regenerated',
      oldToken,
      newToken,
      changedBy: user!.name,
      changedAt: nowIso,
    };

    storageAdapter.writeDb({
      ...db,
      rooms: nextRooms,
      qrLinks: nextQRLinks,
      qrAuditLogs: [audit, ...db.qrAuditLogs],
    });

    return updatedRoom;
  },
};
