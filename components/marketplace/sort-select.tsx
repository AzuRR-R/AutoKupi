'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useTransition } from 'react';

export function SortSelect() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const currentSort = searchParams.get('sort') || 'newest';

  const handleSortChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const params = new URLSearchParams(searchParams.toString());
    const newSort = e.target.value;
    
    if (newSort && newSort !== 'newest') {
      params.set('sort', newSort);
    } else {
      params.delete('sort');
    }
    
    startTransition(() => {
      router.push(`/?${params.toString()}`);
    });
  };

  return (
    <select
      value={currentSort}
      onChange={handleSortChange}
      disabled={isPending}
      className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-sm bg-white"
    >
      <option value="newest">Najnovije</option>
      <option value="price_asc">Cijena: rastuće</option>
      <option value="price_desc">Cijena: opadajuće</option>
      <option value="year_desc">Godište: najnovije</option>
      <option value="year_asc">Godište: najstarije</option>
    </select>
  );
}
