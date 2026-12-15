import { usePage } from '@inertiajs/react';
import { useEffect } from 'react';
import { toast, Toaster } from 'sonner';
import type { SharedProps } from '@/types';

/** Menampilkan pesan flash dari server sebagai toast. */
export function Flash() {
    const { flash, errors } = usePage<SharedProps>().props;
    useEffect(() => {
        if (flash?.success) toast.success(flash.success);
        if (flash?.error) toast.error(flash.error);
    }, [flash?.success, flash?.error]);
    useEffect(() => {
        const first = Object.values(errors ?? {})[0];
        if (first) toast.error(first);
    }, [errors]);
    return <Toaster position="top-right" richColors closeButton toastOptions={{ className: 'font-sans' }} />;
}
