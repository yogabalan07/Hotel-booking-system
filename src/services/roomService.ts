import { apiClient } from './apiClient';
import type { Room } from '../types';

export const roomService = {
  async getRoomsByHotel(hotelId: number | string): Promise<Room[]> {
    const response = await apiClient.get<Room[]>(`/hotels/${hotelId}/rooms`);
    return Array.isArray(response.data) ? response.data : [];
  },

  async getAvailableRooms(
    hotelId: number | string,
    checkIn: string,
    checkOut: string
  ): Promise<Room[]> {
    const response = await apiClient.get<Room[]>('/rooms/available', {
      params: {
        hotelId,
        checkIn,
        checkOut,
      },
    });
    return Array.isArray(response.data) ? response.data : [];
  },
};
