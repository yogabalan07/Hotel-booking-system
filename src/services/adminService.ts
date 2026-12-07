import { apiClient } from './apiClient';
import type { Booking, Hotel, HotelPayload, Room, RoomPayload } from '../types';

export const adminService = {
  async getAllBookings(): Promise<Booking[]> {
    const response = await apiClient.get<Booking[]>('/admin/bookings');
    return Array.isArray(response.data) ? response.data : [];
  },

  async confirmBooking(id: number | string): Promise<Booking> {
    const response = await apiClient.patch<Booking>(`/admin/bookings/${id}/confirm`);
    return response.data;
  },

  async cancelBooking(id: number | string): Promise<Booking> {
    const response = await apiClient.patch<Booking>(`/admin/bookings/${id}/cancel`);
    return response.data;
  },

  async createHotel(payload: HotelPayload): Promise<Hotel> {
    const response = await apiClient.post<Hotel>('/admin/hotels', payload);
    return response.data;
  },

  async updateHotel(id: number | string, payload: HotelPayload): Promise<Hotel> {
    const response = await apiClient.put<Hotel>(`/admin/hotels/${id}`, payload);
    return response.data;
  },

  async deleteHotel(id: number | string): Promise<void> {
    await apiClient.delete(`/admin/hotels/${id}`);
  },

  async createRoom(payload: RoomPayload): Promise<Room> {
    const response = await apiClient.post<Room>('/admin/rooms', payload);
    return response.data;
  },

  async updateRoom(id: number | string, payload: RoomPayload): Promise<Room> {
    const response = await apiClient.put<Room>(`/admin/rooms/${id}`, payload);
    return response.data;
  },

  async deleteRoom(id: number | string): Promise<void> {
    await apiClient.delete(`/admin/rooms/${id}`);
  },
};
