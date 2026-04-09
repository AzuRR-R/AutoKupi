'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import { LivePreviewCard } from './live-preview-card';
import { CatalogMakeModelPicker } from '@/components/catalog/CatalogMakeModelPicker';
import { VinInput } from '@/components/post/vin-input';
import { FUEL_LABELS, TRANSMISSION_LABELS } from '@/types/database';
import type { CarFuel, CarTransmission } from '@/types/database';

// ── Step 1 data shape ─────────────────────────────────────────────────────────

export interface Step1Data {
  make: string;
  model: string;
  variant: string;
  make_id: string;
  model_id: string;
  variant_id: string;
  year: number | '';
  price: number | '';
  city: string;
  mileage: number | '';
  title: string;
  contact_name: string;
  contact_phone: string;
  fuel: CarFuel | '';
  transmission: CarTransmission | '';
  engine_cc: number | '';
  power_kw: number | '';
  doors: number | '';
  drivetrain: string;
  gear_count: string;
  door_count: string;
  ownership: string;
  seat_count: string;
  steering_side: string;
  damage_status: string;
  emission_standard: string;
  climate_type: string;
  exterior_color: string;
  body_type: string;
  equipment: string[];
  safety: string[];
}

interface Step1Props {
  data: Step1Data;
  onChange: (data: Partial<Step1Data>) => void;
  onNext?: () => void;
  onBack?: () => void;
  hideNavigation?: boolean;
}

// ── Constants ─────────────────────────────────────────────────────────────────

const CITIES = [
  'Sarajevo', 'Banja Luka', 'Tuzla', 'Zenica', 'Mostar', 'Bijeljina',
  'Brčko', 'Prijedor', 'Trebinje', 'Cazin', 'Visoko', 'Goražde',
  'Konjic', 'Gračanica', 'Gradiška', 'Bosanska Krupa', 'Zavidovići',
  'Sanski Most', 'Živinice', 'Lukavac', 'Kakanj', 'Modriča', 'Šamac',
  'Derventa', 'Travnik', 'Bugojno', 'Doboj', 'Bihać', 'Velika Kladuša',
  'Čapljina', 'Stolac', 'Foča', 'Zvornik', 'Jajce', 'Prozor', 'Other',
];

const CURRENT_YEAR = new Date().getFullYear();

const DRIVETRAIN_OPTIONS = ['Prednji', 'Zadnji', '4x4'];
const GEAR_COUNT_OPTIONS = ['4', '5', '6', '7', '8', '9', '10'];
const DOOR_COUNT_OPTIONS = ['2/3', '4/5'];
const OWNERSHIP_OPTIONS = ['Prvi vlasnik', 'Drugi vlasnik', 'Treći ili više'];
const SEAT_COUNT_OPTIONS = ['2', '4', '5', '6', '7', '8', '9+'];
const STEERING_SIDE_OPTIONS = ['Lijeva', 'Desna'];
const DAMAGE_STATUS_OPTIONS = ['Nije oštećeno', 'Manje oštećenje', 'Veće oštećenje', 'Havarisano'];
const EMISSION_STANDARD_OPTIONS = ['Euro 1', 'Euro 2', 'Euro 3', 'Euro 4', 'Euro 5', 'Euro 6'];
const CLIMATE_TYPE_OPTIONS = ['Nema', 'Manuelna', 'Automatska', 'Dvozonska', 'Trozonska', 'Četverozonska'];
const EXTERIOR_COLOR_OPTIONS = ['Crna', 'Bijela', 'Siva', 'Srebrna', 'Plava', 'Crvena', 'Zelena', 'Žuta', 'Braon', 'Bež', 'Narandžasta', 'Ljubičasta', 'Zlatna'];
const BODY_TYPE_OPTIONS = ['Limuzina', 'Hatchback', 'Karavan', 'Coupe', 'Cabrio', 'SUV', 'Pickup', 'Monovolumen', 'Van'];
const ENGINE_LITER_OPTIONS = [
  0.6, 0.7, 0.8, 0.9, 1.0, 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 1.9,
  2.0, 2.1, 2.2, 2.3, 2.4, 2.5, 2.7, 3.0, 3.2, 3.5, 4.0, 4.4, 5.0, 6.0,
];

