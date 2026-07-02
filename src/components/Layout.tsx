import React from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { LayoutDashboard, Search, PlusCircle, LogOut } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { useSettings } from '../context/SettingsContext';
import { useAuth } from '../context/AuthContext';
import Logo from './Logo';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function Layout() {
  const location = useLocation();
  const { settings } = useSettings();
  const { user, signOut } = useAuth();

  const navItems = [
    { path: '/', label: 'Track Status', icon: Search },
    { path: '/intake', label: 'New Job', icon: PlusCircle },
    { path: '/admin', label: 'Admin Panel', icon: LayoutDashboard },
  ];

  return (
    <div className="min-h-screen font-sans transition-colors duration-300">
      <header className="sticky top-0 z-50 border-b border-neutral-200 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2 text-xl font-bold tracking-tight text-neutral-900">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-neutral-900 text-white overflow-hidden">
              <Logo size={24} />
            </div>
            <span>{settings.shopName}</span>
          </Link>

          <nav className="hidden md:flex md:gap-8">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={cn(
                    "flex items-center gap-2 text-sm font-medium transition-colors hover:text-neutral-900",
                    isActive ? "text-neutral-900" : "text-neutral-500"
                  )}
                >
                  <Icon size={16} />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-4">
            {user ? (
              <div className="flex items-center gap-3">
                <span className="hidden text-xs font-medium text-neutral-500 lg:block">{user.email}</span>
                <button
                  onClick={() => signOut()}
                  className="flex items-center gap-2 rounded-full border border-neutral-200 px-4 py-2 text-xs font-semibold text-neutral-600 transition-all hover:bg-neutral-50"
                >
                  <LogOut size={14} />
                  Sign Out
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="rounded-full bg-neutral-900 px-4 py-2 text-xs font-semibold text-white transition-transform hover:scale-105 active:scale-95"
              >
                Sign In
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <Outlet />
      </main>

      <footer className="border-t border-neutral-200 bg-white py-8">
        <div className="mx-auto max-w-7xl px-4 text-center text-xs text-neutral-500 sm:px-6 lg:px-8">
          <p>© {new Date().getFullYear()} {settings.shopName} Computer Repair Shop Management System.</p>
        </div>
      </footer>
    </div>
  );
}
