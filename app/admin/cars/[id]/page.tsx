import 'server-only';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { getCarById } from '@/lib/db/cars';
import { getPublishLogs } from '@/lib/db/publish-logs';
import { getInstagramJobForCar } from '@/lib/db/instagram-jobs';
import { ImageUploader } from '@/components/cars/image-uploader';
import { DeleteCarButton } from '@/components/cars/delete-car-button';
import { GenerateVideoButton } from '@/components/cars/generate-video-button';
import { CopyLinkButton } from '@/components/cars/copy-link-button';
import { RegenerateVideoButton } from '@/components/cars/regenerate-video-button';
import { VideoHistory } from '@/components/cars/video-history';
import { InstagramJobCard } from '@/components/admin/instagram-job-card';
import { Badge } from '@/components/ui/badge';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Alert } from '@/components/ui/alert';

type Props = {
  params: Promise<{ id: string }>;
};

export default async function CarDetailPage({ params }: Props) {
  const { id } = await params;
  const car = await getCarById(id);

  if (!car) {
    notFound();
  }

  // Fetch publish logs and Instagram job in parallel
  const [publishLogs, igJob] = await Promise.all([
    getPublishLogs(id),
    getInstagramJobForCar(id),
  ]);
  const videoLogs = publishLogs.filter(log => log.stage === 'video_generate');

  // Always attempt to get public URL for video
  // Video path is always: ${carId}/output.mp4
  // Bucket is PUBLIC, so no signed URL needed
  let videoPublicUrl: string | null = null;
  
  try {
    const supabase = await createClient();

    // Always try to load video from ${carId}/output.mp4
    const videoPath = `${id}/output.mp4`;
    const { data } = supabase.storage
      .from('car-videos')
      .getPublicUrl(videoPath);

    if (data?.publicUrl) {
      videoPublicUrl = data.publicUrl;
    }
  } catch (error) {
    // Fail silently - log error but don't break page
    console.error('Error getting public URL for video:', error);
  }

  // Helper function to get status badge variant
  const getStatusVariant = (status: string) => {
    switch (status) {
      case 'published': return 'success';
      case 'ready': return 'info';
      case 'draft': return 'default';
      case 'failed': return 'danger';
      default: return 'default';
    }
  };

  return (
    <div className="max-w-7xl mx-auto">
      {/* Header with badges */}
      <div className="mb-6">
        <div className="flex flex-wrap items-center gap-3 mb-3">
          <h1 className="text-3xl font-bold text-gray-900">
            {car.make} {car.model}
          </h1>
          <Badge variant={getStatusVariant(car.status)} size="md">
            {car.status}
          </Badge>
          <Badge variant="default" size="md">
            📷 {car.images?.length || 0} slika
          </Badge>
          <Badge variant={videoPublicUrl ? 'success' : 'default'} size="md">
            {videoPublicUrl ? '🎥 Video spreman' : '🎥 Bez videa'}
          </Badge>
        </div>
        <p className="text-gray-600">
          {car.year} • {car.city} • {car.price.toLocaleString()} {car.currency}
        </p>
        <div className="flex gap-2 mt-4">
          <Link
            href={`/admin/cars/${car.id}/edit`}
            className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium transition-colors"
          >
            ✏️ Uredi detalje
          </Link>
          <Link
            href={`/cars/${car.public_slug}`}
            target="_blank"
            className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 font-medium transition-colors"
          >
            👁️ Pogledaj javnu stranicu
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Car Details */}
          <Card>
            <CardHeader>
              <CardTitle>Detalji vozila</CardTitle>
            </CardHeader>
            <CardContent>
            <dl className="grid grid-cols-2 gap-4">
              <div>
                <dt className="text-sm font-medium text-gray-500">Naslov</dt>
                <dd className="mt-1 text-sm text-gray-900">{car.title}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Cijena</dt>
                <dd className="mt-1 text-sm text-gray-900">
                  {car.price.toLocaleString()} {car.currency}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Marka</dt>
                <dd className="mt-1 text-sm text-gray-900">{car.make}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Model</dt>
                <dd className="mt-1 text-sm text-gray-900">{car.model}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Godište</dt>
                <dd className="mt-1 text-sm text-gray-900">{car.year}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Kilometraža</dt>
                <dd className="mt-1 text-sm text-gray-900">
                  {car.mileage ? `${car.mileage.toLocaleString()} km` : 'N/A'}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Grad</dt>
                <dd className="mt-1 text-sm text-gray-900">{car.city}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Status</dt>
                <dd className="mt-1">
                  <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                    car.status === 'published' ? 'bg-green-100 text-green-800' :
                    car.status === 'ready' ? 'bg-blue-100 text-blue-800' :
                    car.status === 'draft' ? 'bg-gray-100 text-gray-800' :
                    'bg-red-100 text-red-800'
                  }`}>
                    {car.status}
                  </span>
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="text-sm font-medium text-gray-500">Kontakt</dt>
                <dd className="mt-1 text-sm text-gray-900">
                  {car.contact_name} - {car.contact_phone}
                </dd>
              </div>
              {car.description && (
                <div className="col-span-2">
                  <dt className="text-sm font-medium text-gray-500">Opis</dt>
                  <dd className="mt-1 text-sm text-gray-900 whitespace-pre-wrap">
                    {car.description}
                  </dd>
                </div>
              )}
              <div className="col-span-2">
                <dt className="text-sm font-medium text-gray-500">Javni URL</dt>
                <dd className="mt-1 text-sm text-gray-900 font-mono">
                  /cars/{car.public_slug}
                </dd>
              </div>
            </dl>
            </CardContent>
          </Card>

          {/* Video */}
          <Card>
            <CardHeader>
              <CardTitle>Promotivni video</CardTitle>
            </CardHeader>
            <CardContent>
              {videoPublicUrl ? (
                <div className="space-y-4">
                  {/* Video Player */}
                  <div className="aspect-[9/16] max-w-sm mx-auto bg-black rounded-lg overflow-hidden shadow-lg">
                    <video
                      src={videoPublicUrl}
                      controls
                      className="w-full h-full"
                      preload="metadata"
                    >
                      Vaš preglednik ne podržava video tag.
                    </video>
                  </div>
                  
                  {/* Helper Text */}
                  <Alert variant="info">
                    <p className="text-sm">
                      <strong>Optimizirano za Reels/TikTok (9:16)</strong> - Prilagođeno za vertikalne platforme društvenih mreža
                    </p>
                  </Alert>

                  {/* Action Buttons */}
                  <div className="flex gap-3">
                    <a
                      href={videoPublicUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 px-4 py-2 bg-indigo-600 text-white text-center rounded-lg hover:bg-indigo-700 font-medium transition-colors flex items-center justify-center gap-2"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                      </svg>
                      Otvori video
                    </a>
                    <CopyLinkButton url={videoPublicUrl} />
                  </div>

                  {/* Regenerate Button */}
                  <div className="pt-4 border-t">
                    <RegenerateVideoButton
                      carId={car.id}
                      hasImages={(car.images?.length || 0) > 0}
                    />
                  </div>
                </div>
              ) : (
                <div className="text-center py-12">
                  <div className="text-6xl mb-4">🎬</div>
                  <p className="text-gray-600 mb-2 font-medium">Video još nije generisan</p>
                  <p className="text-sm text-gray-500 mb-6">
                    Dodajte slike i generirajte promotivni video za društvene mreže
                  </p>
                  <GenerateVideoButton
                    carId={car.id}
                    hasImages={(car.images?.length || 0) > 0}
                    currentVideoUrl={car.video_url}
                  />
                </div>
              )}

              {/* Video Generation History */}
              <VideoHistory logs={videoLogs} />
            </CardContent>
          </Card>

          {/* Images */}
          <Card>
            <CardHeader>
              <CardTitle>Slike ({car.images?.length || 0})</CardTitle>
            </CardHeader>
            <CardContent>
            
            {/* Display all uploaded images */}
            {car.images && car.images.length > 0 && (
              <div className="mb-6">
                <h3 className="text-sm font-medium text-gray-700 mb-3">Trenutne slike</h3>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {car.images.map((image, index) => (
                    <div key={image.id} className="relative group">
                      <img
                        src={image.public_url}
                        alt={`${car.make} ${car.model} - Image ${index + 1}`}
                        className="w-full h-32 object-cover rounded border-2 border-gray-200"
                      />
                      {index === 0 && (
                        <span className="absolute top-2 left-2 bg-indigo-600 text-white text-xs px-2 py-1 rounded font-semibold">
                          Naslovna
                        </span>
                      )}
                      <div className="absolute bottom-2 right-2 bg-black bg-opacity-50 text-white text-xs px-2 py-1 rounded">
                        #{index + 1}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            
              {/* Image uploader */}
              <ImageUploader
                carId={car.id}
                existingImages={car.images || []}
              />
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Brze akcije</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <Link
                  href={`/admin/cars/${car.id}/edit`}
                  className="block w-full px-4 py-2 bg-indigo-600 text-white text-center rounded-lg hover:bg-indigo-700 font-medium transition-colors"
                >
                  Uredi detalje
                </Link>
                <Link
                  href={`/cars/${car.public_slug}`}
                  target="_blank"
                  className="block w-full px-4 py-2 bg-gray-200 text-gray-700 text-center rounded-lg hover:bg-gray-300 font-medium transition-colors"
                >
                  Pogledaj javnu stranicu
                </Link>
                <DeleteCarButton carId={car.id} />
              </div>
            </CardContent>
          </Card>

          {/* Instagram publish status */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <svg className="w-4 h-4 text-pink-500" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                </svg>
                Instagram
              </CardTitle>
            </CardHeader>
            <CardContent>
              <InstagramJobCard job={igJob} carId={id} />
            </CardContent>
          </Card>

          {/* Metadata */}
          <Card>
            <CardHeader>
              <CardTitle>Metapodaci</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="space-y-3 text-sm">
                <div>
                  <dt className="text-gray-500 font-medium">Kreirano</dt>
                  <dd className="text-gray-900 mt-1">
                    {new Date(car.created_at).toLocaleDateString('bs-BA', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </dd>
                </div>
                <div>
                  <dt className="text-gray-500 font-medium">Zadnje ažurirano</dt>
                  <dd className="text-gray-900 mt-1">
                    {new Date(car.updated_at).toLocaleDateString('bs-BA', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </dd>
                </div>
                <div>
                  <dt className="text-gray-500 font-medium">Slike</dt>
                  <dd className="text-gray-900 mt-1">
                    <Badge variant="default">{car.images?.length || 0} dodano</Badge>
                  </dd>
                </div>
                <div>
                  <dt className="text-gray-500 font-medium">Video</dt>
                  <dd className="text-gray-900 mt-1">
                    {car.video_url ? (
                      <Badge variant="success">✓ Generisan</Badge>
                    ) : (
                      <Badge variant="default">Nije generisan</Badge>
                    )}
                  </dd>
                </div>
              </dl>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
