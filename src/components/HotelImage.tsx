import { useState } from 'react';
import { Building2 } from 'lucide-react';
import { STATIC_ASSETS } from '../utils/assets';

interface HotelImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackToEditorial?: boolean;
}

export function HotelImage({
  src,
  alt,
  className = 'h-full w-full object-cover',
  fallbackToEditorial = true,
}: HotelImageProps) {
  const [hasError, setHasError] = useState(false);
  const [fallbackFailed, setFallbackFailed] = useState(false);

  const resolvedSrc = !hasError && src ? src : fallbackToEditorial ? STATIC_ASSETS.fallbackHotel : '';

  if (!resolvedSrc || (hasError && (!fallbackToEditorial || fallbackFailed))) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-navy-50 via-slate-100 to-teal-50 text-navy-800 ${className}`}
      >
        <Building2 className="h-8 w-8 text-navy-700/60" aria-hidden="true" />
        <span className="mt-2 px-4 text-center text-xs font-medium text-slate-500 line-clamp-1">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => {
        if (!hasError && src) {
          setHasError(true);
        } else {
          setFallbackFailed(true);
        }
      }}
      className={className}
    />
  );
}
