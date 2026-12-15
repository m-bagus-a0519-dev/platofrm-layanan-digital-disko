import type { CardComponent } from '@/types';

/** Tipe data editor paket layanan tim (sesuai PackageController::edit). */

export interface FieldDef { key: string; label: string; type: 'text' | 'textarea' | 'select' | 'catalog'; required?: boolean; options?: string[] }
export interface ItemDef { id?: number; name: string; description?: string | null; catalog_source?: string | null; fields: FieldDef[] }
export interface CardDef { id?: number; title: string; description?: string | null; kind: 'request' | 'info'; show_when: string; components: CardComponent[] }
export interface TemplateDef { id: number; name: string; version: number; file: string; url: string; own?: boolean; team?: string | null }

export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 40) || 'isian';

/** Tukar elemen i dengan tetangganya (d = -1 naik, +1 turun). Indeks di luar batas → larik tetap. */
export const move = <T,>(arr: T[], i: number, d: number) => {
    const a = [...arr];
    const j = i + d;
    if (j < 0 || j >= a.length) return a;
    [a[i], a[j]] = [a[j], a[i]];
    return a;
};

/** Ganti elemen ke-i dengan hasil patch. */
export const patchAt = <T,>(arr: T[], i: number, patch: Partial<T>) => arr.map((x, n) => (n === i ? { ...x, ...patch } : x));
