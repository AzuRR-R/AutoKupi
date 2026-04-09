'use client';

import Link from 'next/link';

interface AuthButtonsProps {
  isAuthenticated: boolean;
  loading: boolean;
  onLogout: () => void;
}

export function AuthButtons({ isAuthenticated, loading, onLogout }: AuthButtonsProps) {
  if (loading) {
    return (
      <div className="flex items-center gap-2 shrink-0 whitespace-nowrap">
        <div className="w-20 h-11 min-h-[44px] bg-gray-200 rounded-lg animate-pulse"></div>
        <div className="w-24 h-11 min-h-[44px] bg-gray-200 rounded-lg animate-pulse"></div>
      </div>
    );
  }

  if (isAuthenticated) {
    return (
      <div className="flex items-center gap-2 shrink-0 whitespace-nowrap">
        <Link
          href="/my"
          className="hidden sm:inline-flex px-4 py-2 text-sm font-medium text-gray-800 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors touch-manipulation"
        >
          Moji oglasi
        </Link>

        <button
          onClick={onLogout}
          className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] px-4 py-2 text-sm font-medium text-gray-800 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors touch-manipulation"
        >
          Odjava
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 shrink-0 whitespace-nowrap">
      <Link
        href="/sign-in"
        className="inline-flex items-center justify-center min-h-[44px] px-4 py-2 text-sm font-medium text-gray-800 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors touch-manipulation"
      >
        Prijava
      </Link>
      <Link
        href="/sign-up"
        className="inline-flex items-center justify-center min-h-[44px] px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold rounded-lg transition-colors touch-manipulation"
      >
        Registracija
      </Link>
    </div>
  );
}
