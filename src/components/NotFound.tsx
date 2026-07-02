import React from 'react';
import { Link } from 'react-router-dom';
import { Home, AlertTriangle } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-amber-50 text-amber-600">
        <AlertTriangle size={40} />
      </div>
      <h1 className="text-4xl font-black tracking-tight text-neutral-900">404 - Page Not Found</h1>
      <p className="mt-4 text-lg text-neutral-500">The page you are looking for doesn't exist or has been moved.</p>
      <Link
        to="/"
        className="mt-8 flex items-center gap-2 rounded-full bg-neutral-900 px-8 py-3 font-bold text-white transition-transform hover:scale-105 active:scale-95"
      >
        <Home size={20} />
        Back to Home
      </Link>
    </div>
  );
}
