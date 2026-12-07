const MS_PER_DAY = 1000 * 60 * 60 * 24;

export function toIsoDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getDefaultStayDates(referenceDate: Date = new Date()): {
  checkIn: string;
  checkOut: string;
} {
  const checkInDate = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate() + 1
  );
  const checkOutDate = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate() + 4
  );
  return {
    checkIn: toIsoDateString(checkInDate),
    checkOut: toIsoDateString(checkOutDate),
  };
}

export function parseUtcDate(dateStr: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return null;
  }
  const [year, month, day] = dateStr.split('-').map(Number);
  const utc = Date.UTC(year, month - 1, day);
  const check = new Date(utc);
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  return utc;
}

export function calculateNights(checkIn: string, checkOut: string): number {
  const start = parseUtcDate(checkIn);
  const end = parseUtcDate(checkOut);
  if (start === null || end === null) {
    return 0;
  }
  const diff = Math.round((end - start) / MS_PER_DAY);
  return diff > 0 ? diff : 0;
}

export function validateStayDates(
  checkIn: string,
  checkOut: string,
  todayStr?: string
): { valid: boolean; error?: string } {
  const start = parseUtcDate(checkIn);
  const end = parseUtcDate(checkOut);

  if (start === null) {
    return { valid: false, error: 'Please select a valid check-in date.' };
  }
  if (end === null) {
    return { valid: false, error: 'Please select a valid check-out date.' };
  }

  const todayReference = todayStr ? parseUtcDate(todayStr) : parseUtcDate(toIsoDateString(new Date()));
  if (todayReference !== null && start < todayReference) {
    return { valid: false, error: 'Check-in date cannot be in the past.' };
  }

  if (end <= start) {
    return { valid: false, error: 'Check-out date must be after check-in date.' };
  }

  const nights = calculateNights(checkIn, checkOut);
  if (nights > 60) {
    return { valid: false, error: 'Maximum online reservation length is 60 nights.' };
  }

  return { valid: true };
}

export function calculateBookingTotal(
  pricePerNight: number,
  nights: number,
  taxRate: number = 0
): { subtotal: number; taxes: number; total: number } {
  const safePrice = Number.isFinite(pricePerNight) && pricePerNight > 0 ? pricePerNight : 0;
  const safeNights = Number.isFinite(nights) && nights > 0 ? Math.floor(nights) : 0;
  const safeTaxRate = Number.isFinite(taxRate) && taxRate >= 0 ? taxRate : 0;

  const subtotal = Math.round(safePrice * safeNights * 100) / 100;
  const taxes = Math.round(subtotal * safeTaxRate * 100) / 100;
  const total = Math.round((subtotal + taxes) * 100) / 100;
  return { subtotal, taxes, total };
}

export function formatCurrency(amount: number, currency: string = 'USD'): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: safeAmount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(safeAmount);
}

export function formatDateDisplay(dateStr?: string): string {
  if (!dateStr) return '—';
  const parsed = parseUtcDate(dateStr.slice(0, 10));
  if (parsed === null) {
    const dt = new Date(dateStr);
    if (Number.isNaN(dt.getTime())) return dateStr;
    return dt.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }
  return new Date(parsed).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}
