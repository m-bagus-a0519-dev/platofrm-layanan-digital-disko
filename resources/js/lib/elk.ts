import ELK from 'elkjs/lib/elk.bundled.js';
import type { Edge, Node } from '@xyflow/react';
import type { Layout } from '@/types';
import type { StageNodeData } from './flow';

const elk = new ELK();

/**
 * Tombol "Rapikan": tata ulang posisi tahap di setiap fase dengan ELK (layered, kiri ke kanan).
 * Hanya posisi yang berubah; definisi alur tidak tersentuh.
 */
export async function autoLayout(nodes: Node<StageNodeData>[], edges: Edge[]): Promise<Layout> {
    const out: Record<string, { x: number; y: number }> = {};
    const groups = nodes.filter((n) => n.type === 'phase');
    for (const g of groups) {
        const kids = nodes.filter((n) => n.parentId === g.id);
        const ids = new Set(kids.map((k) => k.id));
        const graph = {
            id: g.id,
            layoutOptions: {
                'elk.algorithm': 'layered', 'elk.direction': 'RIGHT',
                'elk.spacing.nodeNode': '28', 'elk.layered.spacing.nodeNodeBetweenLayers': '46',
                'elk.layered.nodePlacement.strategy': 'BRANDES_KOEPF',
            },
            children: kids.map((k) => ({ id: k.id, width: k.data.kind === 'entry' ? 144 : 192, height: k.data.kind === 'entry' ? 34 : 70 })),
            edges: edges.filter((e) => ids.has(e.source) && ids.has(e.target)).map((e) => ({ id: e.id, sources: [e.source], targets: [e.target] })),
        };
        const res = await elk.layout(graph);
        res.children?.forEach((c) => (out[c.id] = { x: Math.round((c.x ?? 0) + 36), y: Math.round((c.y ?? 0) + 52) }));
    }
    return { nodes: out };
}
