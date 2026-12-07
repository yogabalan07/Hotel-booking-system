import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';

export function NotFoundPage() {
  return (
    <div className="mx-auto flex min-h-[65vh] max-w-xl flex-col items-center justify-center px-4 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-navy-50 text-navy-900">
        <Compass className="h-7 w-7" aria-hidden="true" />
      </div>
      <p className="mt-5 font-mono text-xs font-medium text-teal-700">404 · Page Not Found</p>
      <h1 className="mt-2 font-display text-3xl font-bold text-navy-900">
        We couldn’t find that destination
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-slate-600">
        The page you requested may have been moved or no longer exists. Return home or browse our
        curated hotels.
      </p>
      <div className="mt-6 flex items-center gap-3">
        <Link
          to="/"
          className="rounded-lg bg-navy-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-navy-800 transition-colors"
        >
          Back to Home
        </Link>
        <Link
          to="/hotels"
          className="rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
        >
          Explore Hotels
        </Link>
      </div>
    </div>
  );
}
