import { extname } from 'path';

export const toKebabCase = (text: string): string =>
  text
    .replace(/[^a-zA-Z0-9 _-]/g, '')
    .trim()
    .replace(/([a-z])([A-Z])/g, '$1-$2')
    .toLowerCase()
    .replace(/[ _-]+/g, '-')
    .replace(/^-+|-+$/g, '');

/** Setiap segmen path dijadikan kebab-case; segmen kosong dibuang. */
export const sanitizeKebabPath = (pathStr: string): string =>
  pathStr
    .split(/[\\/]/)
    .map((segment) => toKebabCase(segment))
    .filter(Boolean)
    .join('/');

/**
 * Membuat nama file unik: `<nama-kebab>-<timestamp>-<random><ext>`.
 * Nama diambil dari `customName` (tanpa ekstensi) atau nama asli file.
 */
export const buildUniqueFileName = (
  originalName: string,
  customName?: string,
): string => {
  const ext = extname(originalName);
  const sourceName =
    customName?.replace(/\.[^/.]+$/, '') ||
    originalName.slice(0, -ext.length || undefined);
  const baseName = toKebabCase(sourceName) || 'file';
  const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
  return `${baseName}-${uniqueSuffix}${ext}`;
};
