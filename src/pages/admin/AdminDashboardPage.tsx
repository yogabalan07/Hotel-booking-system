import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BedDouble,
  Building2,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  Users,
} from 'lucide-react';
import {
  EmptyState,
  ErrorState,
  StatusBadge,
  TableSkeleton,
} from '../../components';
import { adminService, customerService, hotelService, roomService } from '../../services';
import type { Booking, CustomerSummary, Hotel } from '../../types';
import { extractApiErrorMessage } from '../../utils/apiError';
import { formatCurrency, formatDateDisplay } from '../../utils/bookingMath';

export function AdminDashboardPage() {
  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [totalRoomsCount, setTotalRoomsCount] = useState<number>(0);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [customers, setCustomers] = useState<CustomerSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [hotelsData, bookingsData, customersData] = await Promise.all([
        hotelService.getAllHotels(),
        adminService.getAllBookings(),
        customerService.getAllCustomers(),
      ]);

      setHotels(hotelsData);
      setBookings(bookingsData);
      setCustomers(customersData);

      const embeddedRoomsCount = hotelsData.reduce(
        (sum, h) => sum + (Array.isArray(h.rooms) ? h.rooms.length : 0),
        0
      );

      if (embeddedRoomsCount > 0 || hotelsData.length === 0) {
        setTotalRoomsCount(embeddedRoomsCount);
      } else {
        const roomLists = await Promise.all(
          hotelsData.map((h) => roomService.getRoomsByHotel(h.id).catch(() => []))
        );
        setTotalRoomsCount(roomLists.reduce((sum, list) => sum + list.length, 0));
      }
    } catch (err) {
      const parsed = extractApiErrorMessage(
        err,
        'Unable to load operations dashboard metrics from the server.'
      );
      setError(parsed.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const metrics = useMemo(() => {
    const pending = bookings.filter((b) => b.status === 'PENDING').length;
    const confirmed = bookings.filter((b) => b.status === 'CONFIRMED').length;
    const cancelled = bookings.filter((b) => b.status === 'CANCELLED').length;
    const confirmedRevenue = bookings
      .filter((b) => b.status === 'CONFIRMED')
      .reduce((sum, b) => sum + (b.totalPrice || 0), 0);

    return {
      totalHotels: hotels.length,
      totalRooms: totalRoomsCount,
      totalCustomers: customers.length,
      totalBookings: bookings.length,
      pendingBookings: pending,
      confirmedBookings: confirmed,
      cancelledBookings: cancelled,
      confirmedRevenue,
    };
  }, [hotels, totalRoomsCount, customers, bookings]);

  const recentBookings = useMemo(() => bookings.slice(0, 8), [bookings]);

  const statusPct = (count: number) =>
    metrics.totalBookings > 0 ? Math.round((count / metrics.totalBookings) * 100) : 0;

  if (error) {
    return (
      <ErrorState
        title="Dashboard metrics unavailable"
        message={error}
        onRetry={() => void loadDashboard()}
      />
    );
  }

  const statCards = [
    { label: 'Total Hotels', value: metrics.totalHotels, icon: Building2, tone: 'text-navy-900' },
    { label: 'Total Rooms', value: metrics.totalRooms, icon: BedDouble, tone: 'text-navy-900' },
    { label: 'Total Customers', value: metrics.totalCustomers, icon: Users, tone: 'text-navy-900' },
    {
      label: 'Total Bookings',
      value: metrics.totalBookings,
      icon: CalendarCheck2,
      tone: 'text-navy-900',
    },
    { label: 'Pending Bookings', value: metrics.pendingBookings, icon: Clock, tone: 'text-amber-700' },
    {
      label: 'Confirmed Bookings',
      value: metrics.confirmedBookings,
      icon: CheckCircle2,
      tone: 'text-teal-700',
    },
  ];

  return (
    <div className="space-y-8">
      {/* KPI Grid */}
      <section aria-label="Key operational metrics">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {statCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.label}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-500 whitespace-nowrap">
                    {card.label}
                  </span>
                  <Icon className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                </div>
                <p className={`mt-3 text-2xl font-bold tabular-nums ${card.tone}`}>
                  {loading ? '—' : card.value}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Booking Status Overview & Recent Bookings */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-6 xl:col-span-4">
          <h2 className="text-base font-semibold text-navy-900">Booking Status Overview</h2>
          <p className="mt-1 text-xs text-slate-500">
            Distribution across all reservation states
          </p>

          <div className="mt-6 space-y-4">
            <div>
              <div className="flex justify-between text-xs font-medium">
                <span className="text-teal-800">Confirmed</span>
                <span className="tabular-nums text-slate-700">
                  {metrics.confirmedBookings} ({statusPct(metrics.confirmedBookings)}%)
                </span>
              </div>
              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full bg-teal-600 transition-all"
                  style={{ width: `${statusPct(metrics.confirmedBookings)}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium">
                <span className="text-amber-800">Pending Confirmation</span>
                <span className="tabular-nums text-slate-700">
                  {metrics.pendingBookings} ({statusPct(metrics.pendingBookings)}%)
                </span>
              </div>
              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full bg-amber-500 transition-all"
                  style={{ width: `${statusPct(metrics.pendingBookings)}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium">
                <span className="text-rose-800">Cancelled</span>
                <span className="tabular-nums text-slate-700">
                  {metrics.cancelledBookings} ({statusPct(metrics.cancelledBookings)}%)
                </span>
              </div>
              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full bg-rose-500 transition-all"
                  style={{ width: `${statusPct(metrics.cancelledBookings)}%` }}
                />
              </div>
            </div>
          </div>

          <div className="mt-6 border-t border-slate-100 pt-4">
            <p className="text-xs text-slate-500">Confirmed Booking Value</p>
            <p className="mt-1 text-2xl font-bold text-navy-900 tabular-nums">
              {loading ? '—' : formatCurrency(metrics.confirmedRevenue)}
            </p>
          </div>
        </div>

        {/* Recent Bookings Table */}
        <div className="rounded-xl border border-slate-200 bg-white xl:col-span-8">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <div>
              <h2 className="text-base font-semibold text-navy-900">Recent Bookings</h2>
              <p className="text-xs text-slate-500">Latest reservations across all properties</p>
            </div>
            <Link
              to="/admin/bookings"
              className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800 whitespace-nowrap"
            >
              Manage all
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {loading ? (
            <div className="p-4">
              <TableSkeleton rows={5} columns={5} />
            </div>
          ) : recentBookings.length === 0 ? (
            <div className="p-6">
              <EmptyState
                title="No bookings recorded"
                description="Reservations created by customers will appear here for review."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                  <tr>
                    <th className="px-4 py-3 whitespace-nowrap">ID</th>
                    <th className="px-4 py-3">Guest</th>
                    <th className="px-4 py-3">Property</th>
                    <th className="px-4 py-3">Dates</th>
                    <th className="px-4 py-3 text-right">Total</th>
                    <th className="px-4 py-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentBookings.map((booking) => (
                    <tr key={booking.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3.5 font-mono text-xs font-medium text-navy-900 tabular-nums whitespace-nowrap">
                        #{booking.id}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-medium text-slate-900 whitespace-nowrap">
                          {booking.customerName || 'Guest'}
                        </p>
                        {booking.customerEmail && (
                          <p className="text-xs text-slate-500 truncate max-w-[140px]">
                            {booking.customerEmail}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-slate-700">
                        <p className="font-medium text-slate-900">{booking.hotelName}</p>
                        {booking.roomType && (
                          <p className="text-xs text-slate-500 whitespace-nowrap">
                            {booking.roomType}
                            {booking.roomNumber ? ` · #${booking.roomNumber}` : ''}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        <div>{formatDateDisplay(booking.checkInDate)}</div>
                        <div className="text-slate-400">to {formatDateDisplay(booking.checkOutDate)}</div>
                      </td>
                      <td className="px-4 py-3.5 text-right font-semibold text-navy-900 tabular-nums whitespace-nowrap">
                        {formatCurrency(booking.totalPrice)}
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <StatusBadge status={booking.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
