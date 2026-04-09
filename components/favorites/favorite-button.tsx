'use client';

import { useOptimistic, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { toggleFavorite } from '@/app/actions/favorites';

interface FavoriteButtonProps {
  carId: string;
  initialIsFavorited: boolean;
  isAuthenticated?: boolean;
  className?: string;
}

export function FavoriteButton({
  carId,
  initialIsFavorited,
  isAuthenticated = true,
  className = '',
}: FavoriteButtonProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [serverState, setServerState] = useState(initialIsFavorited);
  const [optimisticIsFavorited, setOptimisticIsFavorited] = useOptimistic(
    serverState,
    (_state, nextValue: boolean) => nextValue
  );

  const handleClick = () => {
    if (!isAuthenticated) {
      router.push('/sign-in');
      return;
    }

    if (isPending) return;

    startTransition(async () => {
      setOptimisticIsFavorited(!optimisticIsFavorited);
      try {
        const result = await toggleFavorite(carId);
        setServerState(result.isFavorited);
        setOptimisticIsFavorited(result.isFavorited);
      } catch {
        setOptimisticIsFavorited(serverState);
      }
    });
  };

  const isActive = optimisticIsFavorited;

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={isPending}
      aria-label={isActive ? 'Ukloni iz sačuvanih' : 'Sačuvaj oglas'}
      aria-pressed={isActive}
      className={`inline-flex items-center justify-center rounded-full bg-white/95 border border-gray-200 shadow-md hover:shadow-lg transition-all disabled:opacity-60 disabled:cursor-not-allowed ${className}`}
    >
      <svg
        viewBox="0 0 24 24"
        className={`w-5 h-5 ${isActive ? 'text-red-500' : 'text-gray-600'}`}
        fill={isActive ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth={2}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M21.435 6.582a5.373 5.373 0 00-7.6 0L12 8.416l-1.835-1.834a5.373 5.373 0 00-7.6 7.6L12 23.347l9.435-9.165a5.373 5.373 0 000-7.6z"
        />
      </svg>
    </button>
  );
}
