import * as D from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** Dialog modal dasar (Radix). Untuk dialog isian pakai FormDialog. */

export function Dialog({ open, onOpenChange, title, description, children, footer, size = 'md' }: {
    open: boolean; onOpenChange: (v: boolean) => void; title: ReactNode; description?: ReactNode; children: ReactNode; footer?: ReactNode; size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
}) {
    return (
        <D.Root open={open} onOpenChange={onOpenChange}>
            <D.Portal>
                <D.Overlay className="fixed inset-0 z-50 bg-brand-950/40 backdrop-blur-[2px] data-[state=open]:animate-in" />
                <D.Content
                    className={cn(
                        'fixed left-1/2 top-1/2 z-50 flex max-h-[90vh] w-[calc(100vw-2rem)] -translate-x-1/2 -translate-y-1/2 flex-col rounded-2xl bg-white shadow-2xl ring-1 ring-slate-200 focus:outline-none',
                        { sm: 'max-w-md', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl', full: 'max-w-[1400px]' }[size],
                    )}
                >
                    <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-4">
                        <div>
                            <D.Title className="text-base font-semibold text-slate-900">{title}</D.Title>
                            {description ? <D.Description className="mt-0.5 text-sm text-slate-500">{description}</D.Description> : <D.Description className="sr-only">{String(title)}</D.Description>}
                        </div>
                        <D.Close className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600" aria-label="Tutup">
                            <X className="size-4" />
                        </D.Close>
                    </div>
                    <div className="overflow-y-auto px-6 py-5 scrollbar-thin">{children}</div>
                    {footer && <div className="flex justify-end gap-2 border-t border-slate-100 bg-slate-50/60 px-6 py-3 rounded-b-2xl">{footer}</div>}
                </D.Content>
            </D.Portal>
        </D.Root>
    );
}
