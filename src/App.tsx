import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { I18nProvider } from './i18n/I18nContext';
import { ThemeProvider } from './theme/ThemeContext';
import { HomePage } from './pages/HomePage';
import { GuestLayout } from './pages/guest/GuestLayout';
import { GuestMenuPage } from './pages/guest/GuestMenuPage';
import { GuestCartPage } from './pages/guest/GuestCartPage';
import { GuestCheckoutPage } from './pages/guest/GuestCheckoutPage';
import { GuestConfirmationPage } from './pages/guest/GuestConfirmationPage';
import { TokenRedirectPage } from './pages/guest/TokenRedirectPage';
import { StaffLoginPage } from './pages/staff/StaffLoginPage';
import { StaffLayout } from './pages/staff/StaffLayout';
import { StaffOrdersPage } from './pages/staff/StaffOrdersPage';
import { StaffOrderDetailPage } from './pages/staff/StaffOrderDetailPage';
import { StaffMenuPage } from './pages/staff/StaffMenuPage';
import { StaffRoomsPage } from './pages/staff/StaffRoomsPage';
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { AdminLayout } from './pages/admin/AdminLayout';
import { AdminHotelsPage } from './pages/admin/AdminHotelsPage';
import { AdminHotelDetailPage } from './pages/admin/AdminHotelDetailPage';
import { AdminStaffPage } from './pages/admin/AdminStaffPage';

export const App: React.FC = () => {
  return (
    <ThemeProvider>
      <I18nProvider>
        <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomePage />} />

          {/* Token-based QR route */}
          <Route path="/r/:token" element={<TokenRedirectPage />} />

          {/* Guest Room QR Ordering Routes */}
          <Route path="/order/:hotelSlug/:roomCode" element={<GuestLayout />}>
            <Route index element={<GuestMenuPage />} />
            <Route path="cart" element={<GuestCartPage />} />
            <Route path="checkout" element={<GuestCheckoutPage />} />
            <Route path="confirmation/:orderNumber" element={<GuestConfirmationPage />} />
          </Route>

          {/* Hotel Staff Routes */}
          <Route path="/staff/login" element={<StaffLoginPage />} />
          <Route path="/staff" element={<StaffLayout />}>
            <Route index element={<Navigate to="/staff/orders" replace />} />
            <Route path="orders" element={<StaffOrdersPage />} />
            <Route path="orders/:id" element={<StaffOrderDetailPage />} />
            <Route path="menu" element={<StaffMenuPage />} />
            <Route path="rooms" element={<StaffRoomsPage />} />
          </Route>

          {/* Platform Admin Routes */}
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Navigate to="/admin/hotels" replace />} />
            <Route path="hotels" element={<AdminHotelsPage />} />
            <Route path="hotels/:id" element={<AdminHotelDetailPage />} />
            <Route path="staff" element={<AdminStaffPage />} />
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </I18nProvider>
    </ThemeProvider>
  );
};

export default App;
