import { User, UserRole } from '../types/models';
import { storageAdapter } from './storageAdapter';

export interface AuthResult {
  ok: boolean;
  user?: User;
  errorCode?: 'INVALID_CREDENTIALS' | 'INACTIVE_ACCOUNT' | 'WRONG_PORTAL' | 'MISSING_HOTEL';
}

export const authService = {
  getCurrentUser(): User | null {
    const session = storageAdapter.readSession();
    if (!session) return null;
    const db = storageAdapter.readDb();
    const user = db.users.find((u) => u.id === session.userId && u.isActive);
    if (!user) return null;
    if (user.role === 'staff') {
      const hotel = db.hotels.find((h) => h.id === user.hotelId && h.isActive);
      if (!hotel) return null;
    }
    return user;
  },

  login(username: string, password: string, requiredRole?: UserRole): AuthResult {
    const cleanUser = username.trim().toLowerCase();
    const db = storageAdapter.readDb();
    const found = db.users.find((u) => u.username.toLowerCase() === cleanUser);

    if (!found || found.demoPassword !== password) {
      return { ok: false, errorCode: 'INVALID_CREDENTIALS' };
    }

    if (!found.isActive) {
      return { ok: false, errorCode: 'INACTIVE_ACCOUNT' };
    }

    if (requiredRole && found.role !== requiredRole) {
      return { ok: false, errorCode: 'WRONG_PORTAL' };
    }

    if (found.role === 'staff') {
      const hotel = db.hotels.find((h) => h.id === found.hotelId && h.isActive);
      if (!hotel) {
        return { ok: false, errorCode: 'MISSING_HOTEL' };
      }
    }

    storageAdapter.writeSession({
      userId: found.id,
      loggedInAt: new Date().toISOString(),
    });

    return { ok: true, user: found };
  },

  logout(): void {
    storageAdapter.writeSession(null);
  },
};
