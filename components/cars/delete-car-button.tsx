'use client';

import { useTransition } from 'react';
import { deleteCarAction } from '@/app/actions/cars';
import { useRouter } from 'next/navigation';

type DeleteCarButtonProps = {
  carId: string;
};

export function DeleteCarButton({ carId }: DeleteCarButtonProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const handleDelete = () => {
    if (!confirm('Da li ste sigurni da želite obrisati ovo vozilo? Ova akcija se ne može poništiti.')) {
      return;
    }

    startTransition(async () => {
      const result = await deleteCarAction(carId);
      if (result.success) {
        router.push('/admin');
      }
    });
  };

  return (
    <button
      type="button"
      onClick={handleDelete}
      disabled={isPending}
      className="block w-full px-4 py-2 bg-red-600 text-white text-center rounded hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
    >
      {isPending ? 'Brisanje...' : 'Obriši vozilo'}
    </button>
  );
}
