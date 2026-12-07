import { Link } from 'react-router-dom';
import { ArrowRight, MapPin, Star } from 'lucide-react';
import type { Hotel } from '../types';
import { HotelImage } from './HotelImage';
import { formatCurrency } from '../utils/bookingMath';
import { getStartingPrice, parseStringList } from '../utils/hotelFilters';

interface HotelCardProps {
  hotel: Hotel;
  searchQueryString?: string;
}

export function HotelCard({ hotel, searchQueryString = '' }: HotelCardProps) {
  const startingPrice = getStartingPrice(hotel);
  const amenities = parseStringList(hotel.amenities).slice(0, 3);
  const detailsPath = `/hotels/${hotel.id}${searchQueryString ? `?${searchQueryString}` : ''}`;

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md">
      <Link to={detailsPath} className="relative block aspect-[4/3] overflow-hidden bg-slate-100">
        <HotelImage
          src={hotel.imageUrl}
          alt={`${hotel.name} in ${hotel.location}`}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1 truncate font-medium text-teal-700">
            <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{hotel.location}</span>
          </span>
          {typeof hotel.rating === 'number' && hotel.rating > 0 && (
            <span className="inline-flex items-center gap-1 shrink-0 font-semibold text-navy-900 tabular-nums">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
              {hotel.rating.toFixed(1)}
            </span>
          )}
        </div>

        <h3 className="mt-2 text-lg font-semibold leading-snug text-navy-900">
          <Link to={detailsPath} className="hover:text-teal-700 transition-colors">
            {hotel.name}
          </Link>
        </h3>

        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-600">
          {hotel.description}
        </p>

        {amenities.length > 0 && (
          <p className="mt-3 text-xs text-slate-500 truncate">
            {amenities.join(' · ')}
          </p>
        )}

        <div className="mt-auto flex items-center justify-between gap-4 border-t border-slate-100 pt-4">
          <div>
            {startingPrice !== null ? (
              <div className="tabular-nums">
                <span className="text-xs text-slate-500 block">From</span>
                <span className="text-lg font-bold text-navy-900">
                  {formatCurrency(startingPrice)}
                </span>
                <span className="text-xs text-slate-500"> / night</span>
              </div>
            ) : (
              <span className="text-xs font-medium text-slate-500">View room rates</span>
            )}
          </div>

          <Link
            to={detailsPath}
            className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white hover:bg-navy-800 transition-colors whitespace-nowrap shrink-0"
          >
            View Details
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
