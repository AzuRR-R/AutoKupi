'use client';

import { useState } from 'react';

interface PhoneVerifyModalProps {
  onVerified: () => void;
  onClose: () => void;
}

type Step = 'phone' | 'code';

export function PhoneVerifyModal({ onVerified, onClose }: PhoneVerifyModalProps) {
  const [step, setStep] = useState<Step>('phone');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [devCode, setDevCode] = useState<string | null>(null);

  const handleSendCode = async () => {
    const trimmedPhone = phone.trim();
    if (!trimmedPhone) {
      setError('Unesite broj telefona');
      return;
    }

    setLoading(true);
    setError(null);
    setDevCode(null);

    try {
      const res = await fetch('/api/phone/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: trimmedPhone }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Greška pri slanju koda');
        return;
      }

      // Dev mode: show code in UI
      if (data.devCode) {
        setDevCode(data.devCode);
      }

      setStep('code');
    } catch {
      setError('Greška pri slanju koda. Provjerite internet vezu.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyCode = async () => {
    const trimmedCode = code.trim();
    if (!trimmedCode || trimmedCode.length !== 6) {
      setError('Unesite 6-cifreni kod');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/phone/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: phone.trim(), code: trimmedCode }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Neispravan kod');
        return;
      }

      // Verified — trigger callback (will retry publish)
      onVerified();
    } catch {
      setError('Greška pri verifikaciji. Pokušajte ponovo.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    setCode('');
    setError(null);
    await handleSendCode();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
        {/* Header */}
        <div className="flex items-start justify-between p-6 border-b border-gray-100">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Verifikacija telefona</h2>
            <p className="text-sm text-gray-500 mt-1">
              Potrebna za objavu oglasa
            </p>
          </div>
          <button
            onClick={onClose}
            disabled={loading}
            className="text-gray-400 hover:text-gray-600 transition-colors disabled:opacity-50 ml-4 mt-0.5"
            aria-label="Zatvori"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Step indicator */}
        <div className="flex items-center gap-3 px-6 pt-5">
          {/* Step 1 */}
          <div className={`flex items-center justify-center w-7 h-7 rounded-full text-xs font-bold flex-shrink-0 transition-colors ${
            step === 'phone'
              ? 'bg-blue-600 text-white'
              : 'bg-green-500 text-white'
          }`}>
            {step === 'phone' ? '1' : (
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
              </svg>
            )}
          </div>
          <span className={`text-xs font-medium ${step === 'phone' ? 'text-blue-600' : 'text-green-600'}`}>
            Broj telefona
          </span>

          {/* Connector */}
          <div className="flex-1 h-px bg-gray-200 relative">
            <div className={`absolute inset-y-0 left-0 bg-blue-600 transition-all duration-300 ${step === 'code' ? 'w-full' : 'w-0'}`} />
          </div>

          {/* Step 2 */}
          <div className={`flex items-center justify-center w-7 h-7 rounded-full text-xs font-bold flex-shrink-0 transition-colors ${
            step === 'code' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-500'
          }`}>
            2
          </div>
          <span className={`text-xs font-medium ${step === 'code' ? 'text-blue-600' : 'text-gray-400'}`}>
            Unos koda
          </span>
        </div>

        {/* Body */}
        <div className="p-6">
          {/* Error */}
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm">
              {error}
            </div>
          )}

          {/* Dev mode code hint */}
          {devCode && (
            <div className="mb-4 p-3 bg-amber-50 border border-amber-200 text-amber-800 rounded-xl text-sm">
              <span className="font-semibold">DEV MODE — Kod:</span>{' '}
              <span className="font-mono font-bold tracking-widest">{devCode}</span>
            </div>
          )}

          {step === 'phone' ? (
            /* ── Step 1: Phone input ── */
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Broj telefona
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && !loading && handleSendCode()}
                  placeholder="+387 61 123 456"
                  autoFocus
                  disabled={loading}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm disabled:opacity-50 disabled:bg-gray-50"
                />
                <p className="text-xs text-gray-500 mt-2">
                  Poslat ćemo vam SMS sa 6-cifrenim kodom. Važi 10 minuta.
                </p>
              </div>

              <button
                onClick={handleSendCode}
                disabled={loading || !phone.trim()}
                className="w-full py-3 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm"
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Slanje...
                  </span>
                ) : (
                  'Pošalji kod'
                )}
              </button>
            </div>
          ) : (
            /* ── Step 2: Code input ── */
            <div className="space-y-4">
              <div>
                <p className="text-sm text-gray-600 mb-4">
                  Kod je poslan na{' '}
                  <span className="font-semibold text-gray-900">{phone}</span>
                </p>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  6-cifreni kod
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  onKeyDown={(e) => e.key === 'Enter' && !loading && code.length === 6 && handleVerifyCode()}
                  placeholder="123456"
                  maxLength={6}
                  autoFocus
                  disabled={loading}
                  className="w-full px-4 py-4 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-center text-3xl tracking-[0.5em] font-mono disabled:opacity-50 disabled:bg-gray-50"
                />
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setStep('phone');
                    setCode('');
                    setError(null);
                    setDevCode(null);
                  }}
                  disabled={loading}
                  className="flex-1 py-3 border border-gray-300 text-gray-700 rounded-xl font-medium hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm"
                >
                  Nazad
                </button>
                <button
                  onClick={handleVerifyCode}
                  disabled={loading || code.length !== 6}
                  className="flex-1 py-3 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm"
                >
                  {loading ? (
                    <span className="flex items-center justify-center gap-2">
                      <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      Provjera...
                    </span>
                  ) : (
                    'Verifikuj'
                  )}
                </button>
              </div>

              <button
                onClick={handleResendCode}
                disabled={loading}
                className="w-full text-sm text-blue-600 hover:text-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors py-1"
              >
                Pošalji kod ponovo
              </button>
            </div>
          )}
        </div>

        {/* Footer note */}
        <div className="px-6 pb-5">
          <p className="text-xs text-gray-400 text-center">
            Verifikacija je jednokratna. Nakon potvrde, možete objavljivati oglase bez ponovne provjere.
          </p>
        </div>
      </div>
    </div>
  );
}
