'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Eye, Edit, Trash2, Video } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { deleteUserCarAction } from '@/app/actions/user-cars';
import { useRouter } from 'next/navigation';
import type { CarWithImages } from '@/types/car';

interface MyListingsTableProps {
  cars: CarWithImages[];
}

function formatCreatedAt(createdAt: string) {
  const date = new Date(createdAt);
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${day}.${month}.${year}`;
}

export function MyListingsTable({ cars }: MyListingsTableProps) {
  const router = useRouter();
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleDelete = async (carId: string, title: string) => {
    if (!confirm(`Da li ste sigurni da želite obrisati "${title}"? Ova akcija se ne može poništiti.`)) {
      return;
    }

    setDeletingId(carId);
    const result = await deleteUserCarAction(carId);
    
    if (result.success) {
      router.refresh();
    } else {
      alert(result.error || 'Greška pri brisanju oglasa');
      setDeletingId(null);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'published':
      case 'ready':
        return <Badge className="bg-green-600">Objavljeno</Badge>;
      case 'draft':
        return <Badge className="bg-gray-600">Skica</Badge>;
      case 'publishing':
        return <Badge className="bg-blue-600">Objavljujem...</Badge>;
      case 'failed':
        return <Badge className="bg-red-600">Neuspješno</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-sm overflow-hidden">
      {/* Desktop Table */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Vozilo
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Cijena
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Video
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Datum
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Akcije
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {cars.map((car) => (
              <tr key={car.id} className="hover:bg-gray-50">
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    {car.cover_image_url ? (
                      <img
                        src={car.cover_image_url}
                        alt={car.title}
                        className="w-16 h-16 object-cover rounded"
                      />
                    ) : (
                      <div className="w-16 h-16 bg-gray-200 rounded flex items-center justify-center">
                        <span className="text-gray-400 text-xs">Bez slike</span>
                      </div>
                    )}
                    <div>
                      <p className="font-medium text-gray-900">{car.title}</p>
                      <p className="text-sm text-gray-500">
                        {car.make} {car.model} • {car.year}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className="font-semibold text-gray-900">
                    {car.price.toLocaleString()} {car.currency}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  {getStatusBadge(car.status)}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  {car.video_url ? (
                    <Badge className="bg-blue-600">
                      <Video className="w-3 h-3 mr-1" />
                      Da
                    </Badge>
                  ) : (
                    <span className="text-gray-400 text-sm">Bez videa</span>
                  )}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {formatCreatedAt(car.created_at)}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                  <div className="flex items-center justify-end gap-2">
                    <Link
                      href={`/cars/${car.public_slug}`}
                      className="text-blue-600 hover:text-blue-900"
                      title="Pogledaj"
                    >
                      <Eye className="w-4 h-4" />
                    </Link>
                    <Link
                      href={`/my/${car.id}/edit`}
                      className="text-gray-600 hover:text-gray-900"
                      title="Uredi"
                    >
                      <Edit className="w-4 h-4" />
                    </Link>
                    <button
                      onClick={() => handleDelete(car.id, car.title)}
                      disabled={deletingId === car.id}
                      className="text-red-600 hover:text-red-900 disabled:opacity-50"
                      title="Obriši"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Cards */}
      <div className="md:hidden divide-y divide-gray-200">
        {cars.map((car) => (
          <div key={car.id} className="p-4">
            <div className="flex gap-3 mb-3">
              {car.cover_image_url ? (
                <img
                  src={car.cover_image_url}
                  alt={car.title}
                  className="w-20 h-20 object-cover rounded"
                />
              ) : (
                <div className="w-20 h-20 bg-gray-200 rounded flex items-center justify-center">
                  <span className="text-gray-400 text-xs">Bez slike</span>
                </div>
              )}
              <div className="flex-1">
                <h3 className="font-medium text-gray-900 mb-1">{car.title}</h3>
                <p className="text-sm text-gray-500 mb-2">
                  {car.make} {car.model} • {car.year}
                </p>
                <p className="font-semibold text-blue-600">
                  {car.price.toLocaleString()} {car.currency}
                </p>
              </div>
            </div>
            
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                {getStatusBadge(car.status)}
                {car.video_url && (
                  <Badge className="bg-blue-600">
                    <Video className="w-3 h-3 mr-1" />
                    Video
                  </Badge>
                )}
              </div>
              <span className="text-xs text-gray-500">
                {formatCreatedAt(car.created_at)}
              </span>
            </div>

            <div className="flex gap-2">
              <Link
                href={`/cars/${car.public_slug}`}
                className="flex-1 px-3 py-2 border border-gray-300 rounded text-sm text-center hover:bg-gray-50"
              >
                Pogledaj
              </Link>
              <Link
                href={`/my/${car.id}/edit`}
                className="flex-1 px-3 py-2 border border-gray-300 rounded text-sm text-center hover:bg-gray-50"
              >
                Uredi
              </Link>
              <button
                onClick={() => handleDelete(car.id, car.title)}
                disabled={deletingId === car.id}
                className="px-3 py-2 border border-red-300 text-red-600 rounded text-sm hover:bg-red-50 disabled:opacity-50"
              >
                Obriši
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
