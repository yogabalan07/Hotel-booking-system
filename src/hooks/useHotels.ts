import { useCallback, useEffect, useState } from 'react';
import type { Hotel } from '../types';
import { hotelService } from '../services';
import { extractApiErrorMessage } from '../utils/apiError';

interface UseHotelsResult {
  hotels: Hotel[];
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

export function useHotels(searchLocation?: string): UseHotelsResult {
  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchHotels = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data =
        searchLocation && searchLocation.trim().length > 0
          ? await hotelService.searchHotels(searchLocation.trim())
          : await hotelService.getAllHotels();
      setHotels(data);
    } catch (err) {
      const parsed = extractApiErrorMessage(err, 'Failed to load hotels from server.');
      setError(parsed.message);
      setHotels([]);
    } finally {
      setLoading(false);
    }
  }, [searchLocation]);

  useEffect(() => {
    void fetchHotels();
  }, [fetchHotels]);

  return { hotels, loading, error, refetch: fetchHotels };
}
