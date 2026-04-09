'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';

export type DashboardProfileData = {
  full_name: string;
  phone: string;
  city: string;
  bio: string;
  show_phone_on_listing: boolean;
  allow_direct_contact: boolean;
  email_notifications: boolean;
  phone_verified_at: string | null;
  avatar_url: string | null;
};

type ActionResult =
  | { success: true; data: DashboardProfileData }
  | { success: false; error: string };

function sanitizeText(value: unknown, max = 500): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, max);
}

function normalizePayload(payload: Partial<DashboardProfileData>) {
  return {
    full_name: sanitizeText(payload.full_name, 120),
    phone: sanitizeText(payload.phone, 40),
    city: sanitizeText(payload.city, 80),
    bio: sanitizeText(payload.bio, 600),
    show_phone_on_listing: Boolean(payload.show_phone_on_listing),
    allow_direct_contact: Boolean(payload.allow_direct_contact),
    email_notifications: Boolean(payload.email_notifications),
  };
}

export async function getDashboardProfile(): Promise<ActionResult> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) return { success: false, error: 'Niste prijavljeni.' };

    const { data, error } = await supabase
      .from('profiles')
      .select(
        'full_name, phone, city, bio, show_phone_on_listing, allow_direct_contact, email_notifications, phone_verified_at, avatar_url'
      )
      .eq('id', user.id)
      .maybeSingle();

    if (error) return { success: false, error: 'Greška pri učitavanju profila.' };

    const profile: DashboardProfileData = {
      full_name: data?.full_name ?? '',
      phone: data?.phone ?? '',
      city: data?.city ?? '',
      bio: data?.bio ?? '',
      show_phone_on_listing: data?.show_phone_on_listing ?? true,
      allow_direct_contact: data?.allow_direct_contact ?? true,
      email_notifications: data?.email_notifications ?? true,
      phone_verified_at: data?.phone_verified_at ?? null,
      avatar_url: data?.avatar_url ?? null,
    };

    return { success: true, data: profile };
  } catch {
    return { success: false, error: 'Neočekivana greška pri učitavanju profila.' };
  }
}

export async function saveDashboardProfile(payload: Partial<DashboardProfileData>): Promise<ActionResult> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) return { success: false, error: 'Niste prijavljeni.' };

    const normalized = normalizePayload(payload);

    const { data, error } = await supabase
      .from('profiles')
      .upsert(
        {
          id: user.id,
          ...normalized,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'id' }
      )
      .select(
        'full_name, phone, city, bio, show_phone_on_listing, allow_direct_contact, email_notifications, phone_verified_at, avatar_url'
      )
      .single();

    if (error) return { success: false, error: 'Greška pri spremanju profila.' };

    revalidatePath('/my');

    return {
      success: true,
      data: {
        full_name: data.full_name ?? '',
        phone: data.phone ?? '',
        city: data.city ?? '',
        bio: data.bio ?? '',
        show_phone_on_listing: data.show_phone_on_listing ?? true,
        allow_direct_contact: data.allow_direct_contact ?? true,
        email_notifications: data.email_notifications ?? true,
        phone_verified_at: data.phone_verified_at ?? null,
        avatar_url: data.avatar_url ?? null,
      },
    };
  } catch {
    return { success: false, error: 'Neočekivana greška pri spremanju profila.' };
  }
}
