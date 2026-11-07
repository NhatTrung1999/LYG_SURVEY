import type { CSSProperties } from 'react';
import { apiUrl } from '@/services/api';

/**
 * Survey.backgroundImageUrl holds one of:
 *   - `preset:<key>`                     a built-in background below
 *   - `/public/backgrounds/<uuid>.<ext>` an uploaded image (served by the API)
 *   - null                               no background
 * The backend only accepts these two shapes (never arbitrary URLs).
 */
export const BACKGROUND_PRESETS: { key: string; css: string }[] = [
  { key: 'ocean', css: 'linear-gradient(135deg, #e0f2fe 0%, #93c5fd 100%)' },
  { key: 'sunrise', css: 'linear-gradient(135deg, #fef3c7 0%, #fdba74 100%)' },
  { key: 'mint', css: 'linear-gradient(135deg, #dcfce7 0%, #5eead4 100%)' },
  { key: 'blossom', css: 'linear-gradient(135deg, #fce7f3 0%, #f9a8d4 100%)' },
  { key: 'lavender', css: 'linear-gradient(135deg, #ede9fe 0%, #a5b4fc 100%)' },
  { key: 'forest', css: 'linear-gradient(135deg, #065f46 0%, #134e4a 100%)' },
  { key: 'night', css: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)' },
  { key: 'stone', css: 'linear-gradient(135deg, #e7e5e4 0%, #a8a29e 100%)' },
];

export const MAX_BACKGROUND_BYTES = 5 * 1024 * 1024;
export const BACKGROUND_ACCEPT = 'image/jpeg,image/png,image/webp,image/gif';

export const presetValue = (key: string) => `preset:${key}`;

/** CSS for a stored background value, or undefined for none / unknown. */
export function backgroundStyle(value: string | null | undefined): CSSProperties | undefined {
  if (!value) return undefined;
  if (value.startsWith('preset:')) {
    const preset = BACKGROUND_PRESETS.find((p) => `preset:${p.key}` === value);
    return preset ? { backgroundImage: preset.css } : undefined;
  }
  if (value.startsWith('/public/backgrounds/')) {
    return {
      backgroundImage: `url(${JSON.stringify(apiUrl(value))})`,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
    };
  }
  return undefined;
}
