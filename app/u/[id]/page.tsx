import type { Metadata } from 'next';
import { createClient } from '@/lib/supabase/server';
import { MarketplaceHeader } from '@/components/marketplace/header';
import { getHeaderProfile } from '@/lib/db/header-profile';
import { SellerHeader } from '@/components/seller/seller-header';
import { SellerListingsGrid } from '@/components/seller/seller-listings-grid';

type Props = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const supabase = await createClient();

  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, city')
    .eq('id', id)
    .maybeSingle();

  const sellerName = profile?.full_name || 'Prodavač';
  const title = `${sellerName} | AutoPost`;
  const description = profile?.city
    ? `Pogledajte oglase korisnika ${sellerName} iz ${profile.city} na AutoPost.`
    : `Pogledajte oglase korisnika ${sellerName} na AutoPost.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: [{ url: '/og-default.jpg', width: 1200, height: 630 }],
      locale: 'bs_BA',
      siteName: 'AutoPost',
    },
  };
}

export default async function SellerPublicPage({ params }: Props) {
  const { initialIsAuthenticated, initialUserId, initialAvatarUrl, initialFullName } = await getHeaderProfile();
  const { id } = await params;
  const supabase = await createClient();

  const [{ data: profile }, { data: listings }] = await Promise.all([
    supabase
      .from('profiles')
      .select('id, full_name, city, bio, phone_verified_at, avatar_url')
      .eq('id', id)
      .maybeSingle(),
    supabase
      .from('cars')
      .select(
        `
        *,
        images:car_images(*)
      `
      )
      .eq('user_id', id)
      .eq('status', 'published')
      .order('created_at', { ascending: false }),
  ]);

  const normalizedListings = (listings || []).map((car) => ({
    ...car,
    images: car.images || [],
  }));

  const fallbackName = normalizedListings[0]?.contact_name || 'Prodavač';
  const fallbackCity = normalizedListings[0]?.city || '';

  return (
    <div className="min-h-screen bg-gray-50">
      <MarketplaceHeader
        initialIsAuthenticated={initialIsAuthenticated}
        initialUserId={initialUserId}
        initialAvatarUrl={initialAvatarUrl}
        initialFullName={initialFullName}
      />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <SellerHeader
          profile={profile ? { ...profile, id } : null}
          sellerId={id}
          fallbackName={fallbackName}
          fallbackCity={fallbackCity}
        />

        <section className="space-y-4">
          <h2 className="text-xl font-semibold text-gray-900">Aktivni oglasi</h2>
          <SellerListingsGrid listings={normalizedListings} />
        </section>
      </main>
    </div>
  );
}
