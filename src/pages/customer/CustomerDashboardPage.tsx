import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Mail, MapPin, User as UserIcon } from 'lucide-react';
import {
  ConfirmDialog,
  EmptyState,
  ErrorState,
  LoadingSpinner,
  StatusBadge,
} from '../../components';
import { useAuth, useToast } from '../../hooks';
import { bookingService } from '../../services';
import type { Booking, BookingStatus } from '../../types';
import { extractApiErrorMessage } from '../../utils/apiError';
import { formatCurrency, formatDateDisplay } from '../../utils/bookingMath';

type FilterTab = 'ALL' | BookingStatus;

export function CustomerDashboardPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<FilterTab>('ALL');
  const [bookingToCancel, setBookingToCancel] = useState<Booking | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await bookingService.getMyBookings();
      setBookings(data);
    } catch (err) {
      const parsed = extractApiErrorMessage(err, 'Failed to load your bookings.');
      setError(parsed.message);
      setBookings([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  const handleConfirmCancel = async () => {
    if (!bookingToCancel) return;
    setCancelling(true);
    try {
      const updated = await bookingService.cancelBooking(bookingToCancel.id);
      setBookings((prev) =>
        prev.map((item) => (item.id === bookingToCancel.id ? { ...item, ...updated, status: 'CANCELLED' } : item))
      );
      showToast({
        type: 'success',
        title: 'Booking cancelled',
        description: `Reservation #${bookingToCancel.id} has been cancelled.`,
      });
      setBookingToCancel(null);
    } catch (err) {
      const parsed = extractApiErrorMessage(err, 'Unable to cancel booking.');
      showToast({
        type: 'error',
        title: 'Cancellation failed',
        description: parsed.message,
      });
    } finally {
      setCancelling(false);
    }
  };

  const filteredBookings = useMemo(() => {
    if (statusFilter === 'ALL') return bookings;
    return bookings.filter((b) => b.status === statusFilter);
  }, [bookings, statusFilter]);

  const counts = useMemo(() => {
    return {
      ALL: bookings.length,
      PENDING: bookings.filter((b) => b.status === 'PENDING').length,
      CONFIRMED: bookings.filter((b) => b.status === 'CONFIRMED').length,
      CANCELLED: bookings.filter((b) => b.status === 'CANCELLED').length,
    };
  }, [bookings]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
            Customer Dashboard
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-navy-900">My Bookings</h1>
          <p className="mt-1.5 text-sm text-slate-600">
            View upcoming reservations, monitor confirmation status, and review your booking history.
          </p>
        </div>

        <Link
          to="/hotels"
          className="inline-flex items-center justify-center rounded-lg bg-navy-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-navy-800 transition-colors whitespace-nowrap shrink-0"
        >
          Book Another Stay
        </Link>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Customer Profile Card */}
        <aside className="lg:col-span-4">
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-center gap-3.5 border-b border-slate-100 pb-5">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-navy-900 text-white">
                <UserIcon className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h2 className="truncate text-base font-semibold text-navy-900">{user?.name}</h2>
                <p className="text-xs font-medium text-teal-700">{user?.role} Account</p>
              </div>
            </div>

            <dl className="mt-5 space-y-3 text-sm">
              <div className="flex items-center gap-2.5 text-slate-600">
                <Mail className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                <span className="truncate">{user?.email}</span>
              </div>
              {user?.createdAt && (
                <div className="flex items-center gap-2.5 text-slate-600">
                  <Calendar className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                  <span>Member since {formatDateDisplay(user.createdAt)}</span>
                </div>
              )}
            </dl>

            <div className="mt-6 grid grid-cols-3 gap-2 border-t border-slate-100 pt-5 text-center tabular-nums">
              <div>
                <p className="text-lg font-bold text-navy-900">{counts.ALL}</p>
                <p className="text-xs text-slate-500">Total</p>
              </div>
              <div>
                <p className="text-lg font-bold text-teal-700">{counts.CONFIRMED}</p>
                <p className="text-xs text-slate-500">Confirmed</p>
              </div>
              <div>
                <p className="text-lg font-bold text-amber-700">{counts.PENDING}</p>
                <p className="text-xs text-slate-500">Pending</p>
              </div>
            </div>
          </div>
        </aside>

        {/* Bookings List & History */}
        <section className="lg:col-span-8">
          <div className="mb-5 flex flex-wrap items-center gap-1.5 rounded-lg bg-slate-100 p-1">
            {(['ALL', 'PENDING', 'CONFIRMED', 'CANCELLED'] as FilterTab[]).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  statusFilter === tab
                    ? 'bg-white text-navy-900 shadow-xs'
                    : 'text-slate-600 hover:text-navy-900'
                }`}
              >
                {tab === 'ALL' ? 'All Bookings' : tab} ({counts[tab]})
              </button>
            ))}
          </div>

          {loading ? (
            <LoadingSpinner label="Loading your reservations..." />
          ) : error ? (
            <ErrorState
              title="Could not retrieve bookings"
              message={error}
              onRetry={() => void loadBookings()}
            />
          ) : filteredBookings.length === 0 ? (
            <EmptyState
              title={
                statusFilter === 'ALL'
                  ? 'You have no bookings yet'
                  : `No ${statusFilter.toLowerCase()} bookings`
              }
              description={
                statusFilter === 'ALL'
                  ? 'Explore our curated hotel catalog to book your first stay.'
                  : 'Switch the status filter above to view your other reservations.'
              }
              action={
                statusFilter === 'ALL' ? (
                  <Link
                    to="/hotels"
                    className="rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white hover:bg-navy-800 transition-colors"
                  >
                    Explore Hotels
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => setStatusFilter('ALL')}
                    className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Show All Bookings
                  </button>
                )
              }
            />
          ) : (
            <div className="space-y-4">
              {filteredBookings.map((booking) => {
                const canCancel = booking.status === 'PENDING' || booking.status === 'CONFIRMED';

                return (
                  <article
                    key={booking.id}
                    className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                      <div>
                        <p className="font-mono text-xs font-medium text-slate-500">
                          Booking ID #{booking.id}
                        </p>
                        <h3 className="mt-1 text-lg font-semibold text-navy-900">
                          {booking.hotelName}
                        </h3>
                        <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                          {booking.hotelLocation && (
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3.5 w-3.5 text-teal-600" aria-hidden="true" />
                              {booking.hotelLocation}
                            </span>
                          )}
                          {booking.roomType && (
                            <>
                              {booking.hotelLocation && <span aria-hidden="true">·</span>}
                              <span>
                                {booking.roomType}
                                {booking.roomNumber ? ` (Room ${booking.roomNumber})` : ''}
                              </span>
                            </>
                          )}
                        </p>
                      </div>

                      <StatusBadge status={booking.status} />
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
                      <div>
                        <p className="text-xs text-slate-500">Check-in</p>
                        <p className="mt-0.5 font-medium text-slate-900 tabular-nums">
                          {formatDateDisplay(booking.checkInDate)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">Check-out</p>
                        <p className="mt-0.5 font-medium text-slate-900 tabular-nums">
                          {formatDateDisplay(booking.checkOutDate)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">Guests</p>
                        <p className="mt-0.5 font-medium text-slate-900 tabular-nums">
                          {booking.guests}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">Total Price</p>
                        <p className="mt-0.5 text-base font-bold text-navy-900 tabular-nums">
                          {formatCurrency(booking.totalPrice)}
                        </p>
                      </div>
                    </div>

                    {canCancel && (
                      <div className="mt-5 flex justify-end border-t border-slate-100 pt-4">
                        <button
                          type="button"
                          onClick={() => setBookingToCancel(booking)}
                          className="rounded-lg border border-rose-200 bg-white px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 transition-colors"
                        >
                          Cancel Booking
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <ConfirmDialog
        open={Boolean(bookingToCancel)}
        title={`Cancel Booking #${bookingToCancel?.id ?? ''}?`}
        description={`Are you sure you want to cancel your reservation at ${bookingToCancel?.hotelName ?? 'this hotel'}? This action cannot be undone.`}
        confirmLabel="Yes, Cancel Booking"
        cancelLabel="Keep Reservation"
        loading={cancelling}
        onConfirm={() => void handleConfirmCancel()}
        onCancel={() => setBookingToCancel(null)}
      />
    </div>
  );
}
