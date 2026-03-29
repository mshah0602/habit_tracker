import { Outlet } from 'react-router-dom';
import { useEffect } from 'react';
import Sidebar from './Sidebar';
import MobileNav from './MobileNav';
import { useSocket } from '../../hooks/useSocket';

export function AppLayout() {
  // Initialize socket connection for authenticated users
  useSocket();

  return (
    <div className="min-h-screen bg-eggshell">
      <Sidebar />

      {/* Main content — offset for sidebar on desktop */}
      <main className="lg:pl-60 pb-20 lg:pb-0 min-h-screen">
        <Outlet />
      </main>

      <MobileNav />
    </div>
  );
}

export default AppLayout;
