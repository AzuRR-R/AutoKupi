import { FiltersForm } from './filters-form';

export function FiltersSidebar() {
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-5 sticky top-24 max-h-[calc(100vh-140px)] overflow-y-auto shadow-sm">
      <div className="flex items-center gap-2 mb-5 pb-4 border-b border-gray-200">
        <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
        </svg>
        <h3 className="text-lg font-bold text-gray-900">Filteri</h3>
      </div>
      <FiltersForm />
    </div>
  );
}
