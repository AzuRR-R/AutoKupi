'use client';

import { useState, useTransition } from 'react';
import { saveDashboardProfile, type DashboardProfileData } from '@/app/actions/profile';

type Props = {
  initialData: DashboardProfileData;
};

export function MyProfileSettingsForm({ initialData }: Props) {
  const [form, setForm] = useState<DashboardProfileData>(initialData);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  const onChange = <K extends keyof DashboardProfileData>(key: K, value: DashboardProfileData[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const onSave = () => {
    setMessage(null);
    startTransition(async () => {
      const res = await saveDashboardProfile(form);
      if (!res.success) {
        setMessage({ type: 'error', text: res.error });
        return;
      }
      setForm(res.data);
      setMessage({ type: 'success', text: 'Profil i postavke su sačuvani.' });
    });
  };

  return (
    <div className="space-y-4">
      <section id="profil" className="rounded-xl border border-gray-200 bg-white p-5 md:p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Profil</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <label className="block">
            <span className="text-xs text-gray-500">Puno ime</span>
            <input
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              value={form.full_name}
              onChange={(e) => onChange('full_name', e.target.value)}
            />
          </label>
          <label className="block">
            <span className="text-xs text-gray-500">Telefon</span>
            <input
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              value={form.phone}
              onChange={(e) => onChange('phone', e.target.value)}
            />
          </label>
          <label className="block">
            <span className="text-xs text-gray-500">Grad</span>
            <input
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              value={form.city}
              onChange={(e) => onChange('city', e.target.value)}
            />
          </label>
        </div>
        <label className="block mt-3">
          <span className="text-xs text-gray-500">Bio</span>
          <textarea
            className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm min-h-24"
            value={form.bio}
            onChange={(e) => onChange('bio', e.target.value)}
          />
        </label>
      </section>

      <section id="sigurnost" className="rounded-xl border border-gray-200 bg-white p-5 md:p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Kontakt i sigurnost</h2>
        <div className="space-y-2">
          <label className="flex items-center justify-between rounded-lg border border-gray-200 p-3">
            <span className="text-sm text-gray-800">Prikaži telefon na oglasu</span>
            <input
              type="checkbox"
              checked={form.show_phone_on_listing}
              onChange={(e) => onChange('show_phone_on_listing', e.target.checked)}
            />
          </label>
          <label className="flex items-center justify-between rounded-lg border border-gray-200 p-3">
            <span className="text-sm text-gray-800">Dozvoli direktan kontakt / poruke</span>
            <input
              type="checkbox"
              checked={form.allow_direct_contact}
              onChange={(e) => onChange('allow_direct_contact', e.target.checked)}
            />
          </label>
          <div className="rounded-lg border border-gray-200 p-3 text-sm text-gray-700">
            Verifikacija telefona: {form.phone_verified_at ? 'Verificiran' : 'Nije verificiran'} (read-only)
          </div>
        </div>
      </section>

      <section id="postavke" className="rounded-xl border border-gray-200 bg-white p-5 md:p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Postavke</h2>
        <label className="flex items-center justify-between rounded-lg border border-gray-200 p-3">
          <span className="text-sm text-gray-800">Email notifikacije</span>
          <input
            type="checkbox"
            checked={form.email_notifications}
            onChange={(e) => onChange('email_notifications', e.target.checked)}
          />
        </label>
      </section>

      {message && (
        <div className={`rounded-lg p-3 text-sm ${message.type === 'success' ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
          {message.text}
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={onSave}
          disabled={isPending}
          className="px-5 py-2.5 bg-teal-600 text-white rounded-lg hover:bg-teal-700 disabled:opacity-60"
        >
          {isPending ? 'Spremanje...' : 'Sačuvaj promjene'}
        </button>
      </div>
    </div>
  );
}
