import { randomBytes } from 'crypto';

export function slugify(text: string): string {
  const slug = text
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '');

  return slug || randomBytes(4).toString('hex');
}

export function uniqueSlug(text: string): string {
  const base = slugify(text).slice(0, 140).replace(/-+$/, '');

  return `${base}-${randomBytes(3).toString('hex')}`;
}
