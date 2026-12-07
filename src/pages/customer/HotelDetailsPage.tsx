import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  BedDouble,
  Calendar,
  Check,
  MapPin,
  Star,
  Users,
} from 'lucide-react';
import {
  EmptyState,
  ErrorState,
  HotelImage,
  LoadingSpinner,
} from '../../components';
import { hotelService, roomService } from '../../services';
import type { Hotel, Room } from '../../types';
import { extractApiErrorMessage } from '../../utils/apiError';
import {
  calculateNights,
  formatCurrency,
  getDefaultStayDates,
  validateStayDates,
} from '../../utils/bookingMath';
import { parseStringList } from '../../utils/hotelFilters';

export function HotelDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const defaults = getDefaultStayDates();
  const [checkIn, setCheckIn] = useState(searchParams.get('checkIn') || defaults.checkIn);
  const [checkOut, setCheckOut] = useState(searchParams.get('checkOut') || defaults.checkOut);
  const [guests, setGuests] = useState(Number(searchParams.get('guests') || 2));

  const [hotel, setHotel] = useState<Hotel | null>(null);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [loadingHotel, setLoadingHotel] = useState(true);
  const [loadingRooms, setLoadingRooms] = useState(true);
  const [hotelError, setHotelError] = useState<string | null>(null);
  const [roomsError, setRoomsError] = useState<string | null>(null);

  const loadHotel = useCallback(async () => {
    if (!id) return;
    setLoadingHotel(true);
    setHotelError(null);
    try {
      const data = await hotelService.getHotelById(id);
      setHotel(data);
    } catch (err) {
      const parsed = extractApiErrorMessage(err, 'Failed to load hotel details.');
      setHotelError(parsed.message);
      setHotel(null);
    } finally {
      setLoadingHotel(false);
    }
  }, [id]);

  const loadRooms = useCallback(async () => {
    if (!id) return;
    setLoadingRooms(true);
    setRoomsError(null);
    try {
      const dateCheck = validateStayDates(checkIn, checkOut);
      const data = dateCheck.valid
        ? await roomService.getAvailableRooms(id, checkIn, checkOut)
        : await roomService.getRoomsByHotel(id);
      setRooms(data);
    } catch (err) {
      const parsed = extractApiErrorMessage(err, 'Failed to load room inventory.');
      setRoomsError(parsed.message);
      setRooms([]);
    } finally {
      setLoadingRooms(false);
    }
  }, [id, checkIn, checkOut]);

  useEffect(() => {
    void loadHotel();
  }, [loadHotel]);

  useEffect(() => {
    void loadRooms();
  }, [loadRooms]);

  const galleryImages = useMemo(() => {
    if (!hotel) return [];
    const list: string[] = [];
    if (hotel.imageUrl) list.push(hotel.imageUrl);
    if (Array.isArray(hotel.galleryImages)) {
      hotel.galleryImages.forEach((img) => {
        if (img && !list.includes(img)) list.push(img);
      });
    }
    return list;
  }, [hotel]);

  const amenities = useMemo(() => parseStringList(hotel?.amenities), [hotel]);
  const dateValidation = validateStayDates(checkIn, checkOut);
  const nights = calculateNights(checkIn, checkOut);

  const handleSelectRoom = (room: Room) => {
    if (!hotel) return;
    const params = new URLSearchParams({
      hotelId: String(hotel.id),
      roomId: String(room.id),
      checkIn,
      checkOut,
      guests: String(Math.min(guests, room.capacity)),
    });
    navigate(`/booking?${params.toString()}`);
  };

  if (loadingHotel) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <LoadingSpinner label="Loading hotel details..." />
      </div>
    );
  }

  if (hotelError || !hotel) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <Link
          to="/hotels"
          className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-navy-900"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Explore Hotels
        </Link>
        <ErrorState
          title="Could not load hotel"
          message={hotelError || 'Hotel record was not found.'}
          onRetry={() => void loadHotel()}
        />
      </div>
    );
  }

  const activePhoto = galleryImages[activeImageIndex] || hotel.imageUrl;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/hotels"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-navy-900 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Explore Hotels
      </Link>

      {/* Header & Gallery */}
      <div className="mt-5 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
            <span className="inline-flex items-center gap-1 font-medium text-teal-700">
              <MapPin className="h-4 w-4" aria-hidden="true" />
              {hotel.location}
            </span>
            {typeof hotel.rating === 'number' && hotel.rating > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-semibold text-navy-900 tabular-nums">
                  <Star className="h-4 w-4 fill-amber-400 text-amber-400" aria-hidden="true" />
                  {hotel.rating.toFixed(1)} Guest Rating
                </span>
              </>
            )}
          </div>
          <h1 className="mt-2 font-display text-3xl font-bold text-navy-900 sm:text-4xl">
            {hotel.name}
          </h1>
        </div>
      </div>

      {/* Image Gallery */}
      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 lg:col-span-8 aspect-[16/10]">
          <HotelImage
            src={activePhoto}
            alt={hotel.name}
            className="h-full w-full object-cover"
          />
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/70 p-6 lg:col-span-4">
          <div>
            <h2 className="text-base font-semibold text-navy-900">About this property</h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">{hotel.description}</p>

            {amenities.length > 0 && (
              <div className="mt-6 border-t border-slate-200 pt-5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Property Amenities
                </h3>
                <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
                  {amenities.map((amenity) => (
                    <li key={amenity} className="flex items-center gap-2 text-sm text-slate-700">
                      <Check className="h-4 w-4 shrink-0 text-teal-600" aria-hidden="true" />
                      <span>{amenity}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {galleryImages.length > 1 && (
            <div className="mt-6 flex items-center gap-2 overflow-x-auto pt-4 border-t border-slate-200">
              {galleryImages.map((imgUrl, idx) => (
                <button
                  key={`${imgUrl}-${idx}`}
                  type="button"
                  onClick={() => setActiveImageIndex(idx)}
                  aria-label={`View gallery photo ${idx + 1}`}
                  className={`h-14 w-20 shrink-0 overflow-hidden rounded-lg border-2 transition-all ${
                    idx === activeImageIndex
                      ? 'border-teal-600 ring-2 ring-teal-600/20'
                      : 'border-transparent opacity-75 hover:opacity-100'
                  }`}
                >
                  <HotelImage src={imgUrl} alt={`${hotel.name} photo ${idx + 1}`} />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Availability & Room List */}
      <section className="mt-12 border-t border-slate-200 pt-10">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
              Room Selection
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-navy-900">
              Available Rooms
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Adjust your stay dates to check real-time room availability and rates.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-3 sm:grid-cols-3">
            <div>
              <label
                htmlFor="detail-checkin"
                className="mb-1 flex items-center gap-1 text-xs font-semibold text-slate-600"
              >
                <Calendar className="h-3.5 w-3.5 text-teal-600" aria-hidden="true" />
                Check-in
              </label>
              <input
                id="detail-checkin"
                type="date"
                value={checkIn}
                onChange={(e) => setCheckIn(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm tabular-nums focus:border-teal-600 focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="detail-checkout"
                className="mb-1 flex items-center gap-1 text-xs font-semibold text-slate-600"
              >
                <Calendar className="h-3.5 w-3.5 text-teal-600" aria-hidden="true" />
                Check-out
              </label>
              <input
                id="detail-checkout"
                type="date"
                value={checkOut}
                onChange={(e) => setCheckOut(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm tabular-nums focus:border-teal-600 focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="detail-guests"
                className="mb-1 flex items-center gap-1 text-xs font-semibold text-slate-600"
              >
                <Users className="h-3.5 w-3.5 text-teal-600" aria-hidden="true" />
                Guests
              </label>
              <select
                id="detail-guests"
                value={guests}
                onChange={(e) => setGuests(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm tabular-nums focus:border-teal-600 focus:outline-none"
              >
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <option key={n} value={n}>
                    {n} {n === 1 ? 'Guest' : 'Guests'}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {!dateValidation.valid && (
          <p role="alert" className="mt-3 text-sm font-medium text-rose-600">
            {dateValidation.error}
          </p>
        )}

        <div className="mt-6">
          {loadingRooms ? (
            <LoadingSpinner label="Checking room availability..." />
          ) : roomsError ? (
            <ErrorState
              title="Unable to load rooms"
              message={roomsError}
              onRetry={() => void loadRooms()}
            />
          ) : rooms.length === 0 ? (
            <EmptyState
              title="No rooms available for selected dates"
              description="Try adjusting your check-in and check-out dates or explore another property."
              icon={<BedDouble className="h-6 w-6" aria-hidden="true" />}
            />
          ) : (
            <div className="space-y-4">
              {rooms.map((room) => {
                const facilities = parseStringList(room.facilities);
                const exceedsCapacity = guests > room.capacity;
                const canBook = room.available && dateValidation.valid && !exceedsCapacity;

                return (
                  <div
                    key={room.id}
                    className="flex flex-col justify-between gap-6 rounded-xl border border-slate-200 bg-white p-6 transition-colors hover:border-slate-300 md:flex-row md:items-center"
                  >
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="font-mono font-medium text-teal-700">
                          Room {room.roomNumber}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>Up to {room.capacity} {room.capacity === 1 ? 'guest' : 'guests'}</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            room.available ? 'font-medium text-teal-700' : 'font-medium text-rose-600'
                          }
                        >
                          {room.available ? 'Available' : 'Unavailable'}
                        </span>
                      </div>

                      <h3 className="text-xl font-semibold text-navy-900">
                        {room.roomType} Room
                      </h3>

                      {facilities.length > 0 && (
                        <p className="text-sm text-slate-600">{facilities.join(' · ')}</p>
                      )}

                      {exceedsCapacity && (
                        <p className="text-xs font-medium text-amber-700">
                          Maximum capacity is {room.capacity} guests. Reduce guest count to select this room.
                        </p>
                      )}
                    </div>

                    <div className="flex flex-row items-center justify-between gap-6 border-t border-slate-100 pt-4 md:flex-col md:items-end md:border-t-0 md:pt-0">
                      <div className="md:text-right tabular-nums">
                        <p className="text-2xl font-bold text-navy-900">
                          {formatCurrency(room.pricePerNight)}
                          <span className="text-xs font-normal text-slate-500"> / night</span>
                        </p>
                        {nights > 0 && (
                          <p className="mt-0.5 text-xs text-slate-500">
                            {formatCurrency(room.pricePerNight * nights)} total for {nights}{' '}
                            {nights === 1 ? 'night' : 'nights'}
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        disabled={!canBook}
                        onClick={() => handleSelectRoom(room)}
                        className="rounded-lg bg-navy-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-navy-800 transition-colors disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 whitespace-nowrap shrink-0"
                      >
                        Select Room
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
