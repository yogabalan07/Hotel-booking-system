import { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarCheck2, Check, Eye, Search, X, XCircle } from 'lucide-react';
import {
  ConfirmDialog,
  EmptyState,
  ErrorState,
  StatusBadge,
  TableSkeleton,
} from '../../components';
import { useToast } from '../../hooks';
import { adminService } from '../../services';
import type { Booking, BookingStatus } from '../../types';
import { extractApiErrorMessage } from '../../utils/apiError';
import { formatCurrency, formatDateDisplay } from '../../utils/bookingMath';

type StatusFilter = 'ALL' | BookingStatus;

export function ManageBookingsPage() {
  const { showToast } = useToast();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchId, setSearchId] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');

  const [detailBooking, setDetailBooking] = useState<Booking | null>(null);
  const [bookingToCancel, setBookingToCancel] = useState<Booking | null>(null);
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminService.getAllBookings();
      setBookings(data);
    } catch (err) {
      const parsed = extractApiErrorMessage(err, 'Failed to load bookings.');
      setError(parsed.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  const handleConfirmBooking = async (booking: Booking) => {
    setActionLoadingId(booking.id);
    try {
      const updated = await adminService.confirmBooking(booking.id);
      setBookings((prev) =>
        prev.map((item) =>
          item.id === booking.id ? { ...item, ...updated, status: 'CONFIRMED' } : item
        )
      );
      showToast({
        type: 'success',
        title: 'Booking confirmed',
        description: `Reservation #${booking.id} is now CONFIRMED.`,
      });
    } catch (err) {
      const parsed = extractApiErrorMessage(err, 'Unable to confirm booking.');
      showToast({
        type: 'error',
        title: 'Confirmation failed',
        description: parsed.message,
      });
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleCancelBooking = async () => {
    if (!bookingToCancel) return;
    setActionLoadingId(bookingToCancel.id);
    try {
      const updated = await adminService.cancelBooking(bookingToCancel.id);
      setBookings((prev) =>
        prev.map((item) =>
          item.id === bookingToCancel.id ? { ...item, ...updated, status: 'CANCELLED' } : item
        )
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
      setActionLoadingId(null);
    }
  };

  const filteredBookings = useMemo(() => {
    const q = searchId.trim().toLowerCase();
    return bookings.filter((b) => {
      if (statusFilter !== 'ALL' && b.status !== statusFilter) return false;
      if (q) {
        const matchesId = String(b.id).toLowerCase().includes(q);
        const matchesRef = (b.bookingReference || '').toLowerCase().includes(q);
        const matchesCustomer =
          (b.customerName || '').toLowerCase().includes(q) ||
          (b.customerEmail || '').toLowerCase().includes(q);
        if (!matchesId && !matchesRef && !matchesCustomer) return false;
      }
      return true;
    });
  }, [bookings, statusFilter, searchId]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div className="relative max-w-sm flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchId}
            onChange={(e) => setSearchId(e.target.value)}
            placeholder="Search by Booking ID or customer..."
            aria-label="Search bookings by ID or customer"
            className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-10 pr-4 text-sm focus:border-teal-600 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 p-1">
          {(['ALL', 'PENDING', 'CONFIRMED', 'CANCELLED'] as StatusFilter[]).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                statusFilter === status
                  ? 'bg-white text-navy-900 shadow-xs'
                  : 'text-slate-600 hover:text-navy-900'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <TableSkeleton rows={6} columns={6} />
      ) : error ? (
        <ErrorState
          title="Could not load bookings"
          message={error}
          onRetry={() => void loadBookings()}
        />
      ) : filteredBookings.length === 0 ? (
        <EmptyState
          title="No matching bookings"
          description="No reservations match your Booking ID search or selected status filter."
          icon={<CalendarCheck2 className="h-6 w-6" aria-hidden="true" />}
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-5 py-3.5">Booking ID</th>
                  <th className="px-5 py-3.5">Customer</th>
                  <th className="px-5 py-3.5">Hotel & Room</th>
                  <th className="px-5 py-3.5">Stay Dates</th>
                  <th className="px-5 py-3.5 text-right">Total</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredBookings.map((booking) => {
                  const isBusy = actionLoadingId === booking.id;
                  return (
                    <tr key={booking.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 font-mono text-xs font-semibold text-navy-900 tabular-nums">
                        #{booking.id}
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-slate-900">
                          {booking.customerName || 'Guest'}
                        </p>
                        <p className="text-xs text-slate-500">{booking.customerEmail || '—'}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-slate-900">{booking.hotelName}</p>
                        <p className="text-xs text-slate-500">
                          {booking.roomType || 'Room'}{' '}
                          {booking.roomNumber ? `#${booking.roomNumber}` : ''}
                        </p>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {formatDateDisplay(booking.checkInDate)} →{' '}
                        {formatDateDisplay(booking.checkOutDate)}
                      </td>
                      <td className="px-5 py-3.5 text-right font-semibold text-navy-900 tabular-nums">
                        {formatCurrency(booking.totalPrice)}
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge status={booking.status} />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDetailBooking(booking)}
                            aria-label={`View details for booking #${booking.id}`}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            Details
                          </button>

                          {booking.status === 'PENDING' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleConfirmBooking(booking)}
                              aria-label={`Confirm booking #${booking.id}`}
                              className="inline-flex items-center gap-1 rounded-md bg-teal-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
                            >
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              Confirm
                            </button>
                          )}

                          {booking.status !== 'CANCELLED' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setBookingToCancel(booking)}
                              aria-label={`Cancel booking #${booking.id}`}
                              className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                            >
                              <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                              Cancel
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Booking Details Modal */}
      {detailBooking && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="booking-detail-title"
        >
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <p className="font-mono text-xs text-slate-500">Booking #{detailBooking.id}</p>
                <h2 id="booking-detail-title" className="mt-1 text-lg font-semibold text-navy-900">
                  {detailBooking.hotelName}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDetailBooking(null)}
                aria-label="Close details"
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <dl className="mt-4 divide-y divide-slate-100 text-sm">
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-500">Status</dt>
                <dd>
                  <StatusBadge status={detailBooking.status} />
                </dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-500">Customer Name</dt>
                <dd className="font-medium text-slate-900">
                  {detailBooking.customerName || '—'}
                </dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-500">Customer Email</dt>
                <dd className="font-medium text-slate-900">
                  {detailBooking.customerEmail || '—'}
                </dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-500">Room</dt>
                <dd className="font-medium text-slate-900">
                  {detailBooking.roomType || 'Standard'}{' '}
                  {detailBooking.roomNumber ? `(Room ${detailBooking.roomNumber})` : ''}
                </dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-500">Check-in / Check-out</dt>
                <dd className="font-medium text-slate-900 tabular-nums">
                  {formatDateDisplay(detailBooking.checkInDate)} —{' '}
                  {formatDateDisplay(detailBooking.checkOutDate)}
                </dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-500">Guests</dt>
                <dd className="font-medium text-slate-900 tabular-nums">
                  {detailBooking.guests}
                </dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-slate-500">Total Amount</dt>
                <dd className="text-base font-bold text-navy-900 tabular-nums">
                  {formatCurrency(detailBooking.totalPrice)}
                </dd>
              </div>
              {detailBooking.specialRequests && (
                <div className="py-2.5">
                  <dt className="text-slate-500">Special Requests</dt>
                  <dd className="mt-1 text-slate-700">{detailBooking.specialRequests}</dd>
                </div>
              )}
            </dl>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setDetailBooking(null)}
                className="rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white hover:bg-navy-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(bookingToCancel)}
        title={`Cancel Booking #${bookingToCancel?.id ?? ''}?`}
        description={`This will mark the reservation for ${bookingToCancel?.customerName || 'the guest'} at ${bookingToCancel?.hotelName || 'this hotel'} as CANCELLED.`}
        confirmLabel="Cancel Booking"
        loading={actionLoadingId === bookingToCancel?.id}
        onConfirm={() => void handleCancelBooking()}
        onCancel={() => setBookingToCancel(null)}
      />
    </div>
  );
}
