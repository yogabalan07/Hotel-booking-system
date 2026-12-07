export type BookingStatus = 'PENDING' | 'CONFIRMED' | 'CANCELLED';

export interface Booking {
  id: number;
  bookingReference?: string;
  hotelId?: number;
  hotelName: string;
  hotelLocation?: string;
  roomId: number;
  roomNumber?: string;
  roomType?: string;
  customerId?: number;
  customerName?: string;
  customerEmail?: string;
  checkInDate: string;
  checkOutDate: string;
  guests: number;
  numberOfNights?: number;
  pricePerNight?: number;
  totalPrice: number;
  status: BookingStatus;
  specialRequests?: string;
  createdAt?: string;
}

export interface CreateBookingRequest {
  hotelId: number;
  roomId: number;
  checkInDate: string;
  checkOutDate: string;
  guests: number;
  specialRequests?: string;
}

export interface AdminDashboardMetrics {
  totalHotels: number;
  totalRooms: number;
  totalCustomers: number;
  totalBookings: number;
  pendingBookings: number;
  confirmedBookings: number;
  cancelledBookings: number;
  totalRevenue: number;
}
