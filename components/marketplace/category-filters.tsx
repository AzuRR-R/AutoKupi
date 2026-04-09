'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useTransition } from 'react';

const QUICK_FILTERS = [
  { name: 'Sve', value: '', icon: '🚗' },
  { name: 'Ispod cijene', value: 'below_price', icon: '💰' },
  { name: 'Najnoviji oglasi', value: 'newest', icon: '🆕' },
  { name: 'Malo pređenih km', value: 'low_km', icon: '📍' },
  { name: 'Uvoz Njemačka', value: 'germany', icon: '🇩🇪' },
  { name: 'Verificirani prodavači', value: 'verified', icon: '✅' },
  { name: 'Oštećeno vozilo', value: 'damaged', icon: '🔧' },
];

export function CategoryFilters() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  
  const currentQuick = searchParams.get('quick') || '';

  const handleQuickFilterClick = (value: string) => {
    const params = new URLSearchParams(searchParams.toString());

    if (value) {
      params.set('quick', value);
    } else {
      params.delete('quick');
    }

    startTransition(() => {
      router.push(`/?${params.toString()}`);
    });
  };

  return (
    <div className="bg-white border-b border-gray-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2 py-3 overflow-x-auto scrollbar-hide">
          {QUICK_FILTERS.map((filter) => {
            const isActive = currentQuick === filter.value;
            return (
              <button
                key={filter.value || 'all'}
                onClick={() => handleQuickFilterClick(filter.value)}
                disabled={isPending}
                className={`flex items-center gap-2 px-4 py-2 rounded-full whitespace-nowrap transition-all font-medium text-sm border-2 ${
                  isActive
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-md'
                    : 'bg-white text-gray-700 border-gray-200 hover:border-indigo-300 hover:bg-indigo-50'
                } ${isPending ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <span className="text-base">{filter.icon}</span>
                <span>{filter.name}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
