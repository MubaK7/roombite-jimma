# RoomBite Jimma — QR Room Ordering Prototype

RoomBite Jimma is a mobile-first, bilingual (English and Amharic) QR-code hotel food and drink ordering platform prototype designed for hotels in Jimma, Ethiopia.

> **Demo Disclaimer:** All hotel names (`Demo Hotel Jimma (Sample)`, `Sample Coffee Lodge (Demo)`), menus, ETB prices, rooms, and staff accounts in this prototype are **sample demo content**. No real hotel has partnered with or endorsed RoomBite Jimma.

---

## Requirements

- **Node.js:** v18+ (tested with Node.js v26.13.1 and npm 11.20.0)

## Install & Run

```bash
npm install
npm run dev
```

Then open the URL printed by Vite (typically `http://localhost:5173`).

To run typechecking, production build, and automated tests:

```bash
npm run build
npm test
```

---

## Deploying on Render

This repository includes a `render.yaml` Blueprint configured as a Render **Static Site** with an SPA rewrite rule (`/* -> /index.html`) so direct room QR URLs (such as `/order/demo-hotel/room-204`) and staff/admin routes work on page refresh:

- **Build Command:** `npm install && npm run build`
- **Publish Directory:** `dist`
- **Rewrite Rule:** `/*` → `/index.html`

In Render, choose **New → Blueprint** (or **New → Static Site**) and connect your GitHub repository.

---

## Demo Logins (Prototype Only)

### Hotel Staff Accounts
| Hotel | Username | Password | Login URL |
|---|---|---|---|
| Demo Hotel Jimma (Sample) | `demo-staff` | `demo123` | `/staff/login` |
| Sample Coffee Lodge (Demo) | `lodge-staff` | `demo123` | `/staff/login` |

> Each staff account is strictly scoped to its own hotel and cannot view another hotel's orders, menu, or rooms.

### Platform Administrator
| Role | Username | Password | Login URL |
|---|---|---|---|
| Platform Admin (Demo) | `admin` | `admin123` | `/admin/login` |

---

## How to Test a Room-Specific QR URL

1. Open `/order/demo-hotel/room-204` directly (or click **Open Room 204** on `/`).
2. Confirm that **Demo Hotel Jimma (Sample)** and **Your room: 204** appear automatically without typing anything.
3. Add available menu items, optionally attach an item note, open Cart → Checkout, optionally type a note or extra room text, and tap **Place order** with **Pay at the hotel**.
4. Open `/staff/login` (in the same browser or a second tab — cross-tab updates sync automatically), sign in as `demo-staff` / `demo123`, and verify the new order appears at the top of **Orders** under **Room 204** (with any `guestEnteredRoom` shown separately without replacing the QR-linked room).
5. Advance the order status (`Accepted` → `Preparing` → `Ready` → `Delivered`) and verify the status history updates.

Additional test URLs:
- Token route: `/r/demo-hotel-r204-x7q3`
- Deactivated room QR: `/order/demo-hotel/room-205`
- Unknown QR URL: `/order/demo-hotel/room-999`

---

## Language Switching & Translations

- A pill language switcher (`EN` | `አማ`) appears in the header across guest pages, the staff dashboard, and the platform admin portal. English is the default, and the selected language persists in `localStorage`.
- Interface strings live in:
  - `src/i18n/en.json`
  - `src/i18n/am.json`
- Menu categories and items store both English (`nameEn`, `descriptionEn`) and Amharic (`nameAm`, `descriptionAm`) fields. If an Amharic field is empty, English is shown automatically as a fallback.
- *Note:* Sample Amharic translations should be reviewed by a native speaker before live hotel demos.

---

## How to Replace the Sample Hotel with Real Data

