'use client';

import Link from 'next/link';
import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Step1BasicInfo } from '@/components/post/step1-basic-info';
import type { Step1Data } from '@/components/post/step1-basic-info';
import { Step2Description } from '@/components/post/step2-description';
import { Step3Photos } from '@/components/post/step3-photos';
import { Step4Review } from '@/components/post/step4-review';
import { PhoneVerifyModal } from '@/components/post/phone-verify-modal';
import { VinInput } from '@/components/post/vin-input';
import { createUserCar, uploadUserCarImages } from '@/app/actions/user-cars';
import { publishUserCar } from '@/app/actions/publish';
import type { CarFuel, CarTransmission } from '@/types/database';

interface ListingData extends Step1Data {
  description: string;
  images: File[];
  coverImageIndex: number;
}

const DEFAULT_DATA: ListingData = {
  make: '',
  model: '',
  variant: '',
  make_id: '',
  model_id: '',
  variant_id: '',
  year: '',
  price: '',
  city: '',
  mileage: '',
  title: '',
  contact_name: '',
  contact_phone: '',
  fuel: '',
  transmission: '',
  engine_cc: '',
  power_kw: '',
  doors: '',
  drivetrain: '',
  gear_count: '',
  door_count: '',
  ownership: '',
  seat_count: '',
  steering_side: '',
  damage_status: '',
  emission_standard: '',
  climate_type: '',
  exterior_color: '',
  body_type: '',
  equipment: [],
  safety: [],
  description: '',
  images: [],
  coverImageIndex: 0,
};

