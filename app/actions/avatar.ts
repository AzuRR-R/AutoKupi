'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';

const MAX_SIZE_BYTES = 2 * 1024 * 1024;
const ALLOWED_MIME = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

function extensionFromMime(mime: string): string | null {
  switch (mime) {
    case 'image/jpeg':
    case 'image/jpg':
      return 'jpg';
    case 'image/png':
      return 'png';
    case 'image/webp':
      return 'webp';
    default:
      return null;
  }
}

export type UploadAvatarResult =
  | { success: true; avatarUrl: string }
  | { success: false; error: string };

async function ensureAvatarsBucket() {
  const supabase = await createClient();
  const { data: bucket, error: getError } = await supabase.storage.getBucket('avatars');

  if (!getError && bucket) return;

  await supabase.storage.createBucket('avatars', {
    public: true,
    fileSizeLimit: MAX_SIZE_BYTES,
    allowedMimeTypes: Array.from(ALLOWED_MIME),
  });
}

export async function uploadAvatar(formData: FormData): Promise<UploadAvatarResult> {
  try {
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { success: false, error: 'Niste prijavljeni.' };
    }

    const file = formData.get('file');
    if (!(file instanceof File)) {
      return { success: false, error: 'Fajl nije odabran.' };
    }

    if (!ALLOWED_MIME.has(file.type)) {
      return { success: false, error: 'Dozvoljeni formati su: jpg, jpeg, png, webp.' };
    }

    if (file.size > MAX_SIZE_BYTES) {
      return { success: false, error: 'Maksimalna veličina fajla je 2MB.' };
    }

    const extension = extensionFromMime(file.type);
    if (!extension) {
      return { success: false, error: 'Nepodržan format slike.' };
    }

    await ensureAvatarsBucket();

    const path = `${user.id}/avatar.${extension}`;

    const { error: uploadError } = await supabase.storage
      .from('avatars')
      .upload(path, file, {
        upsert: true,
        contentType: file.type,
      });

    if (uploadError) {
      return { success: false, error: 'Greška pri uploadu avatara.' };
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from('avatars').getPublicUrl(path);

    const cacheBustedPublicUrl = `${publicUrl}${publicUrl.includes('?') ? '&' : '?'}v=${Date.now()}`;

    const { error: profileError } = await supabase
      .from('profiles')
      .upsert(
        {
          id: user.id,
          avatar_url: cacheBustedPublicUrl,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'id' },
      );

    if (profileError) {
      return { success: false, error: 'Greška pri spremanju avatar URL-a.' };
    }

    revalidatePath('/');
    revalidatePath('/my');
    revalidatePath('/messages');
    revalidatePath('/messages/[conversationId]');
    revalidatePath('/cars/[slug]');
    revalidatePath(`/u/${user.id}`);
    revalidatePath('/u/[id]');

    return { success: true, avatarUrl: cacheBustedPublicUrl };
  } catch {
    return { success: false, error: 'Neočekivana greška pri uploadu avatara.' };
  }
}
