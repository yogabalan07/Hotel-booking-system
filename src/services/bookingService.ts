import { apiClient } from './apiClient';
import type { Booking, CreateBookingRequest } from '../types';

export const bookingService = {
  async createBooking(payload: CreateBookingRequest): Promise<Booking> {
    const response = await apiClient.post<Booking>('/bookings', payload);
    return response.data;
  },

  async getMyBookings(): Promise<Booking[]> {
    const response = await apiClient.get<Booking[]>('/bookings/my');
    return Array.isArray(response.data) ? response.data : [];
  },

  async getBookingById(id: number | string): Promise<Booking> {
    const response = await apiClient.get<Booking>(`/bookings/${id}`);
    return response.data;
  },

  async cancelBooking(id: number | string): Promise<Booking> {
    const response = await apiClient.patch<Booking>(`/bookings/${id}/cancel`);
    return response.data;
  },
};
