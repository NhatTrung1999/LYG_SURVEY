import { apiUrl } from '@/services/api';
import type { FieldProps } from '@/types/survey';

/**
 * `image` / `video` fields keep their uploaded file in props.src as
 * `/public/media/<uuid>.<ext>` (served by the API). Must match the backend
 * limits in survey-files.service.ts.
 */
export type MediaKind = 'image' | 'video';

export const MEDIA_ACCEPT: Record<MediaKind, string> = {
  image: 'image/jpeg,image/png,image/webp,image/gif',
  video: 'video/mp4,video/webm,video/quicktime',
};

export const MAX_MEDIA_BYTES: Record<MediaKind, number> = {
  image: 10 * 1024 * 1024,
  video: 50 * 1024 * 1024,
};

/** Browser URL of the field's uploaded file, or null when there is none. */
export function mediaSrc(props: FieldProps | undefined): string | null {
  const src = props?.src;
  return typeof src === 'string' && src.startsWith('/public/media/') ? apiUrl(src) : null;
}
