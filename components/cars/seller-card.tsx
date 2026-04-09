import Link from 'next/link';
import { ContactSellerButton } from '@/components/messages/contact-seller-button';
import { Avatar } from '@/components/ui/avatar';

type SellerProfile = {
  full_name?: string | null;
  phone?: string | null;
  city?: string | null;
  bio?: string | null;
  show_phone_on_listing?: boolean | null;
  allow_direct_contact?: boolean | null;
  phone_verified_at?: string | null;
  avatar_url?: string | null;
};

type SellerCardProps = {
  sellerId: string;
  sellerNameFallback: string;
  cityFallback: string;
  profile: SellerProfile | null;
  isAuthenticated: boolean;
  isSeller: boolean;
  carId: string;
};

export function SellerCard({
  sellerId,
  sellerNameFallback,
  cityFallback,
  profile,
  isAuthenticated,
  isSeller,
  carId,
}: SellerCardProps) {
  const displayName = profile?.full_name?.trim() || sellerNameFallback;
  const displayCity = profile?.city?.trim() || cityFallback;
  const displayPhone = (profile?.show_phone_on_listing ?? true)
    ? profile?.phone?.trim() || ''
    : '';
  const allowDirect = profile?.allow_direct_contact ?? true;
  const verified = Boolean(profile?.phone_verified_at);

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-5 shadow-sm">
      <h3 className="text-lg font-bold text-gray-900 mb-4">Prodavač</h3>

      <div className="flex items-center gap-3 mb-4">
        <Avatar
          avatarUrl={profile?.avatar_url}
          fullName={displayName}
          userId={sellerId}
          size="md"
        />
        <div>
          <Link href={`/u/${sellerId}`} className="font-semibold text-gray-900 hover:text-indigo-600 transition-colors">
            {displayName}
          </Link>
          <div className="text-sm text-gray-500">Privatni prodavač</div>
        </div>
      </div>

      <div className="space-y-2 text-sm text-gray-600 mb-4">
        {displayPhone ? <div>Telefon: {displayPhone}</div> : null}
        {displayCity ? <div>Grad: {displayCity}</div> : null}
        {verified ? <div className="text-green-700">Telefon verificiran</div> : null}
        {profile?.bio ? <p className="text-gray-600 leading-relaxed">{profile.bio}</p> : null}
      </div>

      <div className="space-y-2">
        {displayPhone ? (
          <a
            href={`tel:${displayPhone}`}
            className="flex items-center justify-center gap-2 w-full px-6 py-3 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 font-semibold transition-colors shadow-sm"
          >
            Nazovi
          </a>
        ) : null}

        {allowDirect ? (
          <ContactSellerButton carId={carId} isAuthenticated={isAuthenticated} isSeller={isSeller} />
        ) : (
          <button
            disabled
            className="w-full px-6 py-3 bg-gray-100 text-gray-500 rounded-xl cursor-not-allowed font-medium"
          >
            Direktni kontakt nije omogućen
          </button>
        )}
      </div>
    </div>
  );
}
