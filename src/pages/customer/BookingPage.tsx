import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  MapPin,
  Users,
} from 'lucide-react';
import { ErrorState, HotelImage, LoadingSpinner } from '../../components';
import { useAuth, useToast } from '../../hooks';
import { bookingService, hotelService, roomService } from '../../services';
import type { Booking, Hotel, Room } from '../../types';
import { extractApiErrorMessage } from '../../utils/apiError';
import {
  calculateBookingTotal,
  calculateNights,
  formatCurrency,
  formatDateDisplay,
  getDefaultStayDates,
  validateStayDates,
} from '../../utils/bookingMath';

const bookingSchema = z
  .object({
    checkInDate: z.string().min(1, 'Check-in date is required.'),
    checkOutDate: z.string().min(1, 'Check-out date is required.'),
    guests: z.number().int().min(1, 'At least 1 guest is required.'),
    specialRequests: z.string().max(500, 'Keep special requests under 500 characters.').optional(),
  })
  .superRefine((values, ctx) => {
    const check = validateStayDates(values.checkInDate, values.checkOutDate);
    if (!check.valid) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['checkOutDate'],
        message: check.error || 'Invalid stay dates.',
      });
    }
  });

type BookingFormValues = z.infer<typeof bookingSchema>;

export function BookingPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const hotelId = searchParams.get('hotelId');
  const roomId = searchParams.get('roomId');
  const defaults = getDefaultStayDates();

  const [hotel, setHotel] = useState<Hotel | null>(null);
  const [room, setRoom] = useState<Room | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<BookingFormValues>({
    resolver: zodResolver(bookingSchema),
    defaultValues: {
      checkInDate: searchParams.get('checkIn') || defaults.checkIn,
      checkOutDate: searchParams.get('checkOut') || defaults.checkOut,
      guests: Number(searchParams.get('guests') || 2),
      specialRequests: '',
    },
  });

  const watchedCheckIn = watch('checkInDate');
  const watchedCheckOut = watch('checkOutDate');
  const watchedGuests = Number(watch('guests') || 1);

  const loadSelection = useCallback(async () => {
    if (!hotelId || !roomId) {
      setLoadError('Missing hotel or room selection. Please select a room first.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setLoadError(null);
    try {
      const [hotelData, roomsData] = await Promise.all([
        hotelService.getHotelById(hotelId),
        roomService.getRoomsByHotel(hotelId),
      ]);
      const selectedRoom = roomsData.find((r) => String(r.id) === String(roomId));
      if (!selectedRoom) {
        setLoadError('The selected room could not be found for this hotel.');
      } else {
        setHotel(hotelData);
        setRoom(selectedRoom);
      }
    } catch (err) {
      const parsed = extractApiErrorMessage(err, 'Unable to load booking details.');
      setLoadError(parsed.message);
    } finally {
      setLoading(false);
    }
  }, [hotelId, roomId]);

  useEffect(() => {
    void loadSelection();
  }, [loadSelection]);

  const nights = calculateNights(watchedCheckIn, watchedCheckOut);
  const pricePerNight = room?.pricePerNight ?? 0;
  const pricing = calculateBookingTotal(pricePerNight, nights);
  const exceedsCapacity = room ? watchedGuests > room.capacity : false;

  const onSubmit = async (values: BookingFormValues) => {
    if (!hotel || !room) return;
    if (values.guests > room.capacity) {
      setSubmitError(`This room accommodates a maximum of ${room.capacity} guests.`);
      return;
    }

    setSubmitError(null);
    try {
      const created = await bookingService.createBooking({
        hotelId: hotel.id,
        roomId: room.id,
        checkInDate: values.checkInDate,
        checkOutDate: values.checkOutDate,
        guests: values.guests,
        specialRequests: values.specialRequests?.trim() || undefined,
      });

      setConfirmedBooking(created);
      showToast({
        type: 'success',
        title: 'Reservation submitted',
        description: `Booking #${created.id} has been recorded with status ${created.status}.`,
      });
    } catch (err) {
      const parsed = extractApiErrorMessage(
        err,
        'Could not complete your booking. Please try again.'
      );
      setSubmitError(parsed.message);
      showToast({
        type: 'error',
        title: 'Booking failed',
        description: parsed.message,
      });
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <LoadingSpinner label="Preparing your reservation summary..." />
      </div>
    );
  }

  if (loadError || !hotel || !room) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <ErrorState
          title="Cannot start booking"
          message={loadError || 'Hotel or room selection is unavailable.'}
          onRetry={hotelId && roomId ? () => void loadSelection() : undefined}
        />
        <div className="mt-6">
          <Link
            to="/hotels"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-teal-700 hover:text-teal-800"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Browse available hotels
          </Link>
        </div>
      </div>
    );
  }

  if (confirmedBooking) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-teal-200 bg-white p-8 shadow-sm">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-teal-50 text-teal-600">
            <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="mt-5 font-mono text-xs font-medium text-teal-700">
            Booking #{confirmedBooking.id} · {confirmedBooking.status}
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold text-navy-900">
            Your reservation has been submitted
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Thank you, {user?.name}. We have registered your stay details below.
          </p>

          <dl className="mt-6 divide-y divide-slate-100 border-y border-slate-200 text-sm">
            <div className="flex justify-between py-3">
              <dt className="text-slate-500">Property</dt>
              <dd className="font-semibold text-navy-900">
                {confirmedBooking.hotelName || hotel.name}
              </dd>
            </div>
            <div className="flex justify-between py-3">
              <dt className="text-slate-500">Room</dt>
              <dd className="font-medium text-slate-900">
                {room.roomType} (Room {room.roomNumber})
              </dd>
            </div>
            <div className="flex justify-between py-3">
              <dt className="text-slate-500">Dates</dt>
              <dd className="font-medium text-slate-900 tabular-nums">
                {formatDateDisplay(confirmedBooking.checkInDate)} —{' '}
                {formatDateDisplay(confirmedBooking.checkOutDate)}
              </dd>
            </div>
            <div className="flex justify-between py-3">
              <dt className="text-slate-500">Total Amount</dt>
              <dd className="text-base font-bold text-navy-900 tabular-nums">
                {formatCurrency(confirmedBooking.totalPrice ?? pricing.total)}
              </dd>
            </div>
          </dl>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/my-bookings')}
              className="rounded-lg bg-navy-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-navy-800 transition-colors"
            >
              Go to My Bookings
            </button>
            <Link
              to="/hotels"
              className="rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              Explore More Hotels
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to={`/hotels/${hotel.id}`}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-navy-900"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to {hotel.name}
      </Link>

      <h1 className="mt-4 font-display text-3xl font-bold text-navy-900">
        Complete your reservation
      </h1>
      <p className="mt-1.5 text-sm text-slate-600">
        Review your selected room, verify dates, and confirm your booking request.
      </p>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Form Column */}
        <div className="lg:col-span-7">
          <form
            onSubmit={handleSubmit(onSubmit)}
            className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6"
            noValidate
          >
            <div>
              <h2 className="text-lg font-semibold text-navy-900">Guest & Stay Details</h2>
              <p className="mt-1 text-xs text-slate-500">
                Booking under <span className="font-medium text-slate-700">{user?.name}</span> (
                {user?.email})
              </p>
            </div>

            {submitError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
                <span>{submitError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="booking-checkin"
                  className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-700"
                >
                  <Calendar className="h-4 w-4 text-teal-600" aria-hidden="true" />
                  Check-in Date
                </label>
                <input
                  id="booking-checkin"
                  type="date"
                  {...register('checkInDate')}
                  className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm tabular-nums focus:border-teal-600 focus:outline-none"
                />
                {errors.checkInDate && (
                  <p role="alert" className="mt-1 text-xs font-medium text-rose-600">
                    {errors.checkInDate.message}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="booking-checkout"
                  className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-700"
                >
                  <Calendar className="h-4 w-4 text-teal-600" aria-hidden="true" />
                  Check-out Date
                </label>
                <input
                  id="booking-checkout"
                  type="date"
                  {...register('checkOutDate')}
                  className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm tabular-nums focus:border-teal-600 focus:outline-none"
                />
                {errors.checkOutDate && (
                  <p role="alert" className="mt-1 text-xs font-medium text-rose-600">
                    {errors.checkOutDate.message}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor="booking-guests"
                className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-700"
              >
                <Users className="h-4 w-4 text-teal-600" aria-hidden="true" />
                Number of Guests (Max {room.capacity})
              </label>
              <select
                id="booking-guests"
                {...register('guests', { valueAsNumber: true })}
                className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm tabular-nums focus:border-teal-600 focus:outline-none"
              >
                {Array.from({ length: room.capacity }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>
                    {n} {n === 1 ? 'Guest' : 'Guests'}
                  </option>
                ))}
              </select>
              {exceedsCapacity && (
                <p role="alert" className="mt-1 text-xs font-medium text-rose-600">
                  Maximum capacity for this room is {room.capacity} guests.
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="booking-requests"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Special Requests (Optional)
              </label>
              <textarea
                id="booking-requests"
                rows={3}
                {...register('specialRequests')}
                placeholder="Late arrival time, high floor preference, or accessibility notes..."
                className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
              />
              {errors.specialRequests && (
                <p role="alert" className="mt-1 text-xs font-medium text-rose-600">
                  {errors.specialRequests.message}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting || nights <= 0 || exceedsCapacity || !room.available}
              className="w-full rounded-lg bg-teal-600 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-700 transition-colors disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
            >
              {isSubmitting ? 'Confirming Booking...' : 'Confirm Booking'}
            </button>
          </form>
        </div>

        {/* Summary Column */}
        <aside className="lg:col-span-5">
          <div className="sticky top-24 rounded-2xl border border-slate-200 bg-slate-50/70 p-6">
            <div className="flex items-start gap-4 border-b border-slate-200 pb-5">
              <div className="h-20 w-24 shrink-0 overflow-hidden rounded-lg bg-slate-200">
                <HotelImage src={hotel.imageUrl} alt={hotel.name} />
              </div>
              <div className="min-w-0">
                <p className="inline-flex items-center gap-1 text-xs font-medium text-teal-700">
                  <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{hotel.location}</span>
                </p>
                <h2 className="mt-1 text-base font-semibold text-navy-900">{hotel.name}</h2>
                <p className="mt-1 text-xs text-slate-600">
                  {room.roomType} Room · Room {room.roomNumber}
                </p>
              </div>
            </div>

            <dl className="mt-5 space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-slate-600">Check-in</dt>
                <dd className="font-medium text-slate-900 tabular-nums">
                  {formatDateDisplay(watchedCheckIn)}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-slate-600">Check-out</dt>
                <dd className="font-medium text-slate-900 tabular-nums">
                  {formatDateDisplay(watchedCheckOut)}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-slate-600">Guests</dt>
                <dd className="font-medium text-slate-900 tabular-nums">{watchedGuests}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-slate-600">Length of stay</dt>
                <dd className="font-medium text-slate-900 tabular-nums">
                  {nights} {nights === 1 ? 'night' : 'nights'}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-slate-600">Price per night</dt>
                <dd className="font-medium text-slate-900 tabular-nums">
                  {formatCurrency(pricePerNight)}
                </dd>
              </div>
            </dl>

            <div className="mt-5 border-t border-slate-200 pt-4">
              <div className="flex items-baseline justify-between">
                <span className="text-base font-semibold text-navy-900">Total Amount</span>
                <span className="text-2xl font-bold text-navy-900 tabular-nums">
                  {formatCurrency(pricing.total)}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500 tabular-nums">
                {formatCurrency(pricePerNight)} × {nights} {nights === 1 ? 'night' : 'nights'}
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
