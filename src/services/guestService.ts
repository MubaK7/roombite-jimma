import {
  CartItem,
  Hotel,
  Language,
  MenuCategory,
  MenuItem,
  Order,
  OrderItem,
  QRLink,
  Room,
} from '../types/models';
import { generateId, sanitizeText } from './idUtils';
import { storageAdapter } from './storageAdapter';

export type RoomResolution =
  | { status: 'ok'; hotel: Hotel; room: Room; qrLink: QRLink }
  | { status: 'inactive'; hotel?: Hotel; room?: Room }
  | { status: 'not_found' };

export interface SubmitOrderInput {
  hotelSlug: string;
  roomCode: string;
  items: CartItem[];
  guestEnteredRoom?: string;
  generalNote?: string;
  language: Language;
  expectedTotalETB?: number;
  clientRequestId?: string;
  simulateError?: boolean;
}

export type SubmitOrderResult =
  | { ok: true; order: Order }
  | {
      ok: false;
      errorCode:
        | 'EMPTY_CART'
        | 'INVALID_QUANTITY'
        | 'ROOM_INVALID_OR_INACTIVE'
        | 'ITEM_NOT_FOUND'
        | 'UNAVAILABLE_ITEMS'
        | 'PRICE_CHANGED'
        | 'SIMULATED_NETWORK_ERROR';
      unavailableItemIds?: string[];
      updatedTotalETB?: number;
    };

const MAX_ITEM_QTY = 20;
const processedClientRequestIds = new Map<string, Order>();