1. Sign in as Platform Admin at `/admin/login` (`admin` / `admin123`).
2. Create a new hotel (or edit the existing hotel) with the hotel's real name, URL slug, initials/logo, and reception phone, and uncheck **Mark as Demo / Sample content**.
3. Open **Manage rooms, menu & QR** for that hotel to add rooms, generate unique QR codes, and enter the real bilingual menu and ETB prices.
4. Go to **Staff Accounts** (`/admin/staff`) to create staff credentials scoped to that hotel.
5. For permanent code-level seed changes, edit `src/data/seedData.ts`.

---

## Project Structure

```text
src/
├── components/        # DemoBanner, LanguageSwitcher, StatusChip, QRCodeCard, PrintableStickerModal
├── data/              # seedData.ts (sample Jimma hotel, rooms, menu, demo orders & users)
├── i18n/              # en.json, am.json, I18nContext.tsx
├── pages/
│   ├── guest/         # GuestLayout, GuestMenuPage, GuestCartPage, GuestCheckoutPage, GuestConfirmationPage, TokenRedirectPage
│   ├── staff/         # StaffLoginPage, StaffLayout, StaffOrdersPage, StaffOrderDetailPage, StaffMenuPage, StaffRoomsPage
│   ├── admin/         # AdminLoginPage, AdminLayout, AdminHotelsPage, AdminHotelDetailPage, AdminStaffPage
│   └── HomePage.tsx   # Prototype Demo Hub
├── services/          # storageAdapter.ts, authService.ts, guestService.ts, staffService.ts, adminService.ts
├── styles/            # index.css (mobile-first hospitality theme + print styles)
└── types/             # models.ts (TypeScript interfaces matching production schema)
```

---

## Local Storage & Resetting Demo Data

This prototype persists all state in the browser's `localStorage` via `src/services/storageAdapter.ts`:
- `roombite_jimma_db_v1`: Hotels, rooms, QR links, QR audit logs, categories, menu items, orders, and users.
- `roombite_jimma_session_v1`: Active demo staff/admin session.
- `roombite_jimma_lang_v1`: Selected language (`en` or `am`).
- `roombite_jimma_theme_v1`: Selected theme (`light` or `dark`).
- `roombite_jimma_cart_v1_<hotelSlug>__<roomCode>`: Per-room guest cart.

To reset everything back to the initial seeded demo state, click **Reset demo data** on `/` or in the Platform Admin header (or clear `localStorage` in browser DevTools).

---

## What Must Be Connected or Secured Before Production

This prototype is **not secure for real production traffic**. Before launching with real hotels:

1. **Hosted Database:** Replace `storageAdapter` with a backend API backed by a relational database (e.g., PostgreSQL) enforcing foreign keys and unique constraints (`(hotelId, roomNumber)` and unique `qrToken`).
2. **Real Authentication:** Replace mock `demoPassword` checks with server-side authentication, strong password hashing (Argon2/bcrypt), signed HTTP-only session cookies or JWTs, password reset, and optional 2FA for platform admins.
3. **Server-Side Authorization:** Enforce role and `hotelId` scoping on every API endpoint on the server (never trust client-provided `hotelId` or user IDs).
4. **Non-Guessable QR Tokens & Rate Limiting:** Serve QR codes using long cryptographic random tokens (e.g., `/r/{randomToken}`) instead of guessable room slugs, and add IP/token rate limiting on order creation to prevent spam.
5. **Server-Side Validation & Sanitization:** Re-validate item availability, quantities, prices, and sanitize all text fields on the server.
6. **HTTPS & Security Headers:** Enforce HTTPS everywhere with secure cookies, CSP, and CSRF protection.
7. **Real-Time Updates & Notifications:** Replace `localStorage` `storage` events with WebSockets or Server-Sent Events (SSE) plus optional Telegram, SMS, or push notifications for incoming orders.
8. **Audit Logging, Backups & Privacy:** Persist immutable audit logs for order status changes, menu edits, and QR regenerations; set up automated database backups, retention policies, and a guest privacy notice.
9. **Hotel Commercial & Tax Readiness:** Finalize hotel agreements, confirm VAT/service charge handling on bills, and have all Amharic translations reviewed by a native speaker.
