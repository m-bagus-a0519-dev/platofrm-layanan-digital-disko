import { Link, usePage } from '@inertiajs/react';
import { Menu, X } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Icon } from '@/components/icons';
import { NotificationBell } from '@/components/Notifications';
import { Logo, PageTitle } from '@/components/Brand';
import { Tapis } from '@/components/Tapis';
import { UserMenu } from '@/components/UserMenu';
import { cn } from '@/lib/utils';
import type { SharedProps } from '@/types';
import { Flash } from './Flash';

/**
 * Tata letak semua peran internal: sidebar biru tua + konten terang.
 * OPD memakai PortalLayout (navigasi atas) — lihat layouts/PortalLayout.tsx.
 */
export default function AppLayout({ title, active, children, wide }: { title: string; active?: string; children: ReactNode; wide?: boolean }) {
    const { auth } = usePage<SharedProps>().props;
    const [open, setOpen] = useState(false);
    const nav = auth!.nav;
    const groups: { name: string | null; items: typeof nav }[] = [];
    nav.forEach((n) => {
        const g = n.group ?? null;
        const last = groups[groups.length - 1];
        if (last && last.name === g) last.items.push(n);
        else groups.push({ name: g, items: [n] });
    });

    const sidebar = (
        <div className="relative flex h-full flex-col overflow-hidden bg-brand-950 text-brand-100">
            <Tapis className="pointer-events-none absolute inset-x-0 top-0 h-40 text-gold-300" opacity={0.18} />
            <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-transparent to-brand-950" />
            <div className="relative px-5 pb-6 pt-5">
                <Logo light />
            </div>
            <nav className="relative flex-1 space-y-6 overflow-y-auto px-3 scrollbar-thin">
                {groups.map((g, i) => (
                    <div key={i}>
                        {g.name && <p className="mb-1.5 px-3 text-xs font-medium text-brand-300/80">{g.name}</p>}
                        <div className="space-y-0.5">
                            {g.items.map((n) => {
                                const isActive = active === n.key;
                                return (
                                    <Link
                                        key={n.key}
                                        href={n.href}
                                        onClick={() => setOpen(false)}
                                        className={cn(
                                            'group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                                            isActive ? 'bg-white/10 text-white' : 'text-brand-200 hover:bg-white/5 hover:text-white',
                                        )}
                                    >
                                        {isActive && <span className="absolute inset-y-1.5 left-0 w-[3px] rounded-r bg-gold-400" />}
                                        <Icon name={n.icon} className={cn('size-[18px]', isActive ? 'text-gold-300' : 'text-brand-300 group-hover:text-brand-100')} />
                                        {n.label}
                                    </Link>
                                );
                            })}
                        </div>
                    </div>
                ))}
            </nav>
            <div className="relative border-t border-white/10 p-3">
                <UserMenu dark />
            </div>
        </div>
    );

    return (
        <>
            <PageTitle title={title} />
            <Flash />
            <div className="min-h-screen lg:pl-64">
                <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">{sidebar}</aside>
                {open && (
                    <div className="fixed inset-0 z-40 lg:hidden">
                        <div className="absolute inset-0 bg-brand-950/50" onClick={() => setOpen(false)} />
                        <aside className="absolute inset-y-0 left-0 w-72">{sidebar}</aside>
                        <button className="absolute left-72 top-3 ml-2 rounded-lg bg-white p-2" onClick={() => setOpen(false)} aria-label="Tutup menu">
                            <X className="size-5" />
                        </button>
                    </div>
                )}
                <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-slate-200/70 bg-canvas/85 px-4 backdrop-blur sm:px-6 lg:px-8">
                    <button className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden" onClick={() => setOpen(true)} aria-label="Buka menu">
                        <Menu className="size-5" />
                    </button>
                    <div className="min-w-0 flex-1 truncate text-sm text-slate-500">
                        <span className="font-medium text-slate-700">{auth!.user.teams.filter((t) => t.role === 'anggota').map((t) => t.name).join(' · ') || auth!.user.title || auth!.user.role_label}</span>
                    </div>
                    <NotificationBell />
                </header>
                <main className={cn('mx-auto px-4 py-6 sm:px-6 lg:px-8 lg:py-8', wide ? 'max-w-[1600px]' : 'max-w-7xl')}>{children}</main>
            </div>
        </>
    );
}
