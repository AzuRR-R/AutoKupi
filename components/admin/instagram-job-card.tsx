'use client';

import { useState, useTransition } from 'react';
import { retryInstagramJobAction } from '@/app/admin/integrations/instagram/actions';
import { Badge } from '@/components/ui/badge';
import type { InstagramPublishJob } from '@/types/database';

type Props = {
  job: InstagramPublishJob | null;
  carId: string;
};

const statusLabel: Record<string, string> = {
  queued: 'U redu',
  processing: 'Objavljujem...',
  published: 'Objavljeno',
  failed: 'Greška',
};

const statusVariant: Record<string, 'default' | 'info' | 'success' | 'danger'> = {
  queued: 'info',
  processing: 'info',
  published: 'success',
  failed: 'danger',
};

export function InstagramJobCard({ job, carId }: Props) {
  const [isPending, startTransition] = useTransition();
  const [localError, setLocalError] = useState<string | null>(null);
  const [retried, setRetried] = useState(false);

  const handleRetry = () => {
    setLocalError(null);
    startTransition(async () => {
      const result = await retryInstagramJobAction(carId);
      if (!result.success) {
        setLocalError(result.error ?? 'Greška pri ponovnom pokretanju');
      } else {
        setRetried(true);
      }
    });
  };

  if (!job) {
    return (
      <div className="text-sm text-gray-500 italic">
        Oglas još nije u redu za Instagram objavu.
      </div>
    );
  }

  const variant = statusVariant[job.status] ?? 'default';
  const label = statusLabel[job.status] ?? job.status;

  return (
    <div className="space-y-3">
      {/* Status row */}
      <div className="flex items-center gap-3">
        <Badge variant={variant}>{label}</Badge>
        {job.attempt_count > 0 && (
          <span className="text-xs text-gray-500">
            Pokušaj {job.attempt_count}/3
          </span>
        )}
      </div>

      {/* Published: show permalink */}
      {job.status === 'published' && job.ig_permalink && (
        <a
          href={job.ig_permalink}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-sm text-indigo-600 hover:text-indigo-800 font-medium"
        >
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
          </svg>
          Otvori Instagram objavu
        </a>
      )}

      {/* Published: show media ID if no permalink */}
      {job.status === 'published' && !job.ig_permalink && job.ig_media_id && (
        <p className="text-xs text-gray-500 font-mono">
          Media ID: {job.ig_media_id}
        </p>
      )}

      {/* Failed: show error + retry */}
      {job.status === 'failed' && (
        <div className="space-y-2">
          {job.last_error && (
            <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded px-3 py-2 font-mono break-all">
              {job.last_error}
            </p>
          )}
          {localError && (
            <p className="text-xs text-red-600">{localError}</p>
          )}
          {job.attempt_count >= 3 ? (
            <p className="text-xs text-gray-500 font-medium">
              ⚠️ Dostignut maksimalan broj pokušaja (3/3). Nije moguće ponovo pokrenuti.
            </p>
          ) : retried ? (
            <p className="text-xs text-green-600 font-medium">
              ✓ Posao je vraćen u red. Čeka sljedeći cron.
            </p>
          ) : (
            <button
              onClick={handleRetry}
              disabled={isPending}
              className="px-3 py-1.5 text-sm bg-indigo-600 text-white rounded hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isPending ? 'Pokretam...' : '🔄 Pokušaj ponovo'}
            </button>
          )}
        </div>
      )}

      {/* Queued: info */}
      {(job.status === 'queued' || job.status === 'processing') && (
        <p className="text-xs text-gray-500">
          Čeka sljedeće pokretanje cron workera.
        </p>
      )}

      <p className="text-xs text-gray-400">
        Kreirano: {new Date(job.created_at).toLocaleDateString('bs-BA', {
          day: 'numeric', month: 'short', year: 'numeric',
          hour: '2-digit', minute: '2-digit',
        })}
      </p>
    </div>
  );
}
