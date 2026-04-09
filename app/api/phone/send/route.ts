import { NextRequest, NextResponse } from 'next/server';
import { createHash, randomInt } from 'crypto';
import { createClient, createServiceClient } from '@/lib/supabase/server';

/** E.164: "+" followed by 8–15 digits (total 9–16 chars) */
const E164_REGEX = /^\+\d{8,15}$/;

/** Shape of Twilio's JSON error response body */
interface TwilioErrorBody {
  code?: number;
  message?: string;
  more_info?: string;
  status?: number;
  details?: unknown;
}

/** Mask a phone number for safe logging — e.g. +38761***789 */
function maskPhone(phone: string): string {
  if (phone.length <= 6) return '***';
  return `${phone.slice(0, 6)}***${phone.slice(-3)}`;
}

/** Safely serialize an unknown value without circular-reference issues */
function safeSerialize(value: unknown): unknown {
  try {
    return JSON.parse(JSON.stringify(value));
  } catch {
    return String(value);
  }
}

export async function POST(request: NextRequest) {
  // Feature flag: reject calls when phone verification is disabled
  if (process.env.PHONE_VERIFICATION_ENABLED !== 'true') {
    return NextResponse.json({ error: 'PHONE_VERIFICATION_DISABLED' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const raw: string = body.phone ?? '';

    if (!raw || typeof raw !== 'string') {
      return NextResponse.json({ error: 'Broj telefona je obavezan' }, { status: 400 });
    }

    // Normalize: trim, then strip spaces / hyphens / parentheses (preserves leading "+")
    const normalizedPhone = raw.trim().replace(/[\s\-()]/g, '');

    // Validate E.164 format: must start with "+" followed by 8–15 digits
    if (!E164_REGEX.test(normalizedPhone)) {
      return NextResponse.json(
        {
          ok: false,
          error: 'Phone number must be in E.164 format (e.g. +3876xxxxxxx)',
        },
        { status: 400 }
      );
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

    // Generate 6-digit code (cryptographically random)
    const code = String(randomInt(100000, 999999));

    // SHA256 hash — never store or log plain code
    const codeHash = createHash('sha256').update(code).digest('hex');

    // Expires in 10 minutes
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

    // Use service role client to bypass RLS for DB writes
    const serviceClient = createServiceClient();

    // Delete all previous pending (unverified) verifications for this user
    await serviceClient
      .from('phone_verifications')
      .delete()
      .eq('user_id', user.id)
      .is('verified_at', null);

    // Insert new verification record
    const { error: insertError } = await serviceClient
      .from('phone_verifications')
      .insert({
        user_id: user.id,
        phone: normalizedPhone,
        code_hash: codeHash,
        expires_at: expiresAt,
      });

    if (insertError) {
      console.error('[PhoneVerify/send] DB insert error:', insertError.message);
      return NextResponse.json({ error: 'Greška pri kreiranju verifikacije' }, { status: 500 });
    }

    // --- Send SMS via Twilio REST API (no SDK) ---
    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;
    const fromPhone = process.env.TWILIO_PHONE_NUMBER;

    if (!accountSid || !authToken || !fromPhone) {
      // Twilio not configured — dev mode: return code for testing
      console.warn('[PhoneVerify/send] Twilio not configured. Dev code generated (not logged).');
      if (process.env.NODE_ENV === 'development') {
        return NextResponse.json({ success: true, devCode: code });
      }
      return NextResponse.json(
        { error: 'SMS servis nije konfigurisan. Kontaktirajte podršku.' },
        { status: 500 }
      );
    }

    const twilioUrl = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`;
    const credentials = Buffer.from(`${accountSid}:${authToken}`).toString('base64');

    console.log('[PhoneVerify/send] Sending verification to:', normalizedPhone);

    const smsResponse = await fetch(twilioUrl, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${credentials}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        From: fromPhone,
        To: normalizedPhone,
        Body: `AutoPost: Vaš verifikacijski kod je ${code}. Važi 10 minuta. Ne dijelite ga s nikime.`,
      }),
    });

    if (!smsResponse.ok) {
      // Parse Twilio's JSON error body for structured diagnostics (no credentials logged)
      let twilioError: TwilioErrorBody = {};
      try {
        twilioError = (await smsResponse.json()) as TwilioErrorBody;
      } catch {
        // Response body not JSON-parseable — proceed with empty object
      }

      console.error('[PhoneVerify/send] Twilio HTTP error:', {
        status: smsResponse.status,
        code: twilioError.code ?? null,
        message: twilioError.message ?? null,
        moreInfo: twilioError.more_info ?? null,
        details: twilioError.details ?? null,
      });

      return NextResponse.json(
        {
          ok: false,
          error: twilioError.message ?? 'Greška pri slanju SMS-a',
          code: twilioError.code ?? smsResponse.status,
          details: twilioError.details ?? null,
        },
        { status: 500 }
      );
    }

    console.log('[PhoneVerify/send] SMS sent to:', maskPhone(normalizedPhone));
    return NextResponse.json({ success: true });
  } catch (e: unknown) {
    // Safely extract Twilio-style or generic error fields without logging secrets
    const isObj = e !== null && typeof e === 'object';
    const err = isObj ? (e as Record<string, unknown>) : {};

    console.error('[PhoneVerify/send] Unexpected error:', {
      status: typeof err.status === 'number' ? err.status : null,
      code: err.code ?? null,
      message: e instanceof Error ? e.message : String(e),
      moreInfo: err.moreInfo ?? null,
      details: err.details ?? null,
      raw: safeSerialize(e),
    });

    const code =
      typeof err.code === 'number' || typeof err.code === 'string' ? err.code : null;

    return NextResponse.json(
      {
        ok: false,
        error: e instanceof Error ? e.message : 'Interna greška servera',
        code,
        details: err.details ?? null,
      },
      { status: 500 }
    );
  }
}
