import '../css/app.css';
import { createInertiaApp } from '@inertiajs/react';
import { createRoot } from 'react-dom/client';

createInertiaApp({
    // Nama portal ditambahkan oleh <PageTitle> karena bisa diubah superadmin.
    title: (title) => title,
    resolve: (name) => {
        // Dimuat per halaman supaya penyusun alur (React Flow + ELK) tidak membebani halaman lain.
        const pages = import.meta.glob('./pages/**/*.tsx');
        const page = pages[`./pages/${name}.tsx`];
        if (!page) throw new Error(`Halaman tidak ditemukan: ${name}`);
        return page() as never;
    },
    setup({ el, App, props }) {
        createRoot(el!).render(<App {...props} />);
    },
    progress: { color: '#f5b83d' },
});
