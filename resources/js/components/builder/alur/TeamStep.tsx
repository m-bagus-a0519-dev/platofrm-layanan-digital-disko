import { Checkbox } from '@/components/ui/form';
import type { TeamInfo } from '@/lib/flow';
import { VERIF, type Flow } from './types';

/** Langkah 2: tim yang terlibat. Tim yang sudah punya kotak tidak bisa dilepas sebelum kotaknya dihapus. */
export function TeamStep({ flow, teams, readOnly, onChange }: { flow: Flow; teams: TeamInfo[]; readOnly: boolean; onChange: (codes: string[]) => void }) {
    const chosen = flow.teams ?? [];
    const used = new Set(flow.nodes.map((b) => (b.kind === 'verif' ? VERIF : b.team)));
    const rows = [...teams.map((t) => ({ code: t.code, name: t.full_name, note: t.admins ? `${t.admins} anggota` : 'Belum punya anggota' })),
        { code: VERIF, name: 'Tim Verifikasi', note: 'Hanya bekerja bila kotaknya Anda pasang di alur' }];
    return (
        <fieldset disabled={readOnly} className="grid max-w-3xl gap-3 rounded-2xl bg-white p-5 ring-1 ring-slate-200 sm:grid-cols-2">
            {rows.map((r) => (
                <Checkbox key={r.code} label={r.name} description={used.has(r.code) ? `${r.note} · sudah dipakai di alur` : r.note} checked={chosen.includes(r.code) || used.has(r.code)}
                    onChange={(v) => !used.has(r.code) && onChange(v ? [...chosen, r.code] : chosen.filter((c) => c !== r.code))} />
            ))}
        </fieldset>
    );
}