const EQUIPMENT_OPTIONS = [
  'Navigacija', 'Parking senzori', 'Kamera', 'Tempomat', 'Adaptivni tempomat',
  'Grijanje sjedišta', 'Hlađenje sjedišta', 'Električni podizači', 'Električni retrovizori',
  'Senzor za kišu', 'Senzor za svjetla', 'Panoramski krov', 'Šiber', 'Kožna sjedišta',
  'Android Auto', 'Apple CarPlay', 'Bluetooth', 'USB', 'Keyless Go', 'Start/Stop', 'Alu felge',
];

const SAFETY_OPTIONS = [
  'ABS', 'ESP', 'ASR', 'Airbag vozača', 'Airbag suvozača', 'Bočni airbag', 'Curtain airbag',
  'ISOFIX', 'Alarm', 'Centralno zaključavanje', 'Lane assist', 'Blind spot assist',
  'Prepoznavanje znakova', 'Automatsko kočenje', 'Praćenje trake',
];

type SpecField =
  | 'drivetrain'
  | 'gear_count'
  | 'door_count'
  | 'ownership'
  | 'seat_count'
  | 'steering_side'
  | 'damage_status'
  | 'emission_standard'
  | 'climate_type'
  | 'exterior_color'
  | 'body_type';

// ── Component ─────────────────────────────────────────────────────────────────

