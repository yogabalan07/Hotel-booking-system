import { apiClient } from './apiClient';
import type { Hotel, Room } from '../types';

export const hotelService = {
  async getAllHotels(): Promise<Hotel[]> {
    const response = await apiClient.get<Hotel[]>('/hotels');
    return Array.isArray(response.data) ? response.data : [];
  },

  async getHotelById(id: number | string): Promise<Hotel> {
    const response = await apiClient.get<Hotel>(`/hotels/${id}`);
    return response.data;
  },

  async searchHotels(location: string): Promise<Hotel[]> {
    const trimmed = location.trim();
    const response = await apiClient.get<Hotel[]>('/hotels/search', {
      params: trimmed ? { location: trimmed } : undefined,
    });
    return Array.isArray(response.data) ? response.data : [];
  },

  async getHotelRooms(hotelId: number | string): Promise<Room[]> {
    const response = await apiClient.get<Room[]>(`/hotels/${hotelId}/rooms`);
    return Array.isArray(response.data) ? response.data : [];
  },
};
