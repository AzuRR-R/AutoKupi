import { NextRequest, NextResponse } from 'next/server';
import { createHash } from 'crypto';
import { createClient, createServiceClient } from '@/lib/supabase/server';

export async function POST(request: NextRequest) {
  // Feature flag: reject calls when phone verification is disabled
  if (process.env.PHONE_VERIFICATION_ENABLED !== 'true') {
    return NextResponse.json({ error: 'PHONE_VERIFICATION_DISABLED' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { phone, code } = body;

    if (!phone || !code) {
      return NextResponse.json({ error: 'Telefon i kod su obavezni' }, { status: 400 });
    }

    const cleanPhone = String(phone).trim();
    const cleanCode = String(code).trim();

    if (cleanCode.length !== 6 || !/^\d{6}$/.test(cleanCode)) {
      return NextResponse.json({ error: 'Kod mora biti 6 cifara' }, { status: 400 });
    }

    // Get authenticated user via session cookie
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Niste prijavljeni' }, { status: 401 });
    }

    // SHA256 hash the provided code — never compare plain text
    const codeHash = createHash('sha256').update(cleanCode).digest('hex');

    // Use service role client to bypass RLS
    const serviceClient = createServiceClient();

    // Find latest pending verification: user + phone + matching hash + not expired + not verified
    const { data: verification, error: fetchError } = await serviceClient
      .from('phone_verifications')
      .select('id, expires_at')
      .eq('user_id', user.id)
      .eq('phone', cleanPhone)
      .eq('code_hash', codeHash)
      .is('verified_at', null)
      .gt('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (fetchError) {
      console.error('[PhoneVerify/verify] DB fetch error:', fetchError.message);
      return NextResponse.json({ error: 'Greška pri provjeri koda' }, { status: 500 });
    }

    if (!verification) {
      return NextResponse.json(
        { error: 'Neispravan ili istekao kod. Zatražite novi.' },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();

    // Mark verification as verified
    const { error: updateVerifError } = await serviceClient
      .from('phone_verifications')
      .update({ verified_at: now })
      .eq('id', verification.id);

    if (updateVerifError) {
      console.error('[PhoneVerify/verify] Update verification error:', updateVerifError.message);
      return NextResponse.json({ error: 'Greška pri potvrdi verifikacije' }, { status: 500 });
    }

    // Upsert profiles: set phone + phone_verified_at
    const { error: profileError } = await serviceClient
      .from('profiles')
      .upsert(
        {
          id: user.id,
          phone: cleanPhone,
          phone_verified_at: now,
          updated_at: now,
        },
        { onConflict: 'id' }
      );

    if (profileError) {
      console.error('[PhoneVerify/verify] Profile upsert error:', profileError.message);
      return NextResponse.json({ error: 'Greška pri ažuriranju profila' }, { status: 500 });
    }

    console.log('[PhoneVerify/verify] Phone verified for user:', user.id);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[PhoneVerify/verify] Unexpected error:', error instanceof Error ? error.message : 'unknown');
    return NextResponse.json({ error: 'Interna greška servera' }, { status: 500 });
  }
}
