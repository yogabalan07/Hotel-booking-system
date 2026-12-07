import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import {
  EmptyState,
  ErrorState,
  HotelCard,
  HotelCardSkeletonGrid,
  SearchBar,
} from '../../components';
import { useHotels } from '../../hooks';
import type { SortOrder } from '../../types';
import { filterAndSortHotels } from '../../utils/hotelFilters';

const ROOM_TYPE_OPTIONS = ['ALL', 'STANDARD', 'DELUXE', 'SUITE', 'PENTHOUSE'];

export function HotelSearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const urlLocation = searchParams.get('location') || '';
  const urlCheckIn = searchParams.get('checkIn') || '';
  const urlCheckOut = searchParams.get('checkOut') || '';
  const urlGuests = Number(searchParams.get('guests') || 2);

  const [minPrice, setMinPrice] = useState<string>('');
  const [maxPrice, setMaxPrice] = useState<string>('');
  const [roomType, setRoomType] = useState<string>('ALL');
  const [minRating, setMinRating] = useState<number>(0);
  const [sortBy, setSortBy] = useState<SortOrder>('recommended');

  const { hotels, loading, error, refetch } = useHotels(urlLocation);

  const handleSearchSubmit = (params: {
    location: string;
    checkIn: string;
    checkOut: string;
    guests: number;
  }) => {
    const next = new URLSearchParams();
    if (params.location) next.set('location', params.location);
    if (params.checkIn) next.set('checkIn', params.checkIn);
    if (params.checkOut) next.set('checkOut', params.checkOut);
    next.set('guests', String(params.guests));
    setSearchParams(next);
  };

  const resetAllFilters = () => {
    setMinPrice('');
    setMaxPrice('');
    setRoomType('ALL');
    setMinRating(0);
    setSortBy('recommended');
    if (urlLocation) {
      const next = new URLSearchParams(searchParams);
      next.delete('location');
      setSearchParams(next);
    }
  };

  const filteredHotels = useMemo(() => {
    return filterAndSortHotels(hotels, {
      location: urlLocation,
      minPrice: minPrice ? Number(minPrice) : undefined,
      maxPrice: maxPrice ? Number(maxPrice) : undefined,
      roomType: roomType !== 'ALL' ? roomType : undefined,
      minRating: minRating > 0 ? minRating : undefined,
      sortBy,
    });
  }, [hotels, urlLocation, minPrice, maxPrice, roomType, minRating, sortBy]);

  const stayQueryString = useMemo(() => {
    const next = new URLSearchParams();
    if (urlCheckIn) next.set('checkIn', urlCheckIn);
    if (urlCheckOut) next.set('checkOut', urlCheckOut);
    if (urlGuests) next.set('guests', String(urlGuests));
    return next.toString();
  }, [urlCheckIn, urlCheckOut, urlGuests]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
          Property Directory
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold text-navy-900 sm:text-4xl">
          Explore Hotels
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Filter properties by location, nightly rate, room category, and guest rating.
        </p>
      </div>

      <div className="mt-6">
        <SearchBar
          initialLocation={urlLocation}
          initialCheckIn={urlCheckIn || undefined}
          initialCheckOut={urlCheckOut || undefined}
          initialGuests={Number.isFinite(urlGuests) && urlGuests > 0 ? urlGuests : 2}
          onSearchSubmit={handleSearchSubmit}
          variant="compact"
        />
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Filter Sidebar */}
        <aside className="lg:col-span-3">
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-navy-900">
                <SlidersHorizontal className="h-4 w-4 text-teal-600" aria-hidden="true" />
                <span>Filters</span>
              </div>
              <button
                type="button"
                onClick={resetAllFilters}
                className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:text-teal-800"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset
              </button>
            </div>

            <div>
              <h2 className="text-xs font-semibold text-slate-700">
                Price Range (Per Night)
              </h2>
              <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                <div>
                  <label htmlFor="filter-min-price" className="text-xs text-slate-600">
                    Min ($)
                  </label>
                  <input
                    id="filter-min-price"
                    type="number"
                    min={0}
                    value={minPrice}
                    onChange={(e) => setMinPrice(e.target.value)}
                    placeholder="0"
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm tabular-nums focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="filter-max-price" className="text-xs text-slate-600">
                    Max ($)
                  </label>
                  <input
                    id="filter-max-price"
                    type="number"
                    min={0}
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                    placeholder="Any"
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm tabular-nums focus:border-teal-600 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div>
              <label
                htmlFor="filter-room-type"
                className="block text-xs font-semibold text-slate-700"
              >
                Room Type
              </label>
              <select
                id="filter-room-type"
                value={roomType}
                onChange={(e) => setRoomType(e.target.value)}
                className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
              >
                {ROOM_TYPE_OPTIONS.map((type) => (
                  <option key={type} value={type}>
                    {type === 'ALL' ? 'All Room Types' : type}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="filter-rating"
                className="block text-xs font-semibold text-slate-700"
              >
                Minimum Rating
              </label>
              <select
                id="filter-rating"
                value={minRating}
                onChange={(e) => setMinRating(Number(e.target.value))}
                className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
              >
                <option value={0}>Any rating</option>
                <option value={3.5}>3.5+ stars</option>
                <option value={4}>4.0+ stars</option>
                <option value={4.5}>4.5+ stars</option>
              </select>
            </div>
          </div>
        </aside>

        {/* Results Grid */}
        <div className="lg:col-span-9">
          <div className="mb-5 flex flex-col justify-between gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-center">
            <p className="text-sm text-slate-600 tabular-nums">
              {loading ? (
                'Searching hotels...'
              ) : (
                <>
                  Showing <span className="font-semibold text-navy-900">{filteredHotels.length}</span>{' '}
                  {filteredHotels.length === 1 ? 'property' : 'properties'}
                  {urlLocation ? (
                    <>
                      {' '}
                      matching <span className="font-semibold text-navy-900">“{urlLocation}”</span>
                    </>
                  ) : null}
                </>
              )}
            </p>

            <div className="flex items-center gap-2">
              <label htmlFor="sort-hotels" className="text-xs font-medium text-slate-600 shrink-0">
                Sort by
              </label>
              <select
                id="sort-hotels"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOrder)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
              >
                <option value="recommended">Recommended</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="rating-desc">Highest Rated</option>
              </select>
            </div>
          </div>

          {loading ? (
            <HotelCardSkeletonGrid count={6} />
          ) : error ? (
            <ErrorState
              title="Unable to search hotels"
              message={error}
              onRetry={() => void refetch()}
            />
          ) : filteredHotels.length === 0 ? (
            <EmptyState
              title="No matching hotels found"
              description="Try widening your price range, clearing the room type filter, or searching a broader destination."
              action={
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white hover:bg-navy-800 transition-colors"
                >
                  Clear All Filters
                </button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {filteredHotels.map((hotel) => (
                <HotelCard
                  key={hotel.id}
                  hotel={hotel}
                  searchQueryString={stayQueryString}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
