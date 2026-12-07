export type RoomType = 'STANDARD' | 'DELUXE' | 'SUITE' | 'PENTHOUSE' | string;

export interface Room {
  id: number;
  hotelId: number;
  hotelName?: string;
  roomNumber: string;
  roomType: RoomType;
  capacity: number;
  pricePerNight: number;
  available: boolean;
  facilities?: string[] | string;
  description?: string;
  imageUrl?: string;
}

export interface Hotel {
  id: number;
  name: string;
  location: string;
  description: string;
  amenities: string[] | string;
  imageUrl?: string;
  galleryImages?: string[];
  rating?: number;
  startingPrice?: number;
  rooms?: Room[];
}

export interface HotelPayload {
  name: string;
  location: string;
  description: string;
  amenities: string[];
  imageUrl: string;
  rating?: number;
}

export interface RoomPayload {
  hotelId: number;
  roomNumber: string;
  roomType: string;
  capacity: number;
  pricePerNight: number;
  available: boolean;
  facilities?: string[];
}

export type SortOrder = 'recommended' | 'price-asc' | 'price-desc' | 'rating-desc';

export interface HotelSearchFilters {
  location: string;
  minPrice?: number;
  maxPrice?: number;
  roomType?: string;
  minRating?: number;
  sortBy: SortOrder;
}
