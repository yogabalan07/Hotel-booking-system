import type { BookingStatus, Hotel, HotelSearchFilters } from '../types';

export function parseStringList(value: string[] | string | undefined | null): string[] {
  if (!value) return [];
  if (Array.isArray(value)) {
    return value.map((item) => item.trim()).filter(Boolean);
  }
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

export function getStartingPrice(hotel: Hotel): number | null {
  if (typeof hotel.startingPrice === 'number' && hotel.startingPrice > 0) {
    return hotel.startingPrice;
  }
  if (hotel.rooms && hotel.rooms.length > 0) {
    const prices = hotel.rooms
      .map((room) => room.pricePerNight)
      .filter((price) => typeof price === 'number' && price > 0);
    if (prices.length > 0) {
      return Math.min(...prices);
    }
  }
  return null;
}

export function filterAndSortHotels(
  hotels: Hotel[],
  filters: HotelSearchFilters
): Hotel[] {
  const query = filters.location.trim().toLowerCase();
  const roomTypeFilter = filters.roomType?.trim().toUpperCase();

  const filtered = hotels.filter((hotel) => {
    if (query) {
      const matchesText =
        hotel.location.toLowerCase().includes(query) ||
        hotel.name.toLowerCase().includes(query);
      if (!matchesText) return false;
    }

    if (typeof filters.minRating === 'number' && filters.minRating > 0) {
      const rating = hotel.rating ?? 0;
      if (rating < filters.minRating) return false;
    }

    const startPrice = getStartingPrice(hotel);
    if (typeof filters.minPrice === 'number' && filters.minPrice > 0) {
      if (startPrice === null || startPrice < filters.minPrice) return false;
    }
    if (typeof filters.maxPrice === 'number' && filters.maxPrice > 0) {
      if (startPrice === null || startPrice > filters.maxPrice) return false;
    }

    if (roomTypeFilter && roomTypeFilter !== 'ALL') {
      if (hotel.rooms && hotel.rooms.length > 0) {
        const hasType = hotel.rooms.some(
          (room) => room.roomType.toUpperCase() === roomTypeFilter
        );
        if (!hasType) return false;
      }
    }

    return true;
  });

  const sorted = [...filtered];
  if (filters.sortBy === 'price-asc') {
    sorted.sort((a, b) => {
      const pa = getStartingPrice(a) ?? Number.MAX_SAFE_INTEGER;
      const pb = getStartingPrice(b) ?? Number.MAX_SAFE_INTEGER;
      return pa - pb;
    });
  } else if (filters.sortBy === 'price-desc') {
    sorted.sort((a, b) => {
      const pa = getStartingPrice(a) ?? -1;
      const pb = getStartingPrice(b) ?? -1;
      return pb - pa;
    });
  } else if (filters.sortBy === 'rating-desc') {
    sorted.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
  }

  return sorted;
}

export function getBookingStatusMeta(status: BookingStatus): {
  label: string;
  classes: string;
} {
  switch (status) {
    case 'CONFIRMED':
      return {
        label: 'Confirmed',
        classes: 'text-teal-700 bg-teal-50 border-teal-200',
      };
    case 'PENDING':
      return {
        label: 'Pending Confirmation',
        classes: 'text-amber-800 bg-amber-50 border-amber-200',
      };
    case 'CANCELLED':
      return {
        label: 'Cancelled',
        classes: 'text-rose-700 bg-rose-50 border-rose-200',
      };
    default:
      return {
        label: status,
        classes: 'text-slate-700 bg-slate-50 border-slate-200',
      };
  }
}
