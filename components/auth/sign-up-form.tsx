'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

interface SignUpFormProps {
  redirect: string;
}

export function SignUpForm({ redirect }: SignUpFormProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // Validation
    if (password !== confirmPassword) {
      setError('Lozinke se ne poklapaju.');
      setLoading(false);
      return;
    }

    if (password.length < 8) {
      setError('Lozinka mora imati najmanje 8 karaktera.');
      setLoading(false);
      return;
    }

    try {
      const supabase = createClient();
      const { error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/sign-in`,
        },
      });

      if (signUpError) {
        console.log('SignUp error:', signUpError.message, signUpError.status);
        const msg = signUpError.message.toLowerCase();
        if (
          msg.includes('already registered') ||
          msg.includes('already exists') ||
          msg.includes('user already') ||
          msg.includes('email address is already') ||
          signUpError.status === 422 ||
          signUpError.status === 400
        ) {
          setError('Ovaj email je već registrovan. Pokušajte se prijaviti.');
        } else {
          setError(signUpError.message || 'Greška pri registraciji.');
        }
        return;
      }

      setSuccess(true);
      // Auto redirect after 2 seconds
      setTimeout(() => {
        router.push(redirect);
      }, 2000);
    } catch (err) {
      setError('Došlo je do greške. Molimo pokušajte ponovo.');
      console.error('Sign up error:', err);
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="bg-green-50 border border-green-200 rounded-xl p-6 text-center">
        <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          Uspješna registracija!
        </h3>
        <p className="text-gray-600 text-sm">
          Preusmjeravanje na stranicu za prijavu...
        </p>
      </div>
    );
  }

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
          minLength={8}
          className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent text-gray-900"
          placeholder="Najmanje 8 karaktera"
          autoComplete="new-password"
        />
        <p className="text-xs text-gray-500 mt-1">Minimalno 8 karaktera</p>
      </div>

      <div>
        <label htmlFor="confirmPassword" className="block text-sm font-semibold text-gray-900 mb-2">
          Potvrdite lozinku
        </label>
        <input
          id="confirmPassword"
          type="password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          required
          minLength={8}
          className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent text-gray-900"
          placeholder="Ponovite lozinku"
          autoComplete="new-password"
        />
      </div>
      
      <button
        type="submit"
        disabled={loading}
        className="w-full py-3.5 bg-teal-600 hover:bg-teal-700 text-white font-semibold rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
      >
        {loading ? 'Registracija u toku...' : 'Registruj se'}
      </button>

      <div className="text-center text-sm text-gray-600">
        Već imate račun?{' '}
        <Link
          href="/sign-in"
          className="text-teal-600 hover:text-teal-700 font-semibold"
        >
          Prijavite se
        </Link>
      </div>
    </form>
  );
}