export function Step1BasicInfo({
  data,
  onChange,
  onNext,
  onBack,
  hideNavigation = false,
}: Step1Props) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isYearDropdownOpen, setIsYearDropdownOpen] = useState(false);
  const yearDropdownRef = useRef<HTMLDivElement | null>(null);
  const yearListRef = useRef<HTMLDivElement | null>(null);
  const yearOptionRefs = useRef<Record<number, HTMLButtonElement | null>>({});

  const yearOptions = useMemo(
    () => Array.from({ length: CURRENT_YEAR - 1950 + 1 }, (_, i) => CURRENT_YEAR - i),
    [],
  );

  // ── Auto-generate title ────────────────────────────────────────────────────
  // Format: "{Make} {Model} {Year}"
  useEffect(() => {
    const displayModel = data.model;
    if (data.make && displayModel && data.year) {
      const autoTitle = `${data.make} ${displayModel} ${data.year}`;
      // Only overwrite if title is empty or still matches the auto-pattern
      const titleIsAuto =
        !data.title ||
        /^[A-Za-zÀ-ž0-9\s\-\.]+\s\d{4}$/.test(data.title.trim());
      if (titleIsAuto) {
        onChange({ title: autoTitle });
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.make, data.model, data.year]);

  // ── Validation ─────────────────────────────────────────────────────────────

  const validate = () => {
    const newErrors: Record<string, string> = {};

    if (!data.make_id && !data.make) newErrors.make = 'Molimo odaberite marku';

    if (!data.year) {
      newErrors.year = 'Godište je obavezno';
    } else if (Number(data.year) < 1950 || Number(data.year) > CURRENT_YEAR + 1) {
      newErrors.year = `Godište mora biti između 1950 i ${CURRENT_YEAR + 1}`;
    }

    if (!data.price) {
      newErrors.price = 'Cijena je obavezna';
    } else if (Number(data.price) < 0) {
      newErrors.price = 'Cijena mora biti pozitivna';
    }

    if (!data.city) newErrors.city = 'Grad je obavezan';

    if (!data.title) {
      newErrors.title = 'Naslov je obavezan';
    } else if (data.title.length < 3) {
      newErrors.title = 'Naslov je prekratak';
    }

    if (!data.contact_name) newErrors.contact_name = 'Ime kontakta je obavezno';

    const phone = data.contact_phone?.trim() ?? '';
    if (phone.length < 5) {
      newErrors.contact_phone = 'Broj telefona mora imati najmanje 5 znakova';
    }

    if (data.engine_cc !== '' && Number(data.engine_cc) <= 0) {
      newErrors.engine_cc = 'Zapremina mora biti veća od 0';
    }
    if (data.power_kw !== '' && Number(data.power_kw) <= 0) {
      newErrors.power_kw = 'Snaga mora biti veća od 0';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (validate()) onNext?.();
  };

  const handleChange = <K extends keyof Step1Data>(field: K, value: Step1Data[K]) => {
    onChange({ [field]: value });
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const toggleMultiValue = (field: 'equipment' | 'safety', value: string) => {
    const current = data[field] || [];
    const next = current.includes(value)
      ? current.filter((v) => v !== value)
      : [...current, value];
    onChange({ [field]: next } as Partial<Step1Data>);
  };

  // ── Input class helpers ────────────────────────────────────────────────────

  const inputClass = (field: string) =>
    `w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
      errors[field] ? 'border-red-500' : 'border-gray-300'
    }`;

  const selectClass = (field: string) =>
    `w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white ${
      errors[field] ? 'border-red-500' : 'border-gray-300'
    }`;

  const closeYearDropdown = () => setIsYearDropdownOpen(false);

  useEffect(() => {
    if (!isYearDropdownOpen) return;

    const targetYear = data.year ? Number(data.year) : 2000;
    const targetEl = yearOptionRefs.current[targetYear];

    if (targetEl) {
      requestAnimationFrame(() => {
        targetEl.scrollIntoView({ block: 'center' });
      });
    } else if (yearListRef.current) {
      yearListRef.current.scrollTop = 0;
    }
  }, [isYearDropdownOpen, data.year]);

  useEffect(() => {
    if (!isYearDropdownOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        yearDropdownRef.current &&
        !yearDropdownRef.current.contains(event.target as Node)
      ) {
        closeYearDropdown();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isYearDropdownOpen]);

  const handleVinDecoded = (patch: Partial<Step1Data>) => {
    onChange(patch);

    const patchKeys = Object.keys(patch);
    if (patchKeys.length === 0) return;

    setErrors((prev) => {
      const next = { ...prev };
      patchKeys.forEach((key) => {
        if (key in next) {
          delete next[key];
        }
      });
      return next;
    });
  };

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* ── Form — 2 columns ─────────────────────────────────────────────── */}
      <div className="lg:col-span-2 space-y-6">
        <VinInput onDecoded={handleVinDecoded} />

        {/* ── Section: Vozilo ──────────────────────────────────────────────── */}
        <div>
          <h2 className="text-xl font-semibold mb-4">Osnovni podaci</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Make + Model + Variant — cascading catalog picker */}
            <div className="md:col-span-2">
              <CatalogMakeModelPicker
                makeValue={data.make}
                modelValue={data.model}
                variantValue={data.variant}
                onMakeChange={(name, _slug, id) => {
                  // Reset model + variant when make changes
                  onChange({
                    make: name,
                    make_id: id,
                    model: '',
                    model_id: '',
                    variant: '',
                    variant_id: '',
                  });
                  if (errors.make) setErrors((p) => ({ ...p, make: '' }));
                }}
                onModelChange={(name, _slug, id) => {
                  // Reset variant when model changes
                  onChange({
                    model: name,
                    model_id: id,
                    variant: '',
                    variant_id: '',
                  });
                  if (errors.model) setErrors((p) => ({ ...p, model: '' }));
                }}
                onVariantChange={(name, _slug, id) => {
                  // Store variant separately — does NOT overwrite model
                  onChange({
                    variant: name,
                    variant_id: id,
                  });
                }}
                showVariants={false}
                makeError={errors.make}
              />
            </div>

            {/* Year */}
            <div ref={yearDropdownRef} className="relative">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Godište <span className="text-red-500">*</span>
              </label>
              <button
                type="button"
                onClick={() => setIsYearDropdownOpen((prev) => !prev)}
                className={`${inputClass('year')} text-left flex items-center justify-between`}
                aria-haspopup="listbox"
                aria-expanded={isYearDropdownOpen}
              >
                <span className={data.year ? 'text-gray-900' : 'text-gray-500'}>
                  {data.year || 'Odaberite godište'}
                </span>
                <span className="text-gray-400">▾</span>
              </button>

              {isYearDropdownOpen && (
                <div
                  ref={yearListRef}
                  role="listbox"
                  className="absolute z-20 mt-1 w-full max-h-60 overflow-y-auto rounded-lg border border-gray-300 bg-white shadow-lg"
                >
                  {yearOptions.map((year) => {
                    const isSelected = data.year === year;
                    return (
                      <button
                        key={year}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        ref={(el) => {
                          yearOptionRefs.current[year] = el;
                        }}
                        onClick={() => {
                          handleChange('year', year);
                          closeYearDropdown();
                        }}
                        className={`w-full px-3 py-2 text-left hover:bg-blue-50 ${
                          isSelected ? 'bg-blue-100 text-blue-700 font-medium' : 'text-gray-900'
                        }`}
                      >
                        {year}
                      </button>
                    );
                  })}
                </div>
              )}

              {errors.year && <p className="text-red-500 text-sm mt-1">{errors.year}</p>}
            </div>

            {/* Price */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Cijena (BAM) <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                value={data.price}
                onChange={(e) =>
                  handleChange('price', e.target.value ? parseInt(e.target.value) : '')
                }
                placeholder="15000"
                min="0"
                className={inputClass('price')}
              />
              {errors.price && <p className="text-red-500 text-sm mt-1">{errors.price}</p>}
            </div>

            {/* City */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Grad <span className="text-red-500">*</span>
              </label>
              <select
                value={data.city}
                onChange={(e) => handleChange('city', e.target.value)}
                className={selectClass('city')}
              >
                <option value="">Odaberite grad</option>
                {CITIES.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
              {errors.city && <p className="text-red-500 text-sm mt-1">{errors.city}</p>}
            </div>

            {/* Mileage */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Kilometraža (km)
              </label>
              <input
                type="number"
                value={data.mileage}
                onChange={(e) =>
                  handleChange('mileage', e.target.value ? parseInt(e.target.value) : '')
                }
                placeholder="100000"
                min="0"
                className={inputClass('mileage')}
              />
            </div>
          </div>
        </div>

        {/* ── Section: Tehničke karakteristike ─────────────────────────────── */}
        <div>
          <h3 className="text-lg font-medium mb-3">Tehničke karakteristike</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

            {/* Fuel */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Gorivo
              </label>
              <select
                value={data.fuel}
                onChange={(e) => handleChange('fuel', e.target.value as CarFuel | '')}
                className={selectClass('fuel')}
              >
                <option value="">Odaberite gorivo</option>
                {(Object.entries(FUEL_LABELS) as [CarFuel, string][]).map(([val, label]) => (
                  <option key={val} value={val}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            {/* Transmission */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Mjenjač
              </label>
              <select
                value={data.transmission}
                onChange={(e) =>
                  handleChange('transmission', e.target.value as CarTransmission | '')
                }
                className={selectClass('transmission')}
              >
                <option value="">Odaberite mjenjač</option>
                {(Object.entries(TRANSMISSION_LABELS) as [CarTransmission, string][]).map(
                  ([val, label]) => (
                    <option key={val} value={val}>
                      {label}
                    </option>
                  ),
                )}
              </select>
            </div>

            {/* Engine CC (stored) / liters (UI) */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Zapremina motora (L)
              </label>
              <select
                value={data.engine_cc !== '' ? (Math.round((Number(data.engine_cc) / 1000) * 10) / 10).toFixed(1) : ''}
                onChange={(e) => {
                  const liters = e.target.value ? parseFloat(e.target.value) : null;
                  handleChange('engine_cc', liters !== null ? Math.round(liters * 1000) : '');
                }}
                className={selectClass('engine_cc')}
              >
                <option value="">Odaberite zapreminu</option>
                {ENGINE_LITER_OPTIONS.map((liters) => (
                  <option key={liters} value={liters.toFixed(1)}>
                    {liters.toFixed(1)} L
                  </option>
                ))}
              </select>
              {errors.engine_cc && (
                <p className="text-red-500 text-sm mt-1">{errors.engine_cc}</p>
              )}
            </div>

            {/* Power KW */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Snaga (kW)
              </label>
              <input
                type="number"
                value={data.power_kw}
                onChange={(e) =>
                  handleChange('power_kw', e.target.value ? parseInt(e.target.value) : '')
                }
                placeholder="110"
                min="1"
                className={inputClass('power_kw')}
              />
              {errors.power_kw && (
                <p className="text-red-500 text-sm mt-1">{errors.power_kw}</p>
              )}
            </div>

            {/* Doors */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Broj vrata
              </label>
              <select
                value={data.doors}
                onChange={(e) =>
                  handleChange('doors', e.target.value ? parseInt(e.target.value) : '')
                }
                className={selectClass('doors')}
              >
                <option value="">Odaberite broj vrata</option>
                <option value="2">2 vrata</option>
                <option value="3">3 vrata</option>
                <option value="4">4 vrata</option>
                <option value="5">5 vrata</option>
              </select>
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-lg font-medium mb-3">Dodatne specifikacije</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { field: 'drivetrain' as SpecField, label: 'Pogon', options: DRIVETRAIN_OPTIONS },
              { field: 'gear_count' as SpecField, label: 'Broj brzina mjenjača', options: GEAR_COUNT_OPTIONS },
              { field: 'door_count' as SpecField, label: 'Broj vrata', options: DOOR_COUNT_OPTIONS },
              { field: 'ownership' as SpecField, label: 'Vlasništvo', options: OWNERSHIP_OPTIONS },
              { field: 'seat_count' as SpecField, label: 'Broj sjedišnih mjesta', options: SEAT_COUNT_OPTIONS },
              { field: 'steering_side' as SpecField, label: 'Strana volana', options: STEERING_SIDE_OPTIONS },
              { field: 'damage_status' as SpecField, label: 'Oštećenje', options: DAMAGE_STATUS_OPTIONS },
              { field: 'emission_standard' as SpecField, label: 'Emisioni standard', options: EMISSION_STANDARD_OPTIONS },
              { field: 'climate_type' as SpecField, label: 'Klima', options: CLIMATE_TYPE_OPTIONS },
              { field: 'exterior_color' as SpecField, label: 'Boja spoljašnjosti', options: EXTERIOR_COLOR_OPTIONS },
              { field: 'body_type' as SpecField, label: 'Karoserija', options: BODY_TYPE_OPTIONS },
            ].map(({ field, label, options }) => (
              <div key={field}>
                <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
                <select
                  value={data[field] as string}
                  onChange={(e) => handleChange(field, e.target.value as Step1Data[typeof field])}
                  className={selectClass(field)}
                >
                  <option value="">Odaberite</option>
                  {options.map((option) => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        </div>

        <div>
          <h3 className="text-lg font-medium mb-3">Oprema</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
            {EQUIPMENT_OPTIONS.map((item) => (
              <label key={item} className="flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={data.equipment.includes(item)}
                  onChange={() => toggleMultiValue('equipment', item)}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                {item}
              </label>
            ))}
          </div>
        </div>

        <div>
          <h3 className="text-lg font-medium mb-3">Sigurnost</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
            {SAFETY_OPTIONS.map((item) => (
              <label key={item} className="flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={data.safety.includes(item)}
                  onChange={() => toggleMultiValue('safety', item)}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                {item}
              </label>
            ))}
          </div>
        </div>

        {/* ── Section: Naslov oglasa ────────────────────────────────────────── */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Naslov oglasa <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={data.title}
            onChange={(e) => handleChange('title', e.target.value)}
            placeholder="npr. BMW 320d 2020"
            maxLength={200}
            className={inputClass('title')}
          />
          {errors.title && <p className="text-red-500 text-sm mt-1">{errors.title}</p>}
          <p className="text-sm text-gray-500 mt-1">
            Auto-generisan iz marke, modela i godišta — možete urediti.
          </p>
        </div>

        {/* ── Section: Kontakt informacije ──────────────────────────────────── */}
        <div>
          <h3 className="text-lg font-medium mb-3">Kontakt informacije</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Vaše ime <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={data.contact_name}
                onChange={(e) => handleChange('contact_name', e.target.value)}
                placeholder="Ime Prezime"
                className={inputClass('contact_name')}
              />
              {errors.contact_name && (
                <p className="text-red-500 text-sm mt-1">{errors.contact_name}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Broj telefona <span className="text-red-500">*</span>
              </label>
              <input
                type="tel"
                value={data.contact_phone}
                onChange={(e) => handleChange('contact_phone', e.target.value)}
                onBlur={(e) => handleChange('contact_phone', e.target.value.trim())}
                placeholder="+387 61 123 456"
                className={inputClass('contact_phone')}
              />
              {errors.contact_phone && (
                <p className="text-red-500 text-sm mt-1">{errors.contact_phone}</p>
              )}
            </div>
          </div>
        </div>

        {!hideNavigation && (
          <div className="flex justify-between pt-4">
            <button
              type="button"
              onClick={onBack}
              disabled={!onBack}
              className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Nazad
            </button>
            <button
              type="button"
              onClick={handleNext}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Dalje: Opis
            </button>
          </div>
        )}
      </div>

      {/* ── Live Preview — 1 column ───────────────────────────────────────── */}
      <div className="lg:col-span-1">
        <div className="sticky top-4">
          <h3 className="text-sm font-medium text-gray-700 mb-3">Pregled</h3>
          <LivePreviewCard
            title={data.title}
            make={data.make}
            model={data.model}
            year={data.year || undefined}
            price={data.price || undefined}
            city={data.city}
            mileage={data.mileage || undefined}
          />
        </div>
      </div>
    </div>
  );
}
