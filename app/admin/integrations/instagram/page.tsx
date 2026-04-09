import 'server-only';
import Link from 'next/link';
import { getInstagramIntegration } from '@/lib/social/instagram';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert } from '@/components/ui/alert';

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

type Props = {
  searchParams: SearchParams;
};

export default async function InstagramIntegrationPage({ searchParams }: Props) {
  const params = await searchParams;
  const connected = params.connected === '1';
  const errorCode = typeof params.error === 'string' ? params.error : null;

  const integration = await getInstagramIntegration();
  const isConnected = !!integration;

  const errorMessages: Record<string, string> = {
    access_denied: 'Pristup odbijen. Pokušajte ponovo i odobrite tražene dozvole.',
    missing_params: 'Nedostaju parametri u OAuth odgovoru.',
    csrf_mismatch: 'Sigurnosna provjera nije uspjela. Pokušajte ponovo.',
    config_missing: 'META_APP_ID, META_APP_SECRET ili META_REDIRECT_URI nisu konfigurisani.',
    token_exchange_failed: 'Razmjena tokena nije uspjela. Provjerite META_APP_SECRET.',
    long_token_failed: 'Kreiranje dugoročnog tokena nije uspjelo.',
    pages_fetch_failed: 'Nije moguće dohvatiti Facebook stranice.',
    no_ig_account: 'Nijedna Facebook stranica nema povezan Instagram Business nalog.',
    db_error: 'Greška pri čuvanju integracije u bazu.',
    unexpected: 'Neočekivana greška. Pogledajte server logove.',
  };

  const tokenExpiresAt = integration?.token_expires_at
    ? new Date(integration.token_expires_at).toLocaleDateString('bs-BA', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : null;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Instagram integracija</h1>
        <p className="text-gray-500 mt-1 text-sm">
          Povežite centralni Instagram Business nalog za automatsku objavu oglasa.
        </p>
      </div>

      {/* Success toast */}
      {connected && (
        <Alert variant="success">
          <p className="font-medium">✅ Instagram nalog uspješno povezan!</p>
          <p className="text-sm mt-1">
            Novi oglasi će biti automatski objavljeni na Instagramu kada cron pokrene worker.
          </p>
        </Alert>
      )}

      {/* Error toast */}
      {errorCode && (
        <Alert variant="danger">
          <p className="font-medium">❌ Greška pri povezivanju</p>
          <p className="text-sm mt-1">
            {errorMessages[errorCode] ?? `Nepoznata greška: ${errorCode}`}
          </p>
        </Alert>
      )}

      {/* Connection status card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-3">
            <span>Status veze</span>
            {isConnected ? (
              <Badge variant="success">Povezano</Badge>
            ) : (
              <Badge variant="default">Nije povezano</Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isConnected ? (
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="text-gray-500 font-medium">Instagram User ID</dt>
                <dd className="text-gray-900 font-mono mt-1">{integration.ig_user_id}</dd>
              </div>
              <div>
                <dt className="text-gray-500 font-medium">Facebook Page ID</dt>
                <dd className="text-gray-900 font-mono mt-1">{integration.page_id}</dd>
              </div>
              <div>
                <dt className="text-gray-500 font-medium">Token ističe</dt>
                <dd className="text-gray-900 mt-1">
                  {tokenExpiresAt ?? (
                    <span className="text-gray-400 italic">Nepoznato</span>
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-gray-500 font-medium">Zadnje ažurirano</dt>
                <dd className="text-gray-900 mt-1">
                  {new Date(integration.updated_at).toLocaleDateString('bs-BA', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </dd>
              </div>
            </dl>
          ) : (
            <p className="text-gray-500 text-sm">
              Instagram nalog još nije povezan. Kliknite dugme ispod da pokrenete OAuth tok.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Connect / Reconnect button */}
      <Card>
        <CardHeader>
          <CardTitle>{isConnected ? 'Ponovo poveži' : 'Poveži Instagram'}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-gray-600">
            {isConnected
              ? 'Možete ponovo pokrenuti OAuth tok da osvježite token ili promijenite nalog.'
              : 'Pokrenite Meta OAuth tok da povežete Instagram Business nalog.'}
          </p>

          <Alert variant="info">
            <p className="text-sm font-medium mb-1">Potrebne dozvole:</p>
            <ul className="text-sm list-disc list-inside space-y-0.5 text-gray-700">
              <li>pages_show_list</li>
              <li>pages_read_engagement</li>
              <li>instagram_basic</li>
              <li>instagram_content_publish</li>
            </ul>
          </Alert>

          <Link
            href="/api/meta/instagram/connect"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-purple-600 to-pink-500 text-white font-medium rounded-lg hover:from-purple-700 hover:to-pink-600 transition-all"
          >
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
            </svg>
            {isConnected ? 'Ponovo poveži Instagram' : 'Poveži Instagram'}
          </Link>
        </CardContent>
      </Card>

      {/* Setup instructions */}
      <Card>
        <CardHeader>
          <CardTitle>Upute za postavljanje</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-gray-600 space-y-3">
          <ol className="list-decimal list-inside space-y-2">
            <li>
              Kreirajte Meta Developer App na{' '}
              <a
                href="https://developers.facebook.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-indigo-600 hover:underline"
              >
                developers.facebook.com
              </a>
            </li>
            <li>
              Dodajte <strong>Instagram Graph API</strong> i <strong>Facebook Login</strong> proizvode
            </li>
            <li>
              Postavite Valid OAuth Redirect URI na:{' '}
              <code className="bg-gray-100 px-1.5 py-0.5 rounded text-xs font-mono">
                {process.env.META_REDIRECT_URI ?? 'META_REDIRECT_URI nije postavljen'}
              </code>
            </li>
            <li>
              Dodajte env varijable u <code className="bg-gray-100 px-1 rounded text-xs">.env.local</code>:{' '}
              <code className="bg-gray-100 px-1.5 py-0.5 rounded text-xs font-mono">
                META_APP_ID, META_APP_SECRET, META_REDIRECT_URI
              </code>
            </li>
            <li>Kliknite &quot;Poveži Instagram&quot; i odobrite tražene dozvole</li>
          </ol>
        </CardContent>
      </Card>
    </div>
  );
}
