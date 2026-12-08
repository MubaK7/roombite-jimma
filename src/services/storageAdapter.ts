import { createSeedDatabase, DEMO_DB_VERSION } from '../data/seedData';
import { CartState, DatabaseState, Language } from '../types/models';

const DB_KEY = 'roombite_jimma_db_v1';
const SESSION_KEY = 'roombite_jimma_session_v1';
const LANG_KEY = 'roombite_jimma_lang_v1';
const CART_PREFIX = 'roombite_jimma_cart_v1_';

export interface SessionData {
  userId: string;
  loggedInAt: string;
}

const listeners = new Set<() => void>();

function notifyListeners() {
  listeners.forEach((fn) => {
    try {
      fn();
    } catch {
      // Ignore subscriber errors
    }
  });
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === DB_KEY || event.key === SESSION_KEY) {
      notifyListeners();
    }
  });
}

export const storageAdapter = {
  subscribe(callback: () => void): () => void {
    listeners.add(callback);
    return () => {
      listeners.delete(callback);
    };
  },

  readDb(): DatabaseState {
    try {
      const raw = localStorage.getItem(DB_KEY);
      if (!raw) {
        const seeded = createSeedDatabase();
        localStorage.setItem(DB_KEY, JSON.stringify(seeded));
        return seeded;
      }
      const parsed = JSON.parse(raw) as DatabaseState;
      if (!parsed || parsed.version !== DEMO_DB_VERSION || !Array.isArray(parsed.hotels)) {
        const seeded = createSeedDatabase();
        localStorage.setItem(DB_KEY, JSON.stringify(seeded));
        return seeded;
      }
      return parsed;
    } catch {
      const seeded = createSeedDatabase();
      try {
        localStorage.setItem(DB_KEY, JSON.stringify(seeded));
      } catch {
        // Ignore quota errors in restricted environments
      }
      return seeded;
    }
  },

  writeDb(next: DatabaseState): void {
    localStorage.setItem(DB_KEY, JSON.stringify(next));
    notifyListeners();
  },

  resetDemoDb(): DatabaseState {
    const seeded = createSeedDatabase();
    localStorage.setItem(DB_KEY, JSON.stringify(seeded));
    // Clear carts on reset
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i += 1) {
        const key = localStorage.key(i);
        if (key && key.startsWith(CART_PREFIX)) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach((k) => localStorage.removeItem(k));
    } catch {
      // ignore
    }
    notifyListeners();
    return seeded;
  },

  readSession(): SessionData | null {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as SessionData;
    } catch {
      return null;
    }
  },

  writeSession(session: SessionData | null): void {
    if (!session) {
      localStorage.removeItem(SESSION_KEY);
    } else {
      localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    }
    notifyListeners();
  },

  readLanguage(): Language {
    try {
      const val = localStorage.getItem(LANG_KEY);
      return val === 'am' ? 'am' : 'en';
    } catch {
      return 'en';
    }
  },

  writeLanguage(lang: Language): void {
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch {
      // ignore
    }
  },

  readCart(hotelSlug: string, roomCode: string): CartState {
    const key = `${CART_PREFIX}${hotelSlug}__${roomCode}`;
    const empty: CartState = {
      hotelSlug,
      roomCode,
      items: [],
      generalNote: '',
      guestEnteredRoom: '',
    };
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return empty;
      const parsed = JSON.parse(raw) as CartState;
      if (!parsed || !Array.isArray(parsed.items)) return empty;
      return parsed;
    } catch {
      return empty;
    }
  },

  writeCart(cart: CartState): void {
    const key = `${CART_PREFIX}${cart.hotelSlug}__${cart.roomCode}`;
    try {
      localStorage.setItem(key, JSON.stringify(cart));
    } catch {
      // ignore
    }
  },

  clearCart(hotelSlug: string, roomCode: string): void {
    const key = `${CART_PREFIX}${hotelSlug}__${roomCode}`;
    try {
      localStorage.removeItem(key);
    } catch {
      // ignore
    }
  },
};
