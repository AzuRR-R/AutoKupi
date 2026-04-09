'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';

interface VideoLog {
  id: string;
  created_at: string;
  ok: boolean;
  message: string;
}

interface VideoHistoryProps {
  logs: VideoLog[];
}

export function VideoHistory({ logs }: VideoHistoryProps) {
  const [showAll, setShowAll] = useState(false);
  
  if (logs.length === 0) {
    return null;
  }

  const displayLogs = showAll ? logs : logs.slice(0, 3);
  const hasMore = logs.length > 3;

  return (
    <div className="mt-6">
      <h3 className="text-sm font-medium text-gray-700 mb-3">Historija generisanja</h3>
      <div className="space-y-3">
        {displayLogs.map((log, index) => (
          <div
            key={log.id}
            className="flex items-start gap-3 text-sm"
          >
            {/* Timeline dot */}
            <div className="flex flex-col items-center">
              <div className={`w-2 h-2 rounded-full mt-1.5 ${
                log.ok ? 'bg-green-500' : 'bg-red-500'
              }`} />
              {index < displayLogs.length - 1 && (
                <div className="w-0.5 h-full bg-gray-200 mt-1" />
              )}
            </div>
            
            {/* Content */}
            <div className="flex-1 pb-4">
              <div className="flex items-start justify-between gap-2">
                <span className={`font-medium ${
                  log.ok ? 'text-green-700' : 'text-red-700'
                }`}>
                  {log.ok ? '✓' : '✗'} {log.message}
                </span>
                <span className="text-xs text-gray-500 whitespace-nowrap">
                  {new Date(log.created_at).toLocaleString('bs-BA', {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
      
      {hasMore && !showAll && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setShowAll(true)}
          className="mt-2 w-full"
        >
          Prikaži još {logs.length - 3}
        </Button>
      )}
      
      {showAll && hasMore && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setShowAll(false)}
          className="mt-2 w-full"
        >
          Prikaži manje
        </Button>
      )}
    </div>
  );
}
