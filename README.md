# StayEase — Hotel Booking Management System (Frontend)

A complete React + TypeScript + Vite frontend for **StayEase**, connecting directly to a Spring Boot REST API for customer hotel discovery, real-time room availability, reservation checkout, customer booking management, and an administrative property & booking portal.

## Tech Stack

- **Framework**: React 19, TypeScript, Vite
- **Routing**: React Router DOM v7
- **HTTP Client**: Axios (centralized client with JWT Bearer interceptor & 401 session handling)
- **Forms & Validation**: React Hook Form + Zod
- **Styling & Icons**: Tailwind CSS v4 + Lucide React

## Project Structure

```text
src/
  components/    # Reusable UI cards, search bar, navbar, footer, dialogs, states
  context/       # AuthContext (JWT + role session) & ToastContext
  hooks/         # useAuth, useToast, useHotels
  layouts/       # CustomerLayout & AdminLayout
  pages/
    customer/    # HomePage, HotelSearchPage, HotelDetailsPage, BookingPage, CustomerDashboardPage
    admin/       # AdminDashboardPage, ManageHotelsPage, ManageRoomsPage, ManageBookingsPage, ManageCustomersPage
    auth/        # LoginPage, RegisterPage
  routes/        # AppRoutes & ProtectedRoute (Customer / Admin RBAC)
  services/      # apiClient, authService, hotelService, roomService, bookingService, adminService, customerService
  types/         # TypeScript domain interfaces
  utils/         # Pure date/pricing math, filter/sort helpers, JWT helpers, API error parser + unit tests
```

## Environment Variables

Configure your backend API URL in `.env` (see `.env.example`):

```env
VITE_API_BASE_URL="http://localhost:8080/api"
```

## Commands

```bash
# Install dependencies
npm install

# Run development server (port 3000)
npm run dev

# Run pure logic unit tests
npx --yes tsx --test src/utils/bookingMath.test.ts src/utils/hotelFilters.test.ts src/utils/authHelpers.test.ts

# Typecheck and production build
npm run lint
npm run build
```

## Connected REST API Endpoints

- **Auth**: `POST /auth/register`, `POST /auth/login`
- **Hotels & Rooms**: `GET /hotels`, `GET /hotels/{id}`, `GET /hotels/search?location=`, `GET /hotels/{hotelId}/rooms`, `GET /rooms/available?hotelId=&checkIn=&checkOut=`
- **Customer Bookings**: `POST /bookings`, `GET /bookings/my`, `GET /bookings/{id}`, `PATCH /bookings/{id}/cancel`
- **Admin Operations**: `GET /admin/bookings`, `PATCH /admin/bookings/{id}/confirm`, `PATCH /admin/bookings/{id}/cancel`, `POST /admin/hotels`, `PUT /admin/hotels/{id}`, `DELETE /admin/hotels/{id}`, `POST /admin/rooms`, `PUT /admin/rooms/{id}`, `DELETE /admin/rooms/{id}`, `GET /admin/customers`
