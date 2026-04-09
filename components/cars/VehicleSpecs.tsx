import type { Car } from '@/types/database';

type SpecItem = {
  label: string;
  value: string | null | undefined;
};

function formatEngineLiters(engineCc: number | null | undefined): string | null {
  if (!engineCc || engineCc <= 0) return null;
  return `${(engineCc / 1000).toFixed(1)} L`;
}

export function VehicleSpecs({ car }: { car: Car }) {
  const specs: SpecItem[] = [
    { label: 'Pogon', value: car.drivetrain },
    { label: 'Broj brzina', value: car.gear_count },
    { label: 'Broj vrata', value: car.door_count },
    { label: 'Broj sjedišta', value: car.seat_count },
    { label: 'Vlasništvo', value: car.ownership },
    { label: 'Strana volana', value: car.steering_side },
    { label: 'Oštećenje', value: car.damage_status },
    { label: 'Emisioni standard', value: car.emission_standard },
    { label: 'Klima', value: car.climate_type },
    { label: 'Boja', value: car.exterior_color },
    { label: 'Karoserija', value: car.body_type },
    { label: 'Zapremina motora', value: formatEngineLiters(car.engine_cc) },
  ];

  const visibleSpecs = specs.filter((item) => item.value && item.value.trim() !== '');
  const equipment = (car.equipment ?? []).filter((item) => item && item.trim() !== '');
  const safety = (car.safety ?? []).filter((item) => item && item.trim() !== '');

  if (visibleSpecs.length === 0 && equipment.length === 0 && safety.length === 0) {
    return null;
  }

  return (
    <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm space-y-6">
      <h2 className="text-xl font-bold text-gray-900">Specifikacije vozila</h2>

      {visibleSpecs.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleSpecs.map((item) => (
            <div key={item.label} className="rounded-lg bg-gray-50 px-4 py-3">
              <p className="text-xs text-gray-500">{item.label}</p>
              <p className="text-base font-semibold text-gray-900 mt-1">{item.value}</p>
            </div>
          ))}
        </div>
      )}

      {equipment.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-gray-800">Oprema</h3>
          <div className="flex flex-wrap gap-2">
            {equipment.map((item) => (
              <span
                key={item}
                className="px-3 py-1 rounded-full bg-gray-100 text-sm text-gray-800"
              >
                {item}
              </span>
            ))}
          </div>
        </div>
      )}

      {safety.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-gray-800">Sigurnost</h3>
          <div className="flex flex-wrap gap-2">
            {safety.map((item) => (
              <span
                key={item}
                className="px-3 py-1 rounded-full bg-gray-100 text-sm text-gray-800"
              >
                {item}
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
