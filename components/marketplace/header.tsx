'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { SearchBar } from './search-bar';
import { AuthButtons } from './auth-buttons';
import { createClient } from '@/lib/supabase/client';
import { useEffect, useRef, useState } from 'react';
import type { AuthChangeEvent, Session } from '@supabase/supabase-js';
import { hasUnreadMessages, touchLastSeen } from '@/app/actions/messages';
import { GlobalMessageToasts } from '@/components/messages/global-message-toasts';
import { Avatar } from '@/components/ui/avatar';

type MarketplaceHeaderProps = {
  initialIsAuthenticated?: boolean;
  initialUserId?: string | null;
  initialAvatarUrl?: string | null;
  initialFullName?: string | null;
};

export function MarketplaceHeader({
  initialIsAuthenticated = false,
  initialUserId = null,
  initialAvatarUrl = null,
  initialFullName = null,
}: MarketplaceHeaderProps) {
  const [isAuthenticated, setIsAuthenticated] = useState(initialIsAuthenticated ?? false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(initialUserId ?? null);
  const [loading, setLoading] = useState(!initialIsAuthenticated && !initialUserId);
  const [hasUnread, setHasUnread] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(initialAvatarUrl);
  const [fullName, setFullName] = useState<string | null>(initialFullName);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const currentUserIdRef = useRef<string | null>(null);
  const mobileMenuRef = useRef<HTMLDivElement | null>(null);
  const mobileMenuButtonRef = useRef<HTMLButtonElement | null>(null);
  const profileChannelRef = useRef<ReturnType<ReturnType<typeof createClient>['channel']> | null>(null);
  const explicitLogoutRef = useRef(false);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const supabase = createClient();
    let isMounted = true;

    const fallbackTimeout = setTimeout(() => {
      if (isMounted) {
        setLoading(false);
      }
    }, 3000);

    const clearAuthState = () => {
      setIsAuthenticated(false);
      setCurrentUserId(null);
      currentUserIdRef.current = null;
      setHasUnread(false);
      setAvatarUrl(initialAvatarUrl);
      setFullName(initialFullName);

      if (profileChannelRef.current) {
        supabase.removeChannel(profileChannelRef.current);
        profileChannelRef.current = null;
      }
    };

    const syncAuthStateByUserId = async (nextUserId: string | null) => {
      if (!isMounted) return;
      setIsAuthenticated(Boolean(nextUserId));
      setCurrentUserId(nextUserId);
      currentUserIdRef.current = nextUserId;

      if (!nextUserId) {
        clearAuthState();
        return;
      }

      if (profileChannelRef.current) {
        supabase.removeChannel(profileChannelRef.current);
        profileChannelRef.current = null;
      }

      profileChannelRef.current = supabase
        .channel('marketplace-header-profile')
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'profiles',
          },
          (payload) => {
            if (!isMounted) return;
            const activeUserId = currentUserIdRef.current;
            if (!activeUserId) return;

            const row = (payload.new ?? payload.old) as { id?: string; full_name?: string | null; avatar_url?: string | null } | null;
            if (!row || row.id !== activeUserId) return;

            setAvatarUrl(row.avatar_url ?? null);
            setFullName(row.full_name ?? null);
          },
        )
        .subscribe();

      const { data: profile } = await supabase
        .from('profiles')
        .select('full_name, avatar_url')
        .eq('id', nextUserId)
        .maybeSingle();

      if (!isMounted) return;

      setAvatarUrl(profile?.avatar_url ?? null);
      setFullName(profile?.full_name ?? null);

      hasUnreadMessages().then((value) => {
        if (isMounted) setHasUnread(value);
      }).catch(() => {});
      touchLastSeen().catch(() => {});
    };

    syncAuthStateByUserId(initialUserId ?? null)
      .catch(() => {})
      .finally(() => {
        clearTimeout(fallbackTimeout);
        if (isMounted) {
          setLoading(false);
        }
      });

    // Listen for auth changes after initial server-provided state
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event: AuthChangeEvent, session) => {
      try {
        if (event === 'SIGNED_OUT') {
          if (explicitLogoutRef.current) {
            clearAuthState();
            explicitLogoutRef.current = false;
            return;
          }

          const { data } = await supabase.auth.getSession();
          if (data.session) {
            await syncAuthStateByUserId(data.session.user.id);
            return;
          }

          clearAuthState();
          return;
        }

        if (session?.user?.id) {
          await syncAuthStateByUserId(session.user.id);
          return;
        }

        // For transient events with null session, do not eagerly clear.
        // Keep current state until explicit logout or confirmed missing session.
      } finally {
        clearTimeout(fallbackTimeout);
        if (isMounted) {
          setLoading(false);
        }
      }
    });

    return () => {
      isMounted = false;
      clearTimeout(fallbackTimeout);
      subscription.unsubscribe();

      if (profileChannelRef.current) {
        supabase.removeChannel(profileChannelRef.current);
        profileChannelRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      if (!isMobileMenuOpen) return;
      const target = event.target as Node;
      const clickedInsideMenu = mobileMenuRef.current?.contains(target);
      const clickedMenuButton = mobileMenuButtonRef.current?.contains(target);

      if (!clickedInsideMenu && !clickedMenuButton) {
        setIsMobileMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
    };
  }, [isMobileMenuOpen]);

  const closeMobileMenu = () => {
    setIsMobileMenuOpen(false);
  };

  const handleLogout = async () => {
    try {
      const supabase = createClient();
      explicitLogoutRef.current = true;
      await supabase.auth.signOut();
    } catch (err) {
      console.warn('SignOut error (expected):', err);
    }

    setIsAuthenticated(false);
    setCurrentUserId(null);
    currentUserIdRef.current = null;
    setHasUnread(false);
    setAvatarUrl(null);
    setFullName(null);
    closeMobileMenu();

    document.cookie.split(';').forEach((c) => {
      const name = c.trim().split('=')[0];
      if (name.startsWith('sb-')) {
        document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 UTC;path=/;`;
      }
    });

    window.location.href = '/';
  };

  const getMobileItemClassName = (href: string) =>
    `flex items-center w-full min-h-[44px] px-4 py-2 text-sm font-medium transition-colors touch-manipulation ${
      pathname === href
        ? 'bg-teal-50 text-teal-700'
        : 'text-gray-700 hover:bg-gray-50 hover:text-gray-900'
    }`;

  const postAdHref = isAuthenticated ? '/post' : '/sign-in?redirect=/post';

  return (
    <header className="bg-white/95 backdrop-blur-md border-b border-gray-200 sticky top-0 z-50 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        <div className="relative z-10 flex items-center justify-between h-16 gap-4">
          {/* Logo */}
          <Link href="/" className="flex items-center flex-shrink-0">
            <div className="text-2xl font-extrabold text-gray-900">AutoKupi</div>
          </Link>

          {/* Search Bar - Desktop */}
          <div className="hidden md:flex flex-1 max-w-3xl">
            <SearchBar />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2 shrink-0">
            {!loading && (
              <>
                {/* Messages link — only for authenticated users */}
                {isAuthenticated && (
                  <Link
                    href="/messages"
                    className="relative hidden sm:flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors touch-manipulation"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                    </svg>
                    Poruke
                    {hasUnread && (
                      <span
                        aria-label="Imate nepročitane poruke"
                        className="absolute top-1.5 right-1 w-2 h-2 bg-red-500 rounded-full"
                      />
                    )}
                  </Link>
                )}

                <Link href={postAdHref} className="hidden sm:block touch-manipulation">
                  <Button variant="primary" size="md" className="font-semibold bg-teal-600 hover:bg-teal-700">
                    <svg className="w-5 h-5 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    Postavi oglas
                  </Button>
                </Link>
              </>
            )}
            {isAuthenticated && currentUserId && (
              <Link href="/my" className="hidden sm:block touch-manipulation">
                <Avatar
                  avatarUrl={avatarUrl}
                  fullName={fullName}
                  userId={currentUserId}
                  size="sm"
                />
              </Link>
            )}
            <div className="relative z-[70] pointer-events-auto">
              <AuthButtons
                isAuthenticated={isAuthenticated}
                loading={loading}
                onLogout={handleLogout}
              />
            </div>

            <button
              ref={mobileMenuButtonRef}
              type="button"
              aria-label={isMobileMenuOpen ? 'Zatvori meni' : 'Otvori meni'}
              aria-expanded={isMobileMenuOpen}
              aria-controls="mobile-marketplace-menu"
              onClick={() => setIsMobileMenuOpen((prev) => !prev)}
              className="md:hidden inline-flex items-center justify-center min-h-[44px] min-w-[44px] px-2 text-gray-700 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors touch-manipulation"
            >
              {isMobileMenuOpen ? (
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 6l12 12M18 6L6 18" />
                </svg>
              ) : (
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              )}
            </button>
          </div>
        </div>

        {/* Global new-message toasts — mounted once for authenticated users */}
        {currentUserId && <GlobalMessageToasts currentUserId={currentUserId} />}

        {/* Mobile Menu */}
        {isMobileMenuOpen && (
          <div
            id="mobile-marketplace-menu"
            ref={mobileMenuRef}
            className="md:hidden absolute left-0 right-0 top-16 z-30 border-t border-gray-200 bg-white shadow-lg"
          >
            <nav className="flex flex-col py-1">
              <Link href={postAdHref} className={getMobileItemClassName('/post')} onClick={closeMobileMenu}>
                Postavi oglas
              </Link>

              {isAuthenticated ? (
                <>
                  <Link href="/messages" className={getMobileItemClassName('/messages')} onClick={closeMobileMenu}>
                    Poruke
                  </Link>
                  <Link href="/my" className={getMobileItemClassName('/my')} onClick={closeMobileMenu}>
                    Moji oglasi
                  </Link>
                  <Link href="/my/favorites" className={getMobileItemClassName('/my/favorites')} onClick={closeMobileMenu}>
                    Sačuvani oglasi
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex items-center w-full min-h-[44px] px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 transition-colors touch-manipulation"
                  >
                    Odjava
                  </button>
                </>
              ) : (
                <>
                  <Link href="/sign-in" className={getMobileItemClassName('/sign-in')} onClick={closeMobileMenu}>
                    Prijava
                  </Link>
                  <Link href="/sign-up" className={getMobileItemClassName('/sign-up')} onClick={closeMobileMenu}>
                    Registracija
                  </Link>
                </>
              )}
            </nav>
          </div>
        )}

        {/* Search Bar - Mobile */}
        <div className="md:hidden relative z-0 pb-3 pt-1">
          <SearchBar />
        </div>
      </div>
    </header>
  );
}
