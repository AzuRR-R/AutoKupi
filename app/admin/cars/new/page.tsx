import { CarForm } from '@/components/cars/car-form';

export default function NewCarPage() {
  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold text-gray-900 mb-6">
        Kreiraj novi oglas
      </h1>
      <div className="bg-white shadow rounded-lg p-6">
        <CarForm mode="create" />
      </div>
    </div>
  );
}
