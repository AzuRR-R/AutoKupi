'use server';

/**
 * app/actions/catalog.ts
 *
 * Server actions for the car catalog.
 *
 * NOTE: Catalog suggestions are DISABLED (migration 010 locked the catalog).
 * submitCatalogSuggestion is kept as a stub for import compatibility only.
 */

export interface SubmitSuggestionInput {
  make_name: string;
  model_name?: string;
  group_name?: string;
  variant_name?: string;
}

export interface SubmitSuggestionResult {
  ok: boolean;
  error?: string;
}

/**
 * Suggestions are disabled — catalog is locked (read-only).
 * Kept for import compatibility; always returns { ok: false }.
 */
export async function submitCatalogSuggestion(
  _input: SubmitSuggestionInput,
): Promise<SubmitSuggestionResult> {
  return { ok: false, error: 'Suggestions disabled' };
}
