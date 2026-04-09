import Link from 'next/link';
import { CheckCircle } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';

interface SuccessPageProps {
  searchParams: Promise<{
    id?: string;
  }>;
}

export default async function SuccessPage({ searchParams }: SuccessPageProps) {
  const sp = await searchParams;
  const carId = sp?.id ?? null;

  if (!carId) {
    redirect('/post');
  }

  // Get car details
  const supabase = await createClient();
  const { data: car } = await supabase
    .from('cars')
    .select('id, title, public_slug')
    .eq('id', carId)
    .single();

  if (!car) {
    redirect('/post');
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4">
      <div className="max-w-md w-full">
        <div className="bg-white rounded-lg shadow-lg p-8 text-center">
          {/* Success Icon */}
          <div className="mb-6">
            <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
              <CheckCircle className="w-10 h-10 text-green-600" />
            </div>
          </div>

          {/* Title */}
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Oglas objavljen!
          </h1>
          <p className="text-gray-600 mb-8">
            Vaš oglas &ldquo;{car.title}&rdquo; je sada aktivan i vidljiv potencijalnim kupcima.
          </p>

          {/* Actions */}
          <div className="space-y-3">
            <Link
              href={`/cars/${car.public_slug}`}
              className="block w-full px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
            >
              Pogledaj oglas
            </Link>
            
            <Link
              href="/my"
              className="block w-full px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium"
            >
              Moji oglasi
            </Link>
            
            <Link
              href="/post"
              className="block w-full px-6 py-3 text-blue-600 hover:text-blue-700 font-medium"
            >
              Postavi još jedan oglas
            </Link>
          </div>

          {/* Info Box */}
          <div className="mt-8 p-4 bg-blue-50 border border-blue-200 rounded-lg text-left">
            <h3 className="font-medium text-blue-900 mb-2">Šta dalje?</h3>
            <ul className="text-sm text-blue-800 space-y-1">
              <li>• Vaš oglas je sada pretraživ na početnoj stranici</li>
              <li>• Kupci vas mogu kontaktirati putem telefona</li>
              <li>• Oglas možete urediti ili obrisati iz &ldquo;Moji oglasi&rdquo;</li>
              <li>• Generirajte video za veću vidljivost (uskoro)</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
