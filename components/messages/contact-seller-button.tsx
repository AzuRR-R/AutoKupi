'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { getOrCreateConversation } from '@/app/actions/messages';

type Props = {
  carId: string;
  /** Pass true when the server component has confirmed the user is logged in. */
  isAuthenticated: boolean;
  /** Pass true when the current user is the seller — hides the button. */
  isSeller: boolean;
};

export function ContactSellerButton({ carId, isAuthenticated, isSeller }: Props) {
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  // Sellers don't contact themselves
  if (isSeller) return null;

  function handleClick() {
    if (!isAuthenticated) {
      router.push(`/sign-in?redirect=/cars/${carId}`);
      return;
    }

    setError(null);
    startTransition(async () => {
      try {
        const { conversationId } = await getOrCreateConversation(carId);
        router.push(`/messages/${conversationId}`);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Greška');
      }
    });
  }

  return (
    <div>
      <button
        onClick={handleClick}
        disabled={isPending}
        className="flex items-center justify-center gap-2 w-full px-6 py-3.5 bg-white border-2 border-indigo-600 text-indigo-600 rounded-xl hover:bg-indigo-50 font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <svg
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
          />
        </svg>
        {isPending ? 'Učitavanje...' : 'Kontaktiraj prodavača'}
      </button>
      {error && (
        <p className="text-red-500 text-xs mt-1.5 text-center">{error}</p>
      )}
    </div>
  );
}
