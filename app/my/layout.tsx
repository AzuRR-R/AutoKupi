import type { ReactNode } from 'react';
import { MyTopBar } from '@/components/my/my-topbar';

export default function MyLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-gray-50">
      <MyTopBar />
      <main>{children}</main>
    </div>
  );
}
