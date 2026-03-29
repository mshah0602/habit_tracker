import { NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, ListChecks, Tag, Bell, Settings, LogOut } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { getInitials } from '../../lib/utils';

const NAV = [
  { to: '/dashboard',  label: 'Dashboard',  Icon: LayoutDashboard },
  { to: '/habits',     label: 'My Habits',  Icon: ListChecks },
  { to: '/categories', label: 'Categories', Icon: Tag },
  { to: '/reminders',  label: 'Reminders',  Icon: Bell },
  { to: '/settings',   label: 'Settings',   Icon: Settings },
];

export function Sidebar() {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();

  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <aside className="hidden lg:flex flex-col w-60 h-screen bg-white border-r border-eggshell-dark fixed left-0 top-0 z-10">
      {/* Logo */}
      <div className="px-6 py-6 border-b border-eggshell-dark">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-moss flex items-center justify-center">
            <span className="text-mustard font-bold text-sm font-mono">H</span>
          </div>
          <span className="font-display text-xl font-semibold text-text-primary tracking-tight">HabitFlow</span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        {NAV.map(({ to, label, Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `nav-link ${isActive ? 'active' : ''}`
            }
          >
            <Icon size={18} />
            <span className="text-sm">{label}</span>
          </NavLink>
        ))}
      </nav>

      {/* User section */}
      <div className="px-3 py-4 border-t border-eggshell-dark">
        <div className="flex items-center gap-3 px-3 py-2 rounded-xl">
          <div className="w-9 h-9 rounded-full bg-moss flex items-center justify-center flex-shrink-0">
            <span className="text-white text-xs font-semibold">{getInitials(user?.name)}</span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-text-primary truncate">{user?.name}</p>
            <p className="text-xs text-text-hint truncate">{user?.email}</p>
          </div>
          <button
            onClick={handleLogout}
            className="p-1.5 rounded-lg text-text-hint hover:bg-eggshell hover:text-danger transition-colors"
            aria-label="Sign out"
          >
            <LogOut size={15} />
          </button>
        </div>
      </div>
    </aside>
  );
}

export default Sidebar;
