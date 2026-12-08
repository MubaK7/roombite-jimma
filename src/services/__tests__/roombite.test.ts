import { beforeEach, describe, expect, it } from 'vitest';
import { authService } from '../authService';
import { guestService } from '../guestService';
import { staffService } from '../staffService';
import { storageAdapter } from '../storageAdapter';

// Minimal localStorage polyfill for Node test environment
const memStorage = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', {
  value: {
    getItem: (k: string) => (memStorage.has(k) ? memStorage.get(k)! : null),
    setItem: (k: string, v: string) => {
      memStorage.set(k, v);
    },
    removeItem: (k: string) => {
      memStorage.delete(k);
    },
    key: (i: number) => Array.from(memStorage.keys())[i] ?? null,
    get length() {
      return memStorage.size;
    },
    clear: () => memStorage.clear(),
  },
  configurable: true,
});

describe('RoomBite Jimma Prototype Services', () => {
  beforeEach(() => {
    memStorage.clear();
    storageAdapter.resetDemoDb();
  });

  it('resolves room-specific QR URL and rejects unknown or inactive rooms', () => {
    const okRes = guestService.resolveRoom('demo-hotel', 'room-204');
    expect(okRes.status).toBe('ok');
    if (okRes.status === 'ok') {
      expect(okRes.hotel.slug).toBe('demo-hotel');
      expect(okRes.room.roomNumber).toBe('204');
    }

    const inactiveRes = guestService.resolveRoom('demo-hotel', 'room-205');
    expect(inactiveRes.status).toBe('inactive');

    const unknownRes = guestService.resolveRoom('demo-hotel', 'room-999');
    expect(unknownRes.status).toBe('not_found');
  });

  it('prevents empty cart and unavailable item submission, and preserves QR-linked room even if guest enters another room', () => {
    const emptyRes = guestService.submitOrder({
      hotelSlug: 'demo-hotel',
      roomCode: 'room-204',
      items: [],
      language: 'en',
    });
    expect(emptyRes.ok).toBe(false);
    if (!emptyRes.ok) expect(emptyRes.errorCode).toBe('EMPTY_CART');

    const unavailRes = guestService.submitOrder({
      hotelSlug: 'demo-hotel',
      roomCode: 'room-204',
      items: [{ menuItemId: 'item-kitfo', quantity: 1, itemNote: '' }],
      language: 'en',
    });
    expect(unavailRes.ok).toBe(false);
    if (!unavailRes.ok) expect(unavailRes.errorCode).toBe('UNAVAILABLE_ITEMS');

    const orderRes = guestService.submitOrder({
      hotelSlug: 'demo-hotel',
      roomCode: 'room-204',
      items: [
        { menuItemId: 'item-fuul', quantity: 2, itemNote: 'Extra chili' },
        { menuItemId: 'item-jimma-coffee', quantity: 1, itemNote: '' },
      ],
      guestEnteredRoom: '999 (mistyped)',
      generalNote: 'Please knock gently',
      language: 'en',
      expectedTotalETB: 300,
    });
    expect(orderRes.ok).toBe(true);
    if (orderRes.ok) {
      expect(orderRes.order.roomNumberSnapshot).toBe('204');
      expect(orderRes.order.guestEnteredRoom).toBe('999 (mistyped)');
      expect(orderRes.order.paymentMethod).toBe('pay_at_hotel');
      expect(orderRes.order.totalETB).toBe(300);
      expect(orderRes.order.status).toBe('New');
    }
  });

  it('enforces strict multi-hotel isolation and order status lifecycle for staff', () => {
    const loginDemo = authService.login('demo-staff', 'demo123', 'staff');
    expect(loginDemo.ok).toBe(true);
    const demoStaff = loginDemo.user!;

    const demoOrders = staffService.getOrders(demoStaff);
    expect(demoOrders.every((o) => o.hotelId === 'hotel-demo-jimma')).toBe(true);

    // Hotel A staff cannot view Hotel B's order
    const forbiddenOrder = staffService.getOrderById(demoStaff, 'ord-lodge-2001');
    expect(forbiddenOrder).toBeNull();

    // Update status lifecycle New -> Accepted -> Preparing
    const targetOrder = demoOrders[0];
    if (targetOrder.status === 'New') {
      const accepted = staffService.updateOrderStatus(demoStaff, targetOrder.id, 'Accepted');
      expect(accepted.ok).toBe(true);
      if (accepted.ok) {
        expect(accepted.order.status).toBe('Accepted');
        expect(accepted.order.statusHistory.length).toBe(2);
      }
      // Cannot jump directly from Accepted to Delivered
      const invalidJump = staffService.updateOrderStatus(demoStaff, targetOrder.id, 'Delivered');
      expect(invalidJump.ok).toBe(false);
    }
  });
});
