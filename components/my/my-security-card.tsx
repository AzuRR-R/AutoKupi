type MySecurityCardProps = {
  email: string;
  phone?: string | null;
  phoneVerified?: boolean;
};

export function MySecurityCard({ email, phone, phoneVerified = false }: MySecurityCardProps) {
  return (
    <section id="sigurnost" className="rounded-xl border border-gray-200 bg-white p-5 md:p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-gray-900 mb-4">Kontakt i sigurnost</h2>

      <div className="space-y-3">
        <div className="rounded-lg border border-gray-200 p-3">
          <p className="text-xs text-gray-500">Email</p>
          <p className="text-sm text-gray-900 mt-1">{email}</p>
        </div>

        <div className="rounded-lg border border-gray-200 p-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs text-gray-500">Telefon</p>
              <p className="text-sm text-gray-900 mt-1">{phone || 'Nije dodan'}</p>
            </div>
            <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${
              phoneVerified ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'
            }`}>
              {phoneVerified ? 'Verificiran' : 'Nije verificiran'}
            </span>
          </div>
          <p className="mt-2 text-xs text-gray-500">
            Uređivanje broja i verifikacija koriste postojeći tok kada je dostupan.
          </p>
        </div>

        <div className="rounded-lg border border-gray-200 p-3">
          <p className="text-xs text-gray-500">Lozinka</p>
          <p className="text-sm text-gray-900 mt-1">Promjena lozinke je dostupna kroz postojeći auth flow.</p>
        </div>

        <div className="rounded-lg border border-gray-200 p-3">
          <p className="text-xs text-gray-500">Vidljivost kontakta</p>
          <p className="text-sm text-gray-900 mt-1">Prikaz kontakt preferenci (placeholder UI).</p>
        </div>
      </div>
    </section>
  );
}
