'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export function ResetPasswordForm() {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [isValidToken, setIsValidToken] = useState(false);
  const router = useRouter();

  useEffect(() => {
    // Check if we have a valid session from the reset link
    const checkSession = async () => {
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();
      setIsValidToken(!!session);
    };
    checkSession();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // Validate passwords match
    if (password !== confirmPassword) {
      setError('Lozinke se ne poklapaju');
      setLoading(false);
      return;
    }

    // Validate password strength
    if (password.length < 8) {
      setError('Lozinka mora imati najmanje 8 karaktera');
      setLoading(false);
      return;
    }

    try {
      const supabase = createClient();
      const { error: updateError } = await supabase.auth.updateUser({
        password: password,
      });

      if (updateError) {
        setError(updateError.message);
        return;
      }

      setSuccess(true);
      
      // Redirect to login after 2 seconds
      setTimeout(() => {
        router.push('/login');
      }, 2000);
    } catch (err) {
      setError('Došlo je do greške. Molimo pokušajte ponovo.');
      console.error('Password reset error:', err);
    } finally {
      setLoading(false);
    }
  };

  if (!isValidToken) {
    return (
      <div className="bg-white shadow-md rounded-lg px-8 pt-6 pb-8 text-center">
        <div className="mb-4 p-4 bg-yellow-50 border border-yellow-200 text-yellow-700 rounded">
          <p className="font-semibold mb-2">Nevažeći ili istekli link</p>
          <p className="text-sm">
            Ovaj link za resetovanje lozinke je nevažeći ili je istekao. Molimo zatražite novi.
          </p>
        </div>
        <Link
          href="/forgot-password"
          className="text-indigo-600 hover:text-indigo-800 text-sm font-medium"
        >
          Zatraži novi link za resetovanje
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-white shadow-md rounded-lg px-8 pt-6 pb-8">
      {success ? (
        <div className="text-center">
          <div className="mb-4 p-4 bg-green-50 border border-green-200 text-green-700 rounded">
            <p className="font-semibold mb-2">Lozinka ažurirana!</p>
            <p className="text-sm">
              Vaša lozinka je uspješno ažurirana. Preusmjeravanje na prijavu...
            </p>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit}>
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded text-sm">
              {error}
            </div>
          )}
          
          <div className="mb-4">
            <label htmlFor="password" className="block text-gray-700 text-sm font-bold mb-2">
              Nova lozinka
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
              className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="••••••••"
              autoComplete="new-password"
            />
            <p className="text-xs text-gray-500 mt-1">Minimalno 8 karaktera</p>
          </div>
          
          <div className="mb-6">
            <label htmlFor="confirmPassword" className="block text-gray-700 text-sm font-bold mb-2">
              Potvrdite novu lozinku
            </label>
            <input
              id="confirmPassword"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              minLength={8}
              className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="••••••••"
              autoComplete="new-password"
            />
          </div>
          
          <div className="flex flex-col gap-4">
            <button
              type="submit"
              disabled={loading}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline disabled:opacity-50 disabled:cursor-not-allowed w-full"
            >
              {loading ? 'Ažuriranje...' : 'Ažuriraj lozinku'}
            </button>
            
            <Link
              href="/login"
              className="text-center text-sm text-gray-600 hover:text-gray-900"
            >
              ← Nazad na prijavu
            </Link>
          </div>
        </form>
      )}
    </div>
  );
}
