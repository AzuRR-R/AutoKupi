import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getFavoriteIds } from '@/app/actions/favorites';
import { FavoriteButton } from '@/components/favorites/favorite-button';
import Link from 'next/link';
import { getCarBySlug } from '@/lib/db/cars';
import { PublicGallery } from '@/components/cars/public-gallery';
import { MarketplaceHeader } from '@/components/marketplace/header';
import { getHeaderProfile } from '@/lib/db/header-profile';
import { Badge } from '@/components/ui/badge';
import { createClient } from '@/lib/supabase/server';
import { ContactSellerButton } from '@/components/messages/contact-seller-button';
import { VehicleSpecs } from '@/components/cars/VehicleSpecs';
import { SellerCard } from '@/components/cars/seller-card';

export const dynamic = 'force-dynamic';

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const car = await getCarBySlug(slug);

  if (!car) {
    return {};
  }

  const title = `${car.make} ${car.model} ${car.year} - ${car.price.toLocaleString()} BAM | AutoPost`;
  const description =
    car.description?.slice(0, 160) ||
    `${car.make} ${car.model} ${car.year}, ${car.mileage?.toLocaleString()} km, ${car.city}. Pogledajte oglas na AutoPost.`;
  const image = car.cover_image_url || '/og-default.jpg';

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: [{ url: image, width: 1200, height: 630 }],
      type: 'website',
      locale: 'bs_BA',
      siteName: 'AutoPost',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [image],
    },
  };
}

