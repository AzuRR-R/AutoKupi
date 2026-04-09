import { notFound } from 'next/navigation';
import { getCarById } from '@/lib/db/cars';
import { CarForm } from '@/components/cars/car-form';

type Props = {
  params: Promise<{ id: string }>;
};

export default async function EditCarPage({ params }: Props) {
  const { id } = await params;
  const car = await getCarById(id);

  if (!car) {
    notFound();
  }

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold text-gray-900 mb-6">
        Uredi oglas
      </h1>
      <div className="bg-white shadow rounded-lg p-6">
        <CarForm car={car} mode="edit" />
      </div>
    </div>
  );
}
