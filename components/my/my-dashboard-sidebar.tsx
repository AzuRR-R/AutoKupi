'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { usePathname } from 'next/navigation';

const items = [
  { id: 'profil', label: 'Profil' },
  { id: 'oglasi', label: 'Moji oglasi' },
  { id: 'favoriti', label: 'Sačuvani oglasi', href: '/my/favorites' },
  { id: 'sigurnost', label: 'Kontakt i sigurnost' },
  { id: 'postavke', label: 'Postavke' },
];

export function MyDashboardSidebar() {
  const pathname = usePathname();

  const rootPath = useMemo(() => (pathname.startsWith('/my') ? '/my' : '/my'), [pathname]);

  return (
    <aside className="rounded-xl border border-gray-200 bg-white p-3 md:p-4 shadow-sm">
      <nav className="grid grid-cols-2 md:grid-cols-1 gap-2">
        {items.map((item) => (
          <Link
            key={item.id}
            href={item.href ?? `${rootPath}#${item.id}`}
            className="px-3 py-2.5 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 hover:text-gray-900 transition-colors border border-transparent hover:border-gray-200"
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </aside>
  );
}
