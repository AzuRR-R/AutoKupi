import Link from 'next/link';
import { getAllCars } from '@/lib/db/cars';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { CarsTable } from '@/components/admin/cars-table';
import { Button } from '@/components/ui/button';

export default async function AdminDashboard() {
  const cars = await getAllCars();
  
  const stats = {
    total: cars.length,
    published: cars.filter(c => c.status === 'published').length,
    ready: cars.filter(c => c.status === 'ready').length,
    drafts: cars.filter(c => c.status === 'draft').length,
    failed: cars.filter(c => c.status === 'failed').length,
    withVideo: cars.filter(c => c.video_url).length,
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Kontrolna tabla</h1>
          <p className="mt-2 text-sm text-gray-600">
            Upravljajte oglasima i objavama na društvenim mrežama
          </p>
        </div>
        <Link href="/admin/cars/new">
          <Button variant="primary" size="lg">
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Novi oglas
          </Button>
        </Link>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card padding="md">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="text-4xl">📝</div>
            </div>
            <div className="ml-5 flex-1">
              <p className="text-sm font-medium text-gray-500">Ukupno oglasa</p>
              <p className="text-3xl font-bold text-gray-900">{stats.total}</p>
            </div>
          </div>
        </Card>

        <Card padding="md">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="text-4xl">✅</div>
            </div>
            <div className="ml-5 flex-1">
              <p className="text-sm font-medium text-gray-500">Objavljeni</p>
              <p className="text-3xl font-bold text-green-600">{stats.published}</p>
            </div>
          </div>
        </Card>

        <Card padding="md">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="text-4xl">🎥</div>
            </div>
            <div className="ml-5 flex-1">
              <p className="text-sm font-medium text-gray-500">Sa videom</p>
              <p className="text-3xl font-bold text-indigo-600">{stats.withVideo}</p>
            </div>
          </div>
        </Card>

        <Card padding="md">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="text-4xl">📋</div>
            </div>
            <div className="ml-5 flex-1">
              <p className="text-sm font-medium text-gray-500">Skice</p>
              <p className="text-3xl font-bold text-gray-600">{stats.drafts}</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Cars List */}
      <Card>
        <CardHeader>
          <CardTitle>Svi oglasi</CardTitle>
        </CardHeader>
        <CardContent>
          {cars.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-6xl mb-4">🚗</div>
              <p className="text-lg text-gray-600 mb-2 font-medium">Još nema oglasa</p>
              <p className="text-sm text-gray-500 mb-6">
                Kreirajte prvi oglas za početak
              </p>
              <Link href="/admin/cars/new">
                <Button variant="primary">
                  Kreiraj prvi oglas
                </Button>
              </Link>
            </div>
          ) : (
            <CarsTable cars={cars} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
