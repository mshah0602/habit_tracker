import { NavLink } from 'react-router-dom';
import { LayoutDashboard, ListChecks, Tag, Bell, Settings } from 'lucide-react';

const NAV = [
  { to: '/dashboard',  Icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/habits',     Icon: ListChecks,       label: 'Habits' },
  { to: '/categories', Icon: Tag,              label: 'Categories' },
  { to: '/reminders',  Icon: Bell,             label: 'Reminders' },
  { to: '/settings',   Icon: Settings,         label: 'Settings' },
];

export function MobileNav() {
  return (
    <nav className="lg:hidden fixed bottom-0 inset-x-0 z-20 bg-white border-t border-eggshell-dark safe-area-inset-bottom">
      <div className="flex items-center justify-around px-4 py-2">
        {NAV.map(({ to, Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 p-2 rounded-xl transition-colors
               ${isActive ? 'text-moss' : 'text-text-hint'}`
            }
            aria-label={label}
          >
            {({ isActive }) => (
              <>
                <Icon size={22} strokeWidth={isActive ? 2.5 : 1.8} />
                <span className="text-[10px] font-medium">{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}

export default MobileNav;
