import type { Booking } from './booking';

export interface CustomerSummary {
  id: number;
  name: string;
  email: string;
  createdAt?: string;
  registrationDate?: string;
  totalBookings?: number;
  bookings?: Booking[];
}
