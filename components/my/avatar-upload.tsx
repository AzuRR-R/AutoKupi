'use client';

import { useRef, useState, useTransition } from 'react';
import { uploadAvatar } from '@/app/actions/avatar';
import { Avatar } from '@/components/ui/avatar';

type Props = {
  userId: string;
  fullName?: string | null;
  initialAvatarUrl?: string | null;
};

export function AvatarUpload({ userId, fullName, initialAvatarUrl }: Props) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(initialAvatarUrl ?? null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  const onPick = () => {
    fileInputRef.current?.click();
  };

  const onFileChange: React.ChangeEventHandler<HTMLInputElement> = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const fd = new FormData();
    fd.append('file', file);

    setMessage(null);

    startTransition(async () => {
      const result = await uploadAvatar(fd);
      if (!result.success) {
        setMessage({ type: 'error', text: result.error });
        return;
      }

      setAvatarUrl(result.avatarUrl);
      setMessage({ type: 'success', text: 'Avatar uspješno ažuriran.' });
    });

    e.currentTarget.value = '';
  };

  return (
    <div className="flex flex-col items-center sm:items-start gap-3">
      <div className="relative">
        <button
          type="button"
          onClick={onPick}
          disabled={isPending}
          className="relative rounded-full focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
          aria-label="Promijeni avatar"
        >
          <Avatar
            avatarUrl={avatarUrl}
            fullName={fullName}
            userId={userId}
            size="lg"
            className={isPending ? 'opacity-70' : ''}
          />
          <span className="absolute bottom-0 right-0 inline-flex items-center justify-center w-7 h-7 rounded-full bg-indigo-600 text-white border-2 border-white shadow">
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" d="M12 5v14m7-7H5" />
            </svg>
          </span>
        </button>
        {isPending && (
          <div className="absolute inset-0 rounded-full bg-white/60 flex items-center justify-center text-xs font-medium text-gray-700">
            Upload...
          </div>
        )}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={onFileChange}
      />

      <p className="text-xs text-gray-500">
        Klikni na avatar za upload (JPG, PNG, WEBP, max 2MB)
      </p>

      {message && (
        <p className={`text-sm ${message.type === 'success' ? 'text-green-700' : 'text-red-600'}`}>
          {message.text}
        </p>
      )}
    </div>
  );
}
