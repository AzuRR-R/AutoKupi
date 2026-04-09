'use client';

import { useEffect, useMemo, useState } from 'react';

type AvatarSize = 'sm' | 'md' | 'lg';

interface AvatarProps {
  avatarUrl?: string | null;
  fullName?: string | null;
  userId?: string | null;
  size?: AvatarSize;
  className?: string;
}

const SIZE_CLASSES: Record<AvatarSize, string> = {
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-20 h-20 text-2xl',
};

const COLOR_CLASSES = [
  'bg-slate-200 text-slate-700',
  'bg-zinc-200 text-zinc-700',
  'bg-stone-200 text-stone-700',
  'bg-blue-200 text-blue-700',
  'bg-indigo-200 text-indigo-700',
  'bg-teal-200 text-teal-700',
  'bg-emerald-200 text-emerald-700',
  'bg-violet-200 text-violet-700',
];

function getInitials(fullName?: string | null): string {
  const name = fullName?.trim() || '';
  if (!name) return 'U';

  const parts = name.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';

  return parts
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join('');
}

function getColorClass(seed?: string | null): string {
  const value = seed?.trim() || 'user';
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash << 5) - hash + value.charCodeAt(i);
    hash |= 0;
  }
  const index = Math.abs(hash) % COLOR_CLASSES.length;
  return COLOR_CLASSES[index];
}

function joinClassNames(...classes: Array<string | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

function getSafeAvatarUrl(raw?: string | null): string | null {
  const value = raw?.trim();
  if (!value) return null;

  try {
    const url = new URL(value);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function Avatar({
  avatarUrl,
  fullName,
  userId,
  size = 'md',
  className,
}: AvatarProps) {
  const sizeClass = SIZE_CLASSES[size];
  const safeAvatarUrl = useMemo(() => getSafeAvatarUrl(avatarUrl), [avatarUrl]);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [safeAvatarUrl]);

  if (safeAvatarUrl && !imgFailed) {
    return (
      <img
        src={safeAvatarUrl}
        alt={fullName?.trim() || 'Avatar'}
        className={joinClassNames(
          'rounded-full object-cover border border-gray-200 shrink-0',
          sizeClass,
          className,
        )}
        onError={() => setImgFailed(true)}
      />
    );
  }

  return (
    <div
      className={joinClassNames(
        'rounded-full flex items-center justify-center font-semibold shrink-0',
        sizeClass,
        getColorClass(userId),
        className,
      )}
      aria-label={fullName?.trim() || 'User avatar'}
      title={fullName?.trim() || 'User'}
    >
      {getInitials(fullName)}
    </div>
  );
}
