type MyProfileCardProps = {
  fullName: string;
  email: string;
  phone?: string | null;
  city?: string | null;
  bio?: string | null;
  memberSince?: string;
  phoneVerified?: boolean;
};

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  return parts.slice(0, 2).map((p) => p[0]?.toUpperCase() ?? '').join('');
}

export function MyProfileCard({
  fullName,
  email,
  phone,
  city,
  bio,
  memberSince,
  phoneVerified = false,
}: MyProfileCardProps) {
  return (
    <section id="profil" className="rounded-xl border border-gray-200 bg-white p-5 md:p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-gray-900 mb-4">Profil</h2>

      <div className="flex items-start gap-4">
        <div className="h-14 w-14 rounded-full bg-teal-50 text-teal-700 border border-teal-100 flex items-center justify-center font-semibold">
          {getInitials(fullName)}
        </div>

        <div className="min-w-0">
          <p className="text-base font-semibold text-gray-900 truncate">{fullName}</p>
          <p className="text-sm text-gray-600 truncate">{email}</p>
          <div className="mt-2 inline-flex items-center gap-2 rounded-full border border-gray-200 px-2.5 py-1 text-xs text-gray-700">
            <span className={`h-2 w-2 rounded-full ${phoneVerified ? 'bg-green-500' : 'bg-amber-500'}`} />
            {phoneVerified ? 'Telefon verificiran' : 'Telefon nije verificiran'}
          </div>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="rounded-lg border border-gray-200 p-3">
          <p className="text-xs text-gray-500">Telefon</p>
          <p className="text-sm text-gray-900 mt-1">{phone || 'Nije dodan'}</p>
        </div>
        <div className="rounded-lg border border-gray-200 p-3">
          <p className="text-xs text-gray-500">Lokacija</p>
          <p className="text-sm text-gray-900 mt-1">{city || 'Nije dodana'}</p>
        </div>
      </div>

      <div className="mt-3 rounded-lg border border-gray-200 p-3">
        <p className="text-xs text-gray-500">O meni</p>
        <p className="text-sm text-gray-900 mt-1">{bio || 'Dodajte kratki opis profila (placeholder).'}</p>
      </div>

      <p className="mt-3 text-xs text-gray-500">
        Član od: {memberSince || '—'}
      </p>
    </section>
  );
}
