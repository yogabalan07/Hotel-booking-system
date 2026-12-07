import { CheckCircle2, Clock, XCircle } from 'lucide-react';
import type { BookingStatus } from '../types';

interface StatusBadgeProps {
  status: BookingStatus;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  if (status === 'CONFIRMED') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-teal-200 bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-800 whitespace-nowrap">
        <CheckCircle2 className="h-3.5 w-3.5 text-teal-600" aria-hidden="true" />
        CONFIRMED
      </span>
    );
  }
  if (status === 'CANCELLED') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-800 whitespace-nowrap">
        <XCircle className="h-3.5 w-3.5 text-rose-600" aria-hidden="true" />
        CANCELLED
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 whitespace-nowrap">
      <Clock className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
      PENDING
    </span>
  );
}
