'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

interface SignInFormProps {
  redirectTo?: string;
}

export function SignInForm({ redirectTo = '/' }: SignInFormProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const safeRedirect =
      redirectTo && redirectTo.startsWith('/') && !redirectTo.startsWith('//')
        ? redirectTo
        : '/';

    const fallbackTimeout = setTimeout(() => {
      setLoading(false);
      setError('Prijava traje predugo. Molimo pokušajte ponovo.');
    }, 10000);

    try {
      const supabase = createClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (signInError) {
        if (signInError.message.includes('Invalid login credentials')) {
          setError('Neispravna email adresa ili lozinka.');
        } else if (signInError.message.includes('Email not confirmed')) {
          setError('Molimo potvrdite vašu email adresu prije prijave.');
        } else {
          setError(signInError.message);
        }
        return;
      }

      clearTimeout(fallbackTimeout);
      setLoading(false);
      router.push(safeRedirect);
      router.refresh();
    } catch (err) {
      setError('Došlo je do greške. Molimo pokušajte ponovo.');
      console.error('Login error:', err);
    } finally {
      clearTimeout(fallbackTimeout);
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm">
          {error}
        </div>
      )}
      
      <div>
        <label htmlFor="email" className="block text-sm font-semibold text-gray-900 mb-2">
          Email adresa
        </label>
        <input
          id="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent text-gray-900"
          placeholder="vas@email.com"
          autoComplete="email"
        />
      </div>
      
      <div>
        <label htmlFor="password" className="block text-sm font-semibold text-gray-900 mb-2">
          Lozinka
        </label>
        <input
          id="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent text-gray-900"
          placeholder="••••••••"
          autoComplete="current-password"
        />
      </div>

      <div className="text-right">
        <Link
          href="/forgot-password"
          className="text-sm text-teal-600 hover:text-teal-700 font-medium"
        >
          Zaboravili ste lozinku?
        </Link>
      </div>
      
      <button
        type="submit"
        disabled={loading}
        className="w-full py-3.5 bg-teal-600 hover:bg-teal-700 text-white font-semibold rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
      >
        {loading ? 'Prijava u toku...' : 'Prijavi se'}
      </button>

      <div className="text-center text-sm text-gray-600">
        Nemate račun?{' '}
        <Link
          href="/sign-up"
          className="text-teal-600 hover:text-teal-700 font-semibold"
        >
          Registrujte se
        </Link>
      </div>
    </form>
  );
}
