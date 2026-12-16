import { Background, Controls, MarkerType, ReactFlow, ReactFlowProvider, useNodesState, useReactFlow, type Edge, type Node } from '@xyflow/react';
import { Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState, type DragEvent } from 'react';
import { Button } from '@/components/ui/button';
import type { TeamInfo } from '@/lib/flow';
import { BoxNode, type BoxData } from './BoxNode';
import { boxTitle, patchBox, removeBox, type Analysis, type Flow, type FlowIssue } from './types';

/** Kanvas alur: geser kotak, tarik garis dari titik kanan ke titik kiri, klik garis lalu Hapus. */

const nodeTypes = { box: BoxNode };
export const DRAG_TYPE = 'application/x-kotak-alur';

interface Props {
    flow: Flow; analysis: Analysis; issues: FlowIssue[]; teams: TeamInfo[]; readOnly: boolean; selected: string | null;
    onChange: (f: Flow) => void; onSelect: (id: string | null) => void; onDropBox: (what: string, x: number, y: number) => void;
}

function Canvas({ flow, analysis, issues, teams, readOnly, selected, onChange, onSelect, onDropBox }: Props) {
    const { screenToFlowPosition } = useReactFlow();
    const [line, setLine] = useState<string | null>(null);
    const [nodes, setNodes, onNodesChange] = useNodesState<Node<BoxData>>([]);

    const wanted = useMemo<Node<BoxData>[]>(() => flow.nodes.map((b) => {
        const team = teams.find((t) => t.code === b.team);
        const pkg = team?.packages.find((p) => p.code === b.package);
        const role = analysis.roles[b.id];
        const work = b.kind === 'team' || b.kind === 'verif';
        const sub = b.kind === 'team' ? (pkg?.name ?? 'Pilih tugas') : b.kind === 'verif' ? (role === 'check' ? 'Periksa berkas' : role === 'result' ? 'Susun hasil akhir' : 'Sambungkan dulu')
            : b.kind === 'end' ? 'Hasil akhir' : `${b.form?.components.length ?? 0} isian`;
        return {
            id: b.id, type: 'box', position: { x: b.x, y: b.y }, selected: selected === b.id, deletable: false,
            data: {
                kind: b.kind, label: b.kind === 'team' ? (b.name || team?.name || 'Tim') : boxTitle(b), sub, color: team?.color,
                broken: (b.kind !== 'start' && b.kind !== 'end' && !flow.edges.some((e) => e.to === b.id)) || (work && issues.some((i) => i.node === b.id && i.level !== 'warning')),
                marker: analysis.unasked[b.id]?.length,
                onRemove: readOnly || b.kind === 'start' || b.kind === 'end' ? undefined : () => { onChange(removeBox(flow, b.id)); onSelect(null); },
            },
        };
    }), [flow, analysis, issues, teams, readOnly, selected, onChange, onSelect]);
    // Ukuran terukur kotak dipertahankan agar React Flow tidak menggambar ulang dari nol.
    useEffect(() => { setNodes((old) => wanted.map((n) => ({ ...old.find((o) => o.id === n.id), ...n }))); }, [wanted, setNodes]);

    const edges = useMemo<Edge[]>(() => {
        const drawn: Edge[] = flow.edges.map((e) => ({
            id: `${e.from}>${e.to}`, source: e.from, target: e.to, markerEnd: { type: MarkerType.ArrowClosed },
            style: line === `${e.from}>${e.to}` ? { stroke: '#e11d48', strokeWidth: 3 } : { strokeWidth: 2 }, interactionWidth: 20,
        }));
        // Satu-satunya garis otomatis: ujung alur terakhir ke "OPD menerima hasil".
        const last = analysis.segments[analysis.segments.length - 1];
        const end = flow.nodes.find((b) => b.kind === 'end');
        const auto = !last || !end || last.close !== end.id ? [] : flow.nodes
            .filter((b) => (b.kind === 'team' || b.kind === 'verif') && flow.edges.some((e) => e.to === b.id) && !flow.edges.some((e) => e.from === b.id))
            .map((b) => ({ id: `auto>${b.id}`, source: b.id, target: end.id, selectable: false, style: { strokeDasharray: '5 4' } }));
        return [...drawn, ...auto];
    }, [flow, analysis, line]);

    const drop = (e: DragEvent) => {
        const what = e.dataTransfer.getData(DRAG_TYPE);
        if (!what || readOnly) return;
        e.preventDefault();
        const p = screenToFlowPosition({ x: e.clientX, y: e.clientY });
        onDropBox(what, Math.round(p.x - 96), Math.round(p.y - 28));
    };
    const removeLine = () => { onChange({ ...flow, edges: flow.edges.filter((e) => `${e.from}>${e.to}` !== line) }); setLine(null); };

    return (
        <div className="relative h-[560px] overflow-hidden rounded-2xl bg-slate-50 ring-1 ring-slate-200" onDrop={drop} onDragOver={(e) => e.preventDefault()}>
            <ReactFlow nodes={nodes} edges={edges} nodeTypes={nodeTypes} onNodesChange={onNodesChange} fitView fitViewOptions={{ maxZoom: 1, padding: 0.2 }}
                nodesDraggable={!readOnly} nodesConnectable={!readOnly} deleteKeyCode={null}
                onNodeClick={(_, n) => { setLine(null); onSelect(n.id); }}
                onNodeDragStop={(_, n) => onChange(patchBox(flow, n.id, { x: Math.round(n.position.x), y: Math.round(n.position.y) }))}
                onEdgeClick={(_, e) => !readOnly && !e.id.startsWith('auto>') && setLine(e.id)}
                onPaneClick={() => setLine(null)}
                onConnect={(c) => {
                    if (c.source === c.target || flow.edges.some((e) => e.from === c.source && e.to === c.target)) return;
                    onChange({ ...flow, edges: [...flow.edges, { from: c.source, to: c.target }] });
                }}>
                <Background />
                <Controls showInteractive={false} />
            </ReactFlow>
            {line && flow.edges.some((e) => `${e.from}>${e.to}` === line) && (
                <Button variant="secondary" size="sm" className="absolute top-3 right-3 text-rose-700" onClick={removeLine}><Trash2 /> Hapus garis</Button>
            )}
        </div>
    );
}

export function FlowCanvas(props: Props) {
    return <ReactFlowProvider><Canvas {...props} /></ReactFlowProvider>;
}
