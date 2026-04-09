import Link from 'next/link';

type SellerProfileData = {
  id: string;
  full_name?: string | null;
  city?: string | null;
  bio?: string | null;
  phone_verified_at?: string | null;
  avatar_url?: string | null;
};

type Props = {
  profile: SellerProfileData | null;
  sellerId: string;
  fallbackName?: string;
  fallbackCity?: string;
};

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'U';
  return parts.slice(0, 2).map((p) => p[0]!.toUpperCase()).join('');
}

export function SellerHeader({ profile, sellerId, fallbackName = 'Prodavač', fallbackCity = '' }: Props) {
  const name = profile?.full_name?.trim() || fallbackName;
  const city = profile?.city?.trim() || fallbackCity;
  const isVerified = Boolean(profile?.phone_verified_at);

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
      <div className="flex items-start gap-4">
        {profile?.avatar_url ? (
          <img
            src={profile.avatar_url}
            alt={name}
            className="w-16 h-16 rounded-full object-cover border border-gray-200"
          />
        ) : (
          <div className="w-16 h-16 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-semibold text-lg">
            {getInitials(name)}
          </div>
        )}

        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold text-gray-900">{name}</h1>
            {isVerified ? (
              <span className="inline-flex items-center rounded-full bg-green-100 text-green-700 text-xs font-medium px-2.5 py-1">
                Telefon verificiran
              </span>
            ) : null}
          </div>

          {city ? <p className="text-sm text-gray-600 mt-1">{city}</p> : null}
          <p className="text-xs text-gray-500 mt-2">Prodavač ID: {sellerId}</p>
          {profile?.bio ? <p className="text-sm text-gray-700 mt-3 leading-relaxed">{profile.bio}</p> : null}

          <Link href="/" className="inline-block mt-4 text-sm font-medium text-indigo-600 hover:text-indigo-700">
            Nazad na oglase
          </Link>
        </div>
      </div>
    </div>
  );
}
