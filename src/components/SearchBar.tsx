import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, MapPin, Search, Users } from 'lucide-react';
import { getDefaultStayDates, validateStayDates } from '../utils/bookingMath';

interface SearchBarProps {
  initialLocation?: string;
  initialCheckIn?: string;
  initialCheckOut?: string;
  initialGuests?: number;
  onSearchSubmit?: (params: {
    location: string;
    checkIn: string;
    checkOut: string;
    guests: number;
  }) => void;
  variant?: 'hero' | 'compact';
}

export function SearchBar({
  initialLocation = '',
  initialCheckIn,
  initialCheckOut,
  initialGuests = 2,
  onSearchSubmit,
  variant = 'hero',
}: SearchBarProps) {
  const navigate = useNavigate();
  const defaults = getDefaultStayDates();

  const [location, setLocation] = useState(initialLocation);
  const [checkIn, setCheckIn] = useState(initialCheckIn || defaults.checkIn);
  const [checkOut, setCheckOut] = useState(initialCheckOut || defaults.checkOut);
  const [guests, setGuests] = useState(initialGuests);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateStayDates(checkIn, checkOut);
    if (!validation.valid) {
      setError(validation.error || 'Please choose valid check-in and check-out dates.');
      return;
    }
    setError(null);

    const payload = {
      location: location.trim(),
      checkIn,
      checkOut,
      guests,
    };

    if (onSearchSubmit) {
      onSearchSubmit(payload);
      return;
    }

    const params = new URLSearchParams();
    if (payload.location) params.set('location', payload.location);
    params.set('checkIn', payload.checkIn);
    params.set('checkOut', payload.checkOut);
    params.set('guests', String(payload.guests));
    navigate(`/hotels?${params.toString()}`);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={`rounded-2xl border border-slate-200 bg-white p-3 sm:p-4 ${
        variant === 'hero' ? 'shadow-xl' : 'shadow-sm'
      }`}
      noValidate
    >
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-[2.2fr_1.25fr_1.25fr_1fr_auto] lg:items-end">
        <div>
          <label
            htmlFor="search-location"
            className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700"
          >
            <MapPin className="h-3.5 w-3.5 text-teal-600" aria-hidden="true" />
            Destination or hotel
          </label>
          <input
            id="search-location"
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Where are you traveling?"
            className="w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="search-checkin"
            className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700"
          >
            <Calendar className="h-3.5 w-3.5 text-teal-600" aria-hidden="true" />
            Check-in
          </label>
          <input
            id="search-checkin"
            type="date"
            value={checkIn}
            onChange={(e) => setCheckIn(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-sm text-slate-900 tabular-nums focus:border-teal-600 focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="search-checkout"
            className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700"
          >
            <Calendar className="h-3.5 w-3.5 text-teal-600" aria-hidden="true" />
            Check-out
          </label>
          <input
            id="search-checkout"
            type="date"
            value={checkOut}
            onChange={(e) => setCheckOut(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-sm text-slate-900 tabular-nums focus:border-teal-600 focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="search-guests"
            className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700"
          >
            <Users className="h-3.5 w-3.5 text-teal-600" aria-hidden="true" />
            Guests
          </label>
          <select
            id="search-guests"
            value={guests}
            onChange={(e) => setGuests(Number(e.target.value))}
            className="w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-sm text-slate-900 tabular-nums focus:border-teal-600 focus:bg-white focus:outline-none"
          >
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <option key={n} value={n}>
                {n} {n === 1 ? 'Guest' : 'Guests'}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2 lg:col-span-1">
          <button
            type="submit"
            aria-label="Search hotels"
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-teal-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 transition-colors whitespace-nowrap shrink-0"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            <span>Search</span>
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-2.5 text-xs font-medium text-rose-600">
          {error}
        </p>
      )}
    </form>
  );
}
