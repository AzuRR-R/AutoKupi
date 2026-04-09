type MyDashboardStatsProps = {
  totalListings: number;
  activeListings: number;
  draftListings: number;
  archivedListings: number;
};

const statItems = (props: MyDashboardStatsProps) => [
  { label: 'Aktivni oglasi', value: props.activeListings, tone: 'text-green-600' },
  { label: 'Skice', value: props.draftListings, tone: 'text-gray-700' },
  { label: 'Arhivirani / prodani', value: props.archivedListings, tone: 'text-slate-600' },
  { label: 'Ukupno oglasa', value: props.totalListings, tone: 'text-indigo-600' },
  { label: 'Pregledi', value: '—', tone: 'text-gray-400', placeholder: true },
  { label: 'Poruke', value: '—', tone: 'text-gray-400', placeholder: true },
  { label: 'Sačuvani oglasi', value: '—', tone: 'text-gray-400', placeholder: true },
];

export function MyDashboardStats(props: MyDashboardStatsProps) {
  return (
    <section className="space-y-3">
      <div className="flex items-end justify-between">
        <h2 className="text-lg font-semibold text-gray-900">Pregled računa</h2>
        <p className="text-xs text-gray-500">Neki podaci su informativni</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {statItems(props).map((item) => (
          <div key={item.label} className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
            <p className="text-xs text-gray-500">{item.label}</p>
            <p className={`mt-1 text-2xl font-bold ${item.tone}`}>{item.value}</p>
            {item.placeholder && <p className="text-[11px] text-gray-400 mt-1">placeholder</p>}
          </div>
        ))}
      </div>
    </section>
  );
}