export const guestService = {
  resolveRoom(hotelSlug: string, roomCode: string): RoomResolution {
    const db = storageAdapter.readDb();
    const hotel = db.hotels.find(
      (h) => h.slug.toLowerCase() === hotelSlug.trim().toLowerCase()
    );
    if (!hotel) return { status: 'not_found' };

    const room = db.rooms.find(
      (r) =>
        r.hotelId === hotel.id &&
        r.roomCode.toLowerCase() === roomCode.trim().toLowerCase()
    );
    if (!room) return { status: 'not_found' };

    const qrLink = db.qrLinks.find(
      (q) => q.hotelId === hotel.id && q.roomId === room.id && q.token === room.qrToken
    );

    if (!hotel.isActive || !room.isActive || !qrLink || qrLink.status !== 'active') {
      return { status: 'inactive', hotel, room };
    }

    return { status: 'ok', hotel, room, qrLink };
  },

  resolveByToken(token: string): RoomResolution {
    const db = storageAdapter.readDb();
    const qrLink = db.qrLinks.find((q) => q.token === token.trim());
    if (!qrLink) return { status: 'not_found' };

    const hotel = db.hotels.find((h) => h.id === qrLink.hotelId);
    const room = db.rooms.find((r) => r.id === qrLink.roomId);
    if (!hotel || !room) return { status: 'not_found' };

    if (
      !hotel.isActive ||
      !room.isActive ||
      qrLink.status !== 'active' ||
      room.qrToken !== qrLink.token
    ) {
      return { status: 'inactive', hotel, room };
    }

    return { status: 'ok', hotel, room, qrLink };
  },

  getMenuForHotel(hotelId: string): { categories: MenuCategory[]; items: MenuItem[] } {
    const db = storageAdapter.readDb();
    const categories = db.categories
      .filter((c) => c.hotelId === hotelId)
      .sort((a, b) => a.sortOrder - b.sortOrder);
    const items = db.menuItems.filter((item) => item.hotelId === hotelId);
    return { categories, items };
  },

  getOrderByNumber(hotelSlug: string, roomCode: string, orderNumber: string): Order | null {
    const db = storageAdapter.readDb();
    const hotel = db.hotels.find((h) => h.slug === hotelSlug);
    if (!hotel) return null;
    const order = db.orders.find(
      (o) =>
        o.hotelId === hotel.id &&
        o.roomCodeSnapshot === roomCode &&
        o.orderNumber.toLowerCase() === orderNumber.toLowerCase()
    );
    return order ?? null;
  },

  submitOrder(input: SubmitOrderInput): SubmitOrderResult {
    if (input.simulateError) {
      return { ok: false, errorCode: 'SIMULATED_NETWORK_ERROR' };
    }

    if (input.clientRequestId && processedClientRequestIds.has(input.clientRequestId)) {
      const existing = processedClientRequestIds.get(input.clientRequestId)!;
      return { ok: true, order: existing };
    }

    if (!input.items || input.items.length === 0) {
      return { ok: false, errorCode: 'EMPTY_CART' };
    }

    const resolution = this.resolveRoom(input.hotelSlug, input.roomCode);
    if (resolution.status !== 'ok') {
      return { ok: false, errorCode: 'ROOM_INVALID_OR_INACTIVE' };
    }

    const { hotel, room, qrLink } = resolution;
    const db = storageAdapter.readDb();

    const unavailableItemIds: string[] = [];
    const orderId = generateId('ord');
    const orderItems: OrderItem[] = [];
    let computedTotal = 0;

    for (const cartItem of input.items) {
      if (
        !Number.isInteger(cartItem.quantity) ||
        cartItem.quantity < 1 ||
        cartItem.quantity > MAX_ITEM_QTY
      ) {
        return { ok: false, errorCode: 'INVALID_QUANTITY' };
      }

      const menuItem = db.menuItems.find(
        (m) => m.id === cartItem.menuItemId && m.hotelId === hotel.id
      );
      if (!menuItem) {
        return { ok: false, errorCode: 'ITEM_NOT_FOUND' };
      }

      if (!menuItem.isAvailable) {
        unavailableItemIds.push(menuItem.id);
        continue;
      }

      const lineTotal = menuItem.priceETB * cartItem.quantity;
      computedTotal += lineTotal;

      orderItems.push({
        id: generateId('oi'),
        orderId,
        menuItemId: menuItem.id,
        nameSnapshotEn: menuItem.nameEn,
        nameSnapshotAm: menuItem.nameAm || menuItem.nameEn,
        priceSnapshot: menuItem.priceETB,
        quantity: cartItem.quantity,
        itemNote: cartItem.itemNote ? sanitizeText(cartItem.itemNote, 200) : undefined,
      });
    }

    if (unavailableItemIds.length > 0) {
      return { ok: false, errorCode: 'UNAVAILABLE_ITEMS', unavailableItemIds };
    }

    if (
      typeof input.expectedTotalETB === 'number' &&
      Math.abs(input.expectedTotalETB - computedTotal) > 0.01
    ) {
      return {
        ok: false,
        errorCode: 'PRICE_CHANGED',
        updatedTotalETB: computedTotal,
      };
    }

    // Generate sequential readable order number (RB-1042, etc.)
    const maxNum = db.orders.reduce((max, o) => {
      const m = o.orderNumber.match(/\d+/);
      const parsed = m ? parseInt(m[0], 10) : 1000;
      return parsed > max ? parsed : max;
    }, 1041);
    const orderNumber = `RB-${maxNum + 1}`;
    const createdAt = new Date().toISOString();

    const newOrder: Order = {
      id: orderId,
      orderNumber,
      hotelId: hotel.id, // Always attached from QR-resolved hotel
      roomId: room.id, // Always attached from QR-resolved room
      roomNumberSnapshot: room.roomNumber,
      roomCodeSnapshot: room.roomCode,
      qrTokenSnapshot: qrLink.token,
      guestEnteredRoom: input.guestEnteredRoom
        ? sanitizeText(input.guestEnteredRoom, 30) || undefined
        : undefined,
      generalNote: input.generalNote
        ? sanitizeText(input.generalNote, 300) || undefined
        : undefined,
      paymentMethod: 'pay_at_hotel',
      status: 'New',
      totalETB: computedTotal,
      createdAt,
      language: input.language,
      items: orderItems,
      statusHistory: [
        {
          id: generateId('ose'),
          orderId,
          status: 'New',
          changedBy: 'Guest QR Order',
          changedAt: createdAt,
        },
      ],
    };

    const nextDb = {
      ...db,
      orders: [newOrder, ...db.orders],
    };
    storageAdapter.writeDb(nextDb);
    storageAdapter.clearCart(hotel.slug, room.roomCode);

    if (input.clientRequestId) {
      processedClientRequestIds.set(input.clientRequestId, newOrder);
    }

    return { ok: true, order: newOrder };
  },
};
