import { Link, usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';
import { NotificationBell } from '@/components/Notifications';
import { Logo, PageTitle } from '@/components/Brand';
import { PwaStatusBars } from '@/components/pwa/PwaStatusBars';
import { Slot } from '@/components/Slot';
import { UserMenu } from '@/components/UserMenu';
import { cn } from '@/lib/utils';
import type { SharedProps } from '@/types';
import { Flash } from './Flash';
import { MobileBottomNav } from './MobileBottomNav';

/** Tata letak untuk operator OPD: navigasi atas yang ringan, fokus pada permohonan. */
export default function PortalLayout({ title, active, children, hero }: { title: string; active?: string; children: ReactNode; hero?: ReactNode }) {
    const { auth, app } = usePage<SharedProps>().props;
    return (
        <>
            <PageTitle title={title} />
            <Flash />
            <div className="min-h-screen">
                <PwaStatusBars authenticated />
                <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/90 backdrop-blur pt-safe">
                    <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:gap-6 sm:px-6">
                        <Link href="/beranda" className="min-w-0 shrink">
                            <Logo />
                        </Link>
                        <nav className="hidden flex-1 items-center gap-1 md:flex">
                            {auth!.nav.map((n) => (
                                <Link
                                    key={n.key}
                                    href={n.href}
                                    className={cn(
                                        'rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                                        active === n.key ? 'bg-brand-50 text-brand-900' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900',
                                    )}
                                >
                                    {n.label}
                                </Link>
                            ))}
                        </nav>
                        <div className="ml-auto flex items-center gap-1">
                            <NotificationBell />
                            <UserMenu />
                        </div>
                    </div>
                    <nav className="flex gap-1 overflow-x-auto px-4 pb-2 md:hidden">
                        {auth!.nav.map((n) => (
                            <Link key={n.key} href={n.href} className={cn('whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium', active === n.key ? 'bg-brand-50 text-brand-900' : 'text-slate-600')}>
                                {n.label}
                            </Link>
                        ))}
                    </nav>
                </header>
                {hero}
                <main className="mx-auto max-w-6xl px-4 py-8 pb-24 sm:px-6 md:pb-10">{children}</main>
                <footer className="mx-auto hidden max-w-6xl px-4 pb-10 text-xs text-slate-400 sm:px-6 md:block">
                    {auth!.user.opd?.name} — {app.name}, {app.institution}
                </footer>
                <MobileBottomNav active={active} />
            </div>
            <Slot name="floating.assistant" />
        </>
    );
}
