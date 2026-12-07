import { useCallback, useEffect, useMemo, useState } from 'react';
import { History, Search, Users, X } from 'lucide-react';
import {
  EmptyState,
  ErrorState,
  StatusBadge,
  TableSkeleton,
} from '../../components';
import { adminService, customerService } from '../../services';
import type { Booking, CustomerSummary } from '../../types';
import { extractApiErrorMessage } from '../../utils/apiError';
import { formatCurrency, formatDateDisplay } from '../../utils/bookingMath';

export function ManageCustomersPage() {
  const [customers, setCustomers] = useState<CustomerSummary[]>([]);
  const [allBookings, setAllBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerSummary | null>(null);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [customerList, bookingsList] = await Promise.all([
        customerService.getAllCustomers(),
        adminService.getAllBookings().catch(() => [] as Booking[]),
      ]);
      setCustomers(customerList);
      setAllBookings(bookingsList);
    } catch (err) {
      const parsed = extractApiErrorMessage(err, 'Failed to load customers directory.');
      setError(parsed.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCustomers();
  }, [loadCustomers]);

  const getCustomerBookings = useCallback(
    (customer: CustomerSummary): Booking[] => {
      if (Array.isArray(customer.bookings) && customer.bookings.length > 0) {
        return customer.bookings;
      }
      return allBookings.filter(
        (b) =>
          (b.customerId !== undefined && b.customerId === customer.id) ||
          (b.customerEmail && b.customerEmail.toLowerCase() === customer.email.toLowerCase())
      );
    },
    [allBookings]
  );

  const filteredCustomers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) => c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q)
    );
  }, [customers, searchQuery]);

  const selectedHistory = selectedCustomer ? getCustomerBookings(selectedCustomer) : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="relative max-w-sm flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search customers by name or email..."
            aria-label="Search customers"
            className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-10 pr-4 text-sm focus:border-teal-600 focus:outline-none"
          />
        </div>

        <p className="text-sm text-slate-600 tabular-nums">
          Total Registered: <span className="font-semibold text-navy-900">{customers.length}</span>
        </p>
      </div>

      {loading ? (
        <TableSkeleton rows={6} columns={5} />
      ) : error ? (
        <ErrorState
          title="Could not load customers"
          message={error}
          onRetry={() => void loadCustomers()}
        />
      ) : filteredCustomers.length === 0 ? (
        <EmptyState
          title="No customers found"
          description={
            searchQuery
              ? 'No customer profiles matched your search.'
              : 'Registered customer accounts will appear here.'
          }
          icon={<Users className="h-6 w-6" aria-hidden="true" />}
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-5 py-3.5">Customer Name</th>
                  <th className="px-5 py-3.5">Email</th>
                  <th className="px-5 py-3.5">Registration Date</th>
                  <th className="px-5 py-3.5 text-right">Bookings</th>
                  <th className="px-5 py-3.5 text-right">Booking History</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCustomers.map((customer) => {
                  const history = getCustomerBookings(customer);
                  const count = customer.totalBookings ?? history.length;
                  const regDate = customer.createdAt || customer.registrationDate;

                  return (
                    <tr key={customer.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 font-semibold text-navy-900">{customer.name}</td>
                      <td className="px-5 py-3.5 text-slate-700">{customer.email}</td>
                      <td className="px-5 py-3.5 text-slate-600 tabular-nums">
                        {formatDateDisplay(regDate)}
                      </td>
                      <td className="px-5 py-3.5 text-right font-semibold text-navy-900 tabular-nums">
                        {count}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedCustomer(customer)}
                          className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <History className="h-3.5 w-3.5 text-teal-600" aria-hidden="true" />
                          View History
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Customer Booking History Modal */}
      {selectedCustomer && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="customer-history-title"
        >
          <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 id="customer-history-title" className="text-lg font-semibold text-navy-900">
                  {selectedCustomer.name}
                </h2>
                <p className="text-xs text-slate-500">
                  {selectedCustomer.email} · Registered{' '}
                  {formatDateDisplay(
                    selectedCustomer.createdAt || selectedCustomer.registrationDate
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                aria-label="Close booking history"
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5">
              {selectedHistory.length === 0 ? (
                <EmptyState
                  title="No bookings yet"
                  description="This customer has not submitted any reservations."
                />
              ) : (
                <div className="divide-y divide-slate-100 border-y border-slate-200">
                  {selectedHistory.map((booking) => (
                    <div
                      key={booking.id}
                      className="flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center"
                    >
                      <div>
                        <p className="font-mono text-xs text-slate-500">Booking #{booking.id}</p>
                        <p className="font-semibold text-navy-900">{booking.hotelName}</p>
                        <p className="text-xs text-slate-600 tabular-nums">
                          {formatDateDisplay(booking.checkInDate)} —{' '}
                          {formatDateDisplay(booking.checkOutDate)}
                        </p>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="font-semibold text-navy-900 tabular-nums">
                          {formatCurrency(booking.totalPrice)}
                        </span>
                        <StatusBadge status={booking.status} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                className="rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white hover:bg-navy-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
