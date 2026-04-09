import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';

export default async function PostLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect('/sign-in?redirect=/post');
  }

  return <>{children}</>;
}