export default function PostPage() {
  const router = useRouter();
  const [mode, setMode] = useState<'edit' | 'preview'>('edit');
  const [isPublishing, setIsPublishing] = useState(false);
  const [showPhoneModal, setShowPhoneModal] = useState(false);
  const pendingCarIdRef = useRef<string | null>(null);
  const [entryMode, setEntryMode] = useState<'vin' | 'manual' | null>(null);
  const [photosReady, setPhotosReady] = useState(false);
  const [data, setData] = useState<ListingData>(DEFAULT_DATA);

  const handleStep1Change = (patch: Partial<Step1Data>) => {
    setData((prev) => ({ ...prev, ...patch }));
  };

  const handleStep2Change = (step2Data: Partial<ListingData>) => {
    setData((prev) => ({ ...prev, ...step2Data }));
  };

  const handleStep3Change = (step3: { images: File[]; coverImageIndex: number }) => {
    setData((prev) => ({ ...prev, ...step3 }));
    if (step3.images.length > 0) {
      setPhotosReady(true);
    } else {
      setPhotosReady(false);
    }
  };

  const validateBeforePreview = () => {
    const errors: string[] = [];

    if (!data.make_id && !data.make) errors.push('Marka je obavezna.');
    if (!data.model && !data.variant) errors.push('Model je obavezan.');
    if (!data.year) errors.push('Godište je obavezno.');
    if (!data.price && data.price !== 0) errors.push('Cijena je obavezna.');
    if (!data.city) errors.push('Grad je obavezan.');
    if (!data.title || data.title.trim().length < 3) errors.push('Naslov je obavezan.');
    if (!data.contact_name) errors.push('Ime kontakta je obavezno.');

    const phone = data.contact_phone?.trim() ?? '';
    if (phone.length < 5) errors.push('Broj telefona mora imati najmanje 5 znakova.');

    if (!data.description || data.description.trim().length < 30) {
      errors.push('Opis mora imati najmanje 30 karaktera.');
    }

    if (!data.images || data.images.length === 0) {
      errors.push('Potrebna je najmanje jedna fotografija.');
    }

    if (errors.length > 0) {
      alert(errors.join('\n'));
      return false;
    }
    return true;
  };

  const doPublish = async (carId: string) => {
    const publishResult = await publishUserCar(carId);

    if (!publishResult.success) {
      if (publishResult.error === 'PHONE_NOT_VERIFIED') {
        pendingCarIdRef.current = carId;
        setShowPhoneModal(true);
        setIsPublishing(false);
        return;
      }
      alert(publishResult.error || 'Greška pri objavi oglasa');
      setIsPublishing(false);
      return;
    }

    router.push(`/post/success?id=${carId}`);
  };

  const handlePublish = async () => {
    setIsPublishing(true);

    try {
      const trimmedPhone = data.contact_phone.trim();
      if (trimmedPhone.length < 5) {
        alert('Broj telefona mora imati najmanje 5 znakova');
        setIsPublishing(false);
        return;
      }

      const modelText = data.model || data.variant || '';

      const carData = {
        make: data.make,
        model: modelText,
        year: Number(data.year),
        price: Number(data.price),
        city: data.city,
        mileage: data.mileage ? Number(data.mileage) : undefined,
        title: data.title,
        contact_name: data.contact_name,
        contact_phone: trimmedPhone,
        description: data.description || '',
        currency: 'BAM',
        make_id: data.make_id || null,
        model_id: data.model_id || null,
        variant_id: data.variant_id || null,
        fuel: data.fuel || null,
        transmission: data.transmission || null,
        engine_cc: data.engine_cc ? Number(data.engine_cc) : null,
        power_kw: data.power_kw ? Number(data.power_kw) : null,
        doors: data.doors ? Number(data.doors) : null,

        drivetrain: data.drivetrain || null,
        gear_count: data.gear_count || null,
        door_count: data.door_count || null,
        ownership: data.ownership || null,
        seat_count: data.seat_count || null,
        steering_side: data.steering_side || null,
        damage_status: data.damage_status || null,
        emission_standard: data.emission_standard || null,
        climate_type: data.climate_type || null,
        exterior_color: data.exterior_color || null,
        body_type: data.body_type || null,
        equipment: data.equipment ?? [],
        safety: data.safety ?? [],
      };

      const createResult = await createUserCar(carData);

      if (!createResult.success || !createResult.carId) {
        alert(createResult.error || 'Greška pri kreiranju oglasa');
        setIsPublishing(false);
        return;
      }

      const carId = createResult.carId;

      if (data.images.length > 0) {
        const formData = new FormData();
        data.images.forEach((file) => formData.append('files', file));
        const uploadResult = await uploadUserCarImages(carId, formData);
        if (!uploadResult.success) {
          console.warn('[PostPage] Image upload failed:', uploadResult.error);
        }
      }

      await doPublish(carId);
    } catch (error) {
      console.error('[PostPage] Unexpected error during publish:', error);
      alert('Neočekivana greška. Pokušajte ponovo.');
      setIsPublishing(false);
    }
  };

  const handlePhoneVerified = async () => {
    setShowPhoneModal(false);
    const carId = pendingCarIdRef.current;
    if (!carId) {
      console.error('[PostPage] No pending carId after phone verification');
      return;
    }
    setIsPublishing(true);
    await doPublish(carId);
  };

  const handleModalClose = () => {
    setShowPhoneModal(false);
    setIsPublishing(false);
  };

  const isFormValidForPreview = () => {
    if (!data.make_id && !data.make) return false;
    if (!data.model && !data.variant) return false;
    if (!data.year) return false;
    if (data.price === '' || data.price === null || Number(data.price) < 0) return false;
    if (!data.city) return false;
    if (!data.title || data.title.trim().length < 3) return false;
    if (!data.contact_name) return false;
    const phone = data.contact_phone?.trim() ?? '';
    if (phone.length < 5) return false;
    if (!data.description || data.description.trim().length < 30) return false;
    if (!data.images || data.images.length === 0) return false;
    return true;
  };

  const handlePreview = () => {
    if (!validateBeforePreview()) return;
    setMode('preview');
  };

  return (
    <>
      {showPhoneModal && (
        <PhoneVerifyModal
          onVerified={handlePhoneVerified}
          onClose={handleModalClose}
        />
      )}

      {mode === 'edit' && (
        <div className="min-h-screen bg-gray-50">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 md:py-8 md:pb-8 space-y-6">
            {entryMode === null ? (
              <div className="min-h-[calc(100vh-10rem)] flex items-center justify-center">
                <div className="w-full max-w-lg mx-auto space-y-4">
                  <Link
                    href="/"
                    className="inline-flex items-center gap-1.5 text-sm text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                    Nazad na početnu
                  </Link>
                  <section className="w-full">
                    <VinInput
                      variant="hero"
                      onDecoded={(patch) => setData((prev) => ({ ...prev, ...patch }))}
                      onDecodeSuccess={() => setEntryMode('vin')}
                      onManualEntry={() => setEntryMode('manual')}
                    />
                  </section>
                </div>
              </div>
            ) : (
              <>
                <div className="rounded-2xl border border-gray-200 bg-white p-6 md:p-8 shadow-sm">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-teal-50 text-teal-600">
                      <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M3 12l1.5-4.5A2 2 0 016.4 6h11.2a2 2 0 011.9 1.5L21 12m-1 0v5a1 1 0 01-1 1h-1a1 1 0 01-1-1v-1H7v1a1 1 0 01-1 1H5a1 1 0 01-1-1v-5m0 0h17M7 12h.01M17 12h.01" />
                      </svg>
                    </div>
                    <div>
                      <h1 className="text-3xl md:text-4xl font-extrabold text-gray-900">Kreiraj oglas</h1>
                      <p className="text-gray-600 mt-1">
                        Popunite podatke o vašem vozilu
                      </p>
                    </div>
                  </div>
                </div>
                <section className="rounded-2xl border border-gray-200 bg-white p-6 md:p-8 shadow-sm">
                  <h2 className="text-lg md:text-xl font-semibold text-gray-900 mb-3 flex items-center gap-2">
                    <span className="inline-block h-2 w-2 rounded-full bg-teal-500" />
                    Fotografije
                  </h2>
                  <p className="text-sm text-gray-600 mb-4">Dodajte kvalitetne fotografije vozila.</p>
                  <Step3Photos
                    data={{ images: data.images, coverImageIndex: data.coverImageIndex }}
                    onChange={handleStep3Change}
                    hideNavigation
                  />
                  {!photosReady && (
                    <p className="text-center text-sm text-gray-500 mt-2">
                      Dodajte barem jednu fotografiju da nastavite
                    </p>
                  )}
                </section>

                {photosReady && (
                  <>
                    <section className="rounded-2xl border border-gray-200 bg-white p-6 md:p-8 shadow-sm">
                      <h2 className="text-lg md:text-xl font-semibold text-gray-900 mb-4 flex items-center gap-2">
                        <span className="inline-block h-2 w-2 rounded-full bg-teal-500" />
                        Osnovni podaci
                      </h2>
                      <Step1BasicInfo
                        data={data}
                        onChange={handleStep1Change}
                        hideNavigation
                      />
                    </section>

                    <section className="rounded-2xl border border-gray-200 bg-white p-6 md:p-8 shadow-sm">
                      <h2 className="text-lg md:text-xl font-semibold text-gray-900 mb-4 flex items-center gap-2">
                        <span className="inline-block h-2 w-2 rounded-full bg-teal-500" />
                        Opis
                      </h2>
                      <Step2Description
                        data={{ description: data.description }}
                        onChange={handleStep2Change}
                        hideNavigation
                      />
                    </section>
                  </>
                )}
              </>
            )}
          </div>

          {entryMode !== null && photosReady && (
            <div className="sticky bottom-0 z-20 border-t border-gray-200 bg-white/95 backdrop-blur">
              <div
                className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-3 md:py-4 flex items-center justify-between"
                style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 0.75rem)' }}
              >
                <Link
                  href="/"
                  className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                  Nazad
                </Link>

                <button
                  type="button"
                  onClick={handlePreview}
                  disabled={!isFormValidForPreview()}
                  className="inline-flex items-center justify-center px-6 md:px-8 py-3 bg-teal-600 text-white rounded-lg hover:bg-teal-700 disabled:opacity-50 disabled:cursor-not-allowed font-semibold transition-colors"
                >
                  Pregled oglasa
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {mode === 'preview' && (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <Step4Review
            data={{
              make: data.make,
              model: data.variant || data.model,
              year: Number(data.year),
              price: Number(data.price),
              city: data.city,
              mileage: data.mileage ? Number(data.mileage) : undefined,
              title: data.title,
              contact_name: data.contact_name,
              contact_phone: data.contact_phone,
              description: data.description,
              images: data.images,
            }}
            onPublish={handlePublish}
            onBack={() => setMode('edit')}
            isPublishing={isPublishing}
          />
        </div>
      )}
    </>
  );
}
