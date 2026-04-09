import { createClient } from '@/lib/supabase/server';

export type HeaderProfile = {
  initialAvatarUrl: string | null;
  initialFullName: string | null;
};

export async function getHeaderProfile(): Promise<HeaderProfile> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      initialAvatarUrl: null,
      initialFullName: null,
    };
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, avatar_url')
    .eq('id', user.id)
    .maybeSingle();

  return {
    initialAvatarUrl: profile?.avatar_url ?? null,
    initialFullName: profile?.full_name ?? null,
  };
}
