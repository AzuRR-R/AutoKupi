import { redirect } from 'next/navigation';
import { SetupForm } from '@/components/auth/setup-form';

type Props = {
  searchParams: Promise<{ key?: string }>;
};

export default async function SetupPage({ searchParams }: Props) {
  const awaitedSearchParams = await searchParams;
  const setupSecret = process.env.SETUP_SECRET;
  const providedKey = awaitedSearchParams.key;

  // If no SETUP_SECRET is configured, redirect to login
  if (!setupSecret) {
    redirect('/login');
  }

  // If no key provided or key doesn't match, redirect to login
  if (!providedKey || providedKey !== setupSecret) {
    redirect('/login');
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full px-6">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Početno podešavanje</h1>
          <p className="text-gray-600 mt-2">
            Kreirajte admin nalog za početak
          </p>
          <div className="mt-4 p-3 bg-blue-50 border border-blue-200 text-blue-700 rounded text-sm">
            <p className="font-semibold">⚠️ Ova stranica je dostupna samo jednom</p>
            <p className="mt-1">Nakon kreiranja prvog admina, uklonite SETUP_SECRET iz varijabli okruženja.</p>
          </div>
        </div>
        <SetupForm />
      </div>
    </div>
  );
}
