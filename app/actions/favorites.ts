'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { getCarBySlug } from '@/lib/db/cars';

export async function toggleFavorite(carId: string): Promise<{ isFavorited: boolean }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error('Unauthorized');
  }

  const { data: existing } = await supabase
    .from('favorites')
    .select('id')
    .eq('user_id', user.id)
    .eq('car_id', carId)
    .maybeSingle();

  if (existing?.id) {
    const { error } = await supabase
      .from('favorites')
      .delete()
      .eq('user_id', user.id)
      .eq('car_id', carId);

    if (error) throw new Error(error.message);

    revalidatePath('/');
    revalidatePath('/my');
    revalidatePath('/my/favorites');
    return { isFavorited: false };
  }

  const { error } = await supabase.from('favorites').insert({
    user_id: user.id,
    car_id: carId,
  });

  if (error) throw new Error(error.message);

  revalidatePath('/');
  revalidatePath('/my');
  revalidatePath('/my/favorites');
  return { isFavorited: true };
}

export async function getFavoriteIds(): Promise<string[]> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return [];

  const { data, error } = await supabase
    .from('favorites')
    .select('car_id')
    .eq('user_id', user.id);

  if (error || !data) return [];
  return data.map((row) => row.car_id);
}

export async function isFavorited(carId: string): Promise<boolean> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return false;

  const { data, error } = await supabase
    .from('favorites')
    .select('id')
    .eq('user_id', user.id)
    .eq('car_id', carId)
    .maybeSingle();

  if (error) return false;
  return Boolean(data?.id);
}

export async function getFavoritedCars() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error('Unauthorized');
  }

  const { data: favorites, error } = await supabase
    .from('favorites')
    .select('car_id, created_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  if (error || !favorites?.length) return [];

  const carIds = favorites.map((f) => f.car_id);
  const { data: cars, error: carsError } = await supabase
    .from('cars')
    .select('*')
    .in('id', carIds)
    .eq('status', 'active');

  if (carsError || !cars) return [];

  const carsById = new Map(cars.map((c) => [c.id, c]));
  const orderedCars = favorites
    .map((f) => carsById.get(f.car_id))
    .filter(Boolean) as Array<Record<string, unknown>>;

  const carsWithImages = await Promise.all(
    orderedCars.map(async (car) => {
      const slug = String(car.public_slug ?? '');
      if (!slug) return car;
      const fullCar = await getCarBySlug(slug);
      return fullCar ?? car;
    })
  );

  return carsWithImages;
}
