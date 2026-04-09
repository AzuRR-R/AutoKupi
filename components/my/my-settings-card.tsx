export function MySettingsCard() {
  return (
    <section id="postavke" className="rounded-xl border border-gray-200 bg-white p-5 md:p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-gray-900 mb-4">Postavke</h2>

      <div className="space-y-3">
        <div className="rounded-lg border border-gray-200 p-3">
          <p className="text-sm font-medium text-gray-900">Uređivanje profila</p>
          <p className="text-xs text-gray-500 mt-1">
            Ova sekcija je spremna za povezivanje sa postojećim profil edit tokom.
          </p>
        </div>

        <div className="rounded-lg border border-gray-200 p-3">
          <p className="text-sm font-medium text-gray-900">Obavijesti o računu</p>
          <p className="text-xs text-gray-500 mt-1">
            Placeholder UI za buduće account-notification postavke.
          </p>
        </div>

        <div className="rounded-lg border border-gray-200 p-3">
          <p className="text-sm font-medium text-gray-900">Privatnost profila</p>
          <p className="text-xs text-gray-500 mt-1">
            Placeholder UI za kontakt/privacy preference kad backend bude spreman.
          </p>
        </div>
      </div>
    </section>
  );
}
