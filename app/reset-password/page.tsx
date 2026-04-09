import { ResetPasswordForm } from '@/components/auth/reset-password-form';

export default function ResetPasswordPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full px-6">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Postavi novu lozinku</h1>
          <p className="text-gray-600 mt-2">
            Unesite novu lozinku ispod
          </p>
        </div>
        <ResetPasswordForm />
      </div>
    </div>
  );
}