export default async function PublicCarPage({ params }: Props) {
  const { initialIsAuthenticated, initialUserId, initialAvatarUrl, initialFullName } = await getHeaderProfile();
  const { slug } = await params;
  const car = await getCarBySlug(slug);

  if (!car) {
    notFound();
  }

  // Get current user (for ContactSellerButton auth/seller checks)
  const supabaseAuth = await createClient();
  const {
    data: { user: currentUser },
  } = await supabaseAuth.auth.getUser();

  const isAuthenticated = !!currentUser;
  const isSeller = !!currentUser && currentUser.id === car.user_id;
  const favoriteIds = currentUser ? await getFavoriteIds() : [];
  const initialIsFavorited = favoriteIds.includes(car.id);

  const { data: sellerProfile } = await supabaseAuth
    .from('profiles')
    .select(
      'full_name, phone, city, bio, show_phone_on_listing, allow_direct_contact, phone_verified_at, avatar_url'
    )
    .eq('id', car.user_id)
    .maybeSingle();

  // Get video URL if exists
  let videoPublicUrl: string | null = null;
  if (car.video_url) {
    try {
      const supabase = await createClient();
      const videoPath = `${car.id}/output.mp4`;
      const { data } = supabase.storage
        .from('car-videos')
        .getPublicUrl(videoPath);
      if (data?.publicUrl) {
        videoPublicUrl = data.publicUrl;
      }
    } catch (error) {
      console.error('Error getting video URL:', error);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <MarketplaceHeader
        initialIsAuthenticated={initialIsAuthenticated}
        initialUserId={initialUserId}
        initialAvatarUrl={initialAvatarUrl}
        initialFullName={initialFullName}
      />

      {/* Breadcrumb */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5">
          <nav className="flex items-center text-xs text-gray-500">
            <Link href="/" className="hover:text-indigo-600 transition-colors">
              Početna
            </Link>
            <svg className="w-3 h-3 mx-1.5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
            </svg>
            <Link href="/" className="hover:text-indigo-600 transition-colors">
              Automobili
            </Link>
            <svg className="w-3 h-3 mx-1.5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
            </svg>
            <Link href={`/?make=${car.make}`} className="hover:text-indigo-600 transition-colors">
              {car.make}
            </Link>
            <svg className="w-3 h-3 mx-1.5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
            </svg>
            <span className="text-gray-900 font-medium">{car.model}</span>
          </nav>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Gallery & Details */}
          <div className="lg:col-span-2 space-y-6">
            {/* Image Gallery */}
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden shadow-sm">
              <PublicGallery images={car.images || []} carTitle={car.title} />
            </div>

            <VehicleSpecs car={car} />

            {/* Description */}
            <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Opis</h2>
              {car.description ? (
                <p className="text-gray-700 whitespace-pre-wrap leading-relaxed text-base">
                  {car.description}
                </p>
              ) : (
                <p className="text-gray-500 italic">Nema opisa.</p>
              )}
            </div>

            {/* Technical Details Table */}
            <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Tehnički podaci</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex justify-between py-3 px-4 bg-gray-50 rounded-lg">
                  <span className="text-gray-600 font-medium">Marka</span>
                  <span className="text-gray-900 font-semibold">{car.make}</span>
                </div>
                <div className="flex justify-between py-3 px-4 bg-gray-50 rounded-lg">
                  <span className="text-gray-600 font-medium">Model</span>
                  <span className="text-gray-900 font-semibold">{car.model}</span>
                </div>
                <div className="flex justify-between py-3 px-4 bg-gray-50 rounded-lg">
                  <span className="text-gray-600 font-medium">Godište</span>
                  <span className="text-gray-900 font-semibold">{car.year}</span>
                </div>
                {car.mileage && (
                  <div className="flex justify-between py-3 px-4 bg-gray-50 rounded-lg">
                    <span className="text-gray-600 font-medium">Kilometraža</span>
                    <span className="text-gray-900 font-semibold">{car.mileage.toLocaleString()} km</span>
                  </div>
                )}
                <div className="flex justify-between py-3 px-4 bg-gray-50 rounded-lg">
                  <span className="text-gray-600 font-medium">Grad</span>
                  <span className="text-gray-900 font-semibold">{car.city}</span>
                </div>
                <div className="flex justify-between py-3 px-4 bg-gray-50 rounded-lg">
                  <span className="text-gray-600 font-medium">Cijena</span>
                  <span className="text-gray-900 font-semibold">{car.price.toLocaleString()} {car.currency}</span>
                </div>
              </div>
            </div>

            {/* Video Section */}
            {videoPublicUrl && (
              <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm">
                <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <svg className="w-6 h-6 text-indigo-600" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M2 6a2 2 0 012-2h6a2 2 0 012 2v8a2 2 0 01-2 2H4a2 2 0 01-2-2V6zM14.553 7.106A1 1 0 0014 8v4a1 1 0 00.553.894l2 1A1 1 0 0018 13V7a1 1 0 00-1.447-.894l-2 1z" />
                  </svg>
                  Video
                </h2>
                <div className="aspect-[9/16] max-w-sm mx-auto bg-black rounded-lg overflow-hidden">
                  <video
                    src={videoPublicUrl}
                    controls
                    className="w-full h-full"
                    preload="metadata"
                  >
                    Vaš pretraživač ne podržava video.
                  </video>
                </div>
              </div>
            )}
          </div>

          {/* Right Column - Sticky Sidebar */}
          <div className="lg:col-span-1">
            <div className="lg:sticky lg:top-20 space-y-4">
              {/* Price Card */}
              <div className="bg-white rounded-lg border border-gray-200 p-5 shadow-sm">
                {/* Price */}
                <div className="mb-5">
                  <div className="text-3xl font-bold text-gray-900 mb-1">
                    {car.price.toLocaleString()}
                    <span className="text-lg text-gray-500 font-medium ml-2">{car.currency}</span>
                  </div>
                  <div className="mt-3 mb-2 flex items-start justify-between gap-3">
                    <h1 className="text-xl font-bold text-gray-900">
                      {car.make} {car.model}
                    </h1>
                    <FavoriteButton
                      carId={car.id}
                      initialIsFavorited={initialIsFavorited}
                      isAuthenticated={isAuthenticated}
                      className="w-10 h-10 flex-shrink-0"
                    />
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <span>{car.year}</span>
                    <span>•</span>
                    {car.mileage && (
                      <>
                        <span>{car.mileage.toLocaleString()} km</span>
                        <span>•</span>
                      </>
                    )}
                    <span>{car.city}</span>
                  </div>
                </div>

                <div className="space-y-3">
                  <button className="flex items-center justify-center gap-2 w-full px-6 py-3 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 font-medium transition-colors">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                    </svg>
                    Podijeli
                  </button>
                </div>
              </div>

              <SellerCard
                sellerId={car.user_id || 'unknown-seller'}
                sellerNameFallback={car.contact_name}
                cityFallback={car.city}
                profile={sellerProfile}
                isAuthenticated={isAuthenticated}
                isSeller={isSeller}
                carId={car.id}
              />

              {/* Safety Tips */}
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                <div className="flex items-start gap-2">
                  <svg className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                  <div className="text-sm text-amber-800">
                    <div className="font-semibold mb-1.5">Sigurnosni savjeti</div>
                    <ul className="space-y-1 text-xs leading-relaxed">
                      <li>• Sastanak na javnom mjestu</li>
                      <li>• Provjeri vozilo prije kupovine</li>
                      <li>• Plati nakon preuzimanja</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Back Link */}
        <div className="mt-8">
          <Link href="/" className="inline-flex items-center text-indigo-600 hover:text-indigo-700 font-medium transition-colors">
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Nazad na oglase
          </Link>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center text-gray-500 text-sm">
            <p>© 2024 AutoPost. Sva prava zadržana.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
