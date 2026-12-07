import { Outlet } from 'react-router-dom';
import { Footer, Navbar } from '../components';

export function CustomerLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
