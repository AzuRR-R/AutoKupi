import { SignUpForm } from '@/components/auth/sign-up-form';
import { MarketplaceHeader } from '@/components/marketplace/header';
import { getHeaderProfile } from '@/lib/db/header-profile';
import Link from 'next/link';

type Props = {
  searchParams: Promise<{ redirect?: string }>;
};

export default async function SignUpPage({ searchParams }: Props) {
  const { initialIsAuthenticated, initialUserId, initialAvatarUrl, initialFullName } = await getHeaderProfile();
  const sp = await searchParams;
  const redirect = sp?.redirect || '/sign-in';

  return (
    <div className="min-h-screen bg-gray-50">
      <MarketplaceHeader
        initialIsAuthenticated={initialIsAuthenticated}
        initialUserId={initialUserId}
        initialAvatarUrl={initialAvatarUrl}
        initialFullName={initialFullName}
      />
      
      <div className="flex items-center justify-center px-4 py-12">
        <div className="max-w-md w-full">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Registracija</h1>
            <p className="text-gray-600">Kreirajte novi račun</p>
          </div>
          
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8">
            <SignUpForm redirect={redirect} />
          </div>

          <div className="mt-6 text-center">
            <Link
              href="/"
              className="text-sm text-gray-600 hover:text-gray-900 font-medium"
            >
              ← Nazad na početnu
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
