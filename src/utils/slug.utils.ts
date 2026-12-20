import crypto from 'node:crypto';

export function slugify(value: string): string {
    const base = value
        .trim()
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]+/gu, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 60);

    return base || `item-${crypto.randomBytes(3).toString('hex')}`;
}

export async function uniqueSlug(value: string, exists: (slug: string) => Promise<boolean>): Promise<string> {
    const base = slugify(value);
    let candidate = base;

    for (let suffix = 2; await exists(candidate); suffix += 1) {
        candidate = `${base}-${suffix}`;
    }

    return candidate;
}