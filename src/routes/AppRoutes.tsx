import { Route, Routes } from 'react-router-dom';
import { AdminLayout, CustomerLayout } from '../layouts';
import { ProtectedRoute } from './ProtectedRoute';

import { HomePage } from '../pages/customer/HomePage';
import { HotelSearchPage } from '../pages/customer/HotelSearchPage';
import { HotelDetailsPage } from '../pages/customer/HotelDetailsPage';
import { BookingPage } from '../pages/customer/BookingPage';
import { CustomerDashboardPage } from '../pages/customer/CustomerDashboardPage';

import { LoginPage } from '../pages/auth/LoginPage';
import { RegisterPage } from '../pages/auth/RegisterPage';

import { AdminDashboardPage } from '../pages/admin/AdminDashboardPage';
import { ManageHotelsPage } from '../pages/admin/ManageHotelsPage';
import { ManageRoomsPage } from '../pages/admin/ManageRoomsPage';
import { ManageBookingsPage } from '../pages/admin/ManageBookingsPage';
import { ManageCustomersPage } from '../pages/admin/ManageCustomersPage';
import { NotFoundPage } from '../pages/NotFoundPage';

export function AppRoutes() {
  return (
    <Routes>
      {/* Customer Website & Auth Routes */}
      <Route element={<CustomerLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/hotels" element={<HotelSearchPage />} />
        <Route path="/hotels/:id" element={<HotelDetailsPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        <Route
          path="/booking"
          element={
            <ProtectedRoute allowedRoles={['CUSTOMER', 'ADMIN']}>
              <BookingPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/my-bookings"
          element={
            <ProtectedRoute allowedRoles={['CUSTOMER', 'ADMIN']}>
              <CustomerDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<NotFoundPage />} />
      </Route>

      {/* Admin Dashboard Routes */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<AdminDashboardPage />} />
        <Route path="hotels" element={<ManageHotelsPage />} />
        <Route path="rooms" element={<ManageRoomsPage />} />
        <Route path="bookings" element={<ManageBookingsPage />} />
        <Route path="customers" element={<ManageCustomersPage />} />
      </Route>
    </Routes>
  );
}
