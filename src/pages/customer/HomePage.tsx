import { Link } from 'react-router-dom';
import { ArrowRight, CalendarCheck, CreditCard, ShieldCheck, Sparkles } from 'lucide-react';
import {
  EmptyState,
  ErrorState,
  HotelCard,
  HotelCardSkeletonGrid,
  HotelImage,
  SearchBar,
} from '../../components';
import { useHotels } from '../../hooks';
import { STATIC_ASSETS } from '../../utils/assets';

const WHY_CHOOSE_ITEMS = [
  {
    icon: ShieldCheck,
    title: 'Verified Properties',
    description:
      'Every hotel listed on StayEase is vetted directly with property operators for quality, cleanliness, and service.',
  },
  {
    icon: CalendarCheck,
    title: 'Real-Time Room Availability',
    description:
      'Check live room inventory by exact check-in and check-out dates so you only reserve confirmed rooms.',
  },
  {
    icon: CreditCard,
    title: 'Transparent Pricing',
    description:
      'Clear nightly rates and upfront total stay calculation before you submit a reservation request.',
  },
  {
    icon: Sparkles,
    title: 'Effortless Stay Management',
    description:
      'Track pending confirmations, review upcoming itineraries, or cancel reservations directly from your dashboard.',
  },
];

export function HomePage() {
  const { hotels, loading, error, refetch } = useHotels();
  const featuredHotels = hotels.slice(0, 6);

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-navy-950">
        <div className="absolute inset-0">
          <img
            src={STATIC_ASSETS.heroResort}
            alt="Sunlit coastal boutique hotel courtyard and infinity pool"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
          <div
            className="absolute inset-0 bg-gradient-to-b from-navy-950/75 via-navy-950/55 to-navy-950/85"
            aria-hidden="true"
          />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8 lg:py-32">
          <div className="max-w-3xl">
            <p className="text-sm font-medium tracking-wide text-teal-200">
              Curated Hospitality Worldwide
            </p>
            <h1 className="mt-3 font-display text-4xl font-bold leading-tight text-white sm:text-5xl lg:text-6xl">
              Find calm, architectural stays tailored to every journey
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-200 sm:text-lg">
              Browse boutique hotels, inspect live room availability, and reserve your stay with
              transparent nightly rates and instant booking tracking.
            </p>
          </div>

          <div className="mt-10">
            <SearchBar variant="hero" />
          </div>
        </div>
      </section>

      {/* Featured Hotels Section */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
              Featured Collection
            </p>
            <h2 className="mt-1.5 font-display text-3xl font-bold text-navy-900">
              Featured Hotels
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-slate-600">
              Live listings directly from our hospitality partners. Select a property to view
              available rooms and nightly rates.
            </p>
          </div>
          <Link
            to="/hotels"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy-900 hover:text-teal-700 transition-colors whitespace-nowrap shrink-0"
          >
            Explore all hotels
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-8">
          {loading ? (
            <HotelCardSkeletonGrid count={3} />
          ) : error ? (
            <ErrorState
              title="Could not load featured hotels"
              message={error}
              onRetry={() => void refetch()}
            />
          ) : featuredHotels.length === 0 ? (
            <EmptyState
              title="No hotels listed yet"
              description="There are currently no hotels published in the directory. Check back soon or explore destinations below."
              action={
                <Link
                  to="/hotels"
                  className="inline-flex items-center gap-2 rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white hover:bg-navy-800"
                >
                  Open Search Directory
                </Link>
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {featuredHotels.map((hotel) => (
                <HotelCard key={hotel.id} hotel={hotel} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Popular Destinations Section */}
      <section className="border-y border-slate-200 bg-slate-50/70">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
              Destinations
            </p>
            <h2 className="mt-1.5 font-display text-3xl font-bold text-navy-900">
              Popular Destinations
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Jump straight into local stays across sought-after coastal, alpine, and historic
              cities.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {STATIC_ASSETS.destinations.map((dest) => (
              <Link
                key={dest.id}
                to={`/hotels?location=${encodeURIComponent(dest.name)}`}
                className="group relative overflow-hidden rounded-xl border border-slate-200 bg-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="aspect-[4/3] overflow-hidden bg-slate-100">
                  <HotelImage
                    src={dest.imageUrl}
                    alt={`${dest.name}, ${dest.region}`}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                  />
                </div>
                <div className="p-4">
                  <p className="text-xs font-medium text-teal-700">{dest.region}</p>
                  <h3 className="mt-1 text-lg font-semibold text-navy-900 group-hover:text-teal-700 transition-colors">
                    {dest.name}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{dest.tagline}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Why Choose Us Section */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
            The StayEase Standard
          </p>
          <h2 className="mt-1.5 font-display text-3xl font-bold text-navy-900">
            Why travelers choose StayEase
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Designed to keep every stage of planning—from room discovery to check-in—clear and
            predictable.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {WHY_CHOOSE_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-xl border border-slate-200 bg-white p-6"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-navy-50 text-navy-900">
                  <Icon className="h-5 w-5 text-teal-700" aria-hidden="true" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-navy-900">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.description}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
