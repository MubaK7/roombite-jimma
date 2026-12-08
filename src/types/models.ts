export type Language = 'en' | 'am';

export type OrderStatus =
  | 'New'
  | 'Accepted'
  | 'Preparing'
  | 'Ready'
  | 'Delivered'
  | 'Cancelled';

export type UserRole = 'staff' | 'platform_admin';

export interface Hotel {
  id: string;
  slug: string;
  name: string;
  nameAm?: string;
  logoText: string;
  accentColor?: string;
  contactPhone: string;
  isDemo: boolean;
  isActive: boolean;
  createdAt: string;
}

export interface Room {
  id: string;
  hotelId: string;
  roomNumber: string;
  roomCode: string; // e.g., "room-204"
  qrToken: string;
  isActive: boolean;
}

export interface QRLink {
  id: string;
  hotelId: string;
  roomId: string;
  token: string;
  createdAt: string;
  status: 'active' | 'inactive';
}

export interface QRLinkAuditEvent {
  id: string;
  hotelId: string;
  roomId: string;
  action: 'created' | 'regenerated' | 'deactivated';
  oldToken?: string;
  newToken?: string;
  changedBy: string;
  changedAt: string;
}

export interface MenuCategory {
  id: string;
  hotelId: string;
  nameEn: string;
  nameAm: string;
  sortOrder: number;
}

export interface MenuItem {
  id: string;
  hotelId: string;
  categoryId: string;
  nameEn: string;
  nameAm: string;
  descriptionEn: string;
  descriptionAm: string;
  priceETB: number;
  isAvailable: boolean;
  isDemo: boolean;
}

export interface OrderItem {
  id: string;
  orderId: string;
  menuItemId: string;
  nameSnapshotEn: string;
  nameSnapshotAm: string;
  priceSnapshot: number;
  quantity: number;
  itemNote?: string;
}

export interface OrderStatusEvent {
  id: string;
  orderId: string;
  status: OrderStatus;
  changedBy: string;
  changedAt: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  hotelId: string;
  roomId: string;
  roomNumberSnapshot: string;
  roomCodeSnapshot: string;
  qrTokenSnapshot: string;
  guestEnteredRoom?: string;
  generalNote?: string;
  paymentMethod: 'pay_at_hotel';
  status: OrderStatus;
  totalETB: number;
  createdAt: string;
  language: Language;
  items: OrderItem[];
  statusHistory: OrderStatusEvent[];
}

export interface User {
  id: string;
  name: string;
  username: string;
  role: UserRole;
  hotelId?: string; // Required for staff; undefined for platform_admin
  demoPassword: string; // Prototype-only mock credential; replace with passwordHash on backend
  isActive: boolean;
}

export interface CartItem {
  menuItemId: string;
  quantity: number;
  itemNote: string;
}

export interface CartState {
  hotelSlug: string;
  roomCode: string;
  items: CartItem[];
  generalNote: string;
  guestEnteredRoom: string;
}

export interface DatabaseState {
  version: number;
  hotels: Hotel[];
  rooms: Room[];
  qrLinks: QRLink[];
  qrAuditLogs: QRLinkAuditEvent[];
  categories: MenuCategory[];
  menuItems: MenuItem[];
  orders: Order[];
  users: User[];
}
