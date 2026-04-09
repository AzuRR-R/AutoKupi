import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { getUserCars } from '@/lib/db/user-cars';
import { MyListingsTable } from '@/components/my/my-listings-table';
import { MyDashboardSidebar } from '@/components/my/my-dashboard-sidebar';
import { MyDashboardStats } from '@/components/my/my-dashboard-stats';
import { getDashboardProfile } from '@/app/actions/profile';
import { MyProfileSettingsForm } from '@/components/my/my-profile-settings-form';
import { AvatarUpload } from '@/components/my/avatar-upload';

export const dynamic = 'force-dynamic';

export default async function MyListingsPage() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect('/sign-in?redirect=/my');
  }

  const cars = await getUserCars(user.id);

  const activeListings = cars.filter((c) => c.status === 'published' || c.status === 'ready').length;
  const draftListings = cars.filter((c) => c.status === 'draft').length;
  const archivedListings = cars.filter((c) => c.status === 'failed').length;

  const email = user.email || 'N/A';
  const profileRes = await getDashboardProfile();
  const profile = profileRes.success
    ? profileRes.data
      : {
        full_name: '',
        phone: '',
        city: '',
        bio: '',
        show_phone_on_listing: true,
        allow_direct_contact: true,
        email_notifications: true,
        phone_verified_at: null,
        avatar_url: null,
      };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Moj profil</h1>
          <p className="text-sm text-gray-600 mt-1">Upravljajte profilom, oglasima i sigurnošću računa.</p>
        </div>

        <Link
          href="/post"
          className="px-5 py-2.5 bg-teal-600 text-white rounded-xl hover:bg-teal-700 font-medium transition-colors shadow-sm text-sm"
        >
          + Novi oglas
        </Link>
      </div>

      <MyDashboardStats
        totalListings={cars.length}
        activeListings={activeListings}
        draftListings={draftListings}
        archivedListings={archivedListings}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-start">
        <div className="lg:col-span-3">
          <div className="lg:sticky lg:top-24">
            <MyDashboardSidebar />
          </div>
        </div>

        <div className="lg:col-span-9 space-y-4">
          <div className="rounded-xl border border-gray-200 bg-white p-5 md:p-6 shadow-sm">
            <div className="mb-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Profil i postavke</h2>
                <p className="text-sm text-gray-600 mt-1">Email: {email}</p>
              </div>

              <AvatarUpload
                userId={user.id}
                fullName={profile.full_name}
                initialAvatarUrl={profile.avatar_url}
              />
            </div>
            <MyProfileSettingsForm
              initialData={{
                ...profile,
                phone_verified_at: profile.phone_verified_at || user.phone_confirmed_at || null,
              }}
            />
          </div>

          <section id="oglasi" className="rounded-xl border border-gray-200 bg-white p-5 md:p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900">Moji oglasi</h2>
              <span className="text-xs text-gray-500">Aktivno: {activeListings} · Skice: {draftListings}</span>
            </div>

            {cars.length > 0 ? (
              <MyListingsTable cars={cars} />
            ) : (
              <div className="rounded-lg border border-dashed border-gray-300 p-10 text-center bg-gray-50">
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Nema oglasa</h3>
                <p className="text-gray-600 mb-5">Postavi svoj prvi oglas i počni prodavati.</p>
                <Link
                  href="/post"
                  className="inline-block px-6 py-3 bg-teal-600 text-white rounded-lg hover:bg-teal-700 font-medium"
                >
                  Postavi oglas
                </Link>
              </div>
            )}
          </section>

        </div>
      </div>
    </div>
  );
}
