import i18n from 'i18next';
import { LANGUAGES } from '@/i18n';

/** " (Clone)", " (Nhân bản)", ... in every app language. */
function copySuffixes(): string[] {
  return LANGUAGES.map(({ code }) => i18n.getResource(code, 'translation', 'common.copySuffix')).filter(
    (s): s is string => typeof s === 'string' && s.length > 0,
  );
}

/** The title without any copy suffixes, e.g. "Form (Clone) (Clone)" -> "Form". */
export function baseTitle(title: string): string {
  const suffixes = copySuffixes();
  let out = title.trim();
  for (let changed = true; changed; ) {
    changed = false;
    for (const s of suffixes) {
      const tail = ` (${s})`;
      if (out.endsWith(tail) && out.length > tail.length) {
        out = out.slice(0, -tail.length).trimEnd();
        changed = true;
      }
    }
  }
  return out;
}

/** Title for a copy: exactly one suffix, never "(Clone) (Clone)". */
export function copyTitle(title: string, suffix: string): string {
  return `${baseTitle(title)} (${suffix})`;
}
