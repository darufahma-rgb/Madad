import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { pluginBagian } from './scripts/bagian.mjs';
import { pluginIzinSkrip } from './scripts/izin-skrip.mjs';

// Kode dibagi per halaman: lihat scripts/bagian.mjs dan src/halaman.jsx.
const bagian = pluginBagian();

export default defineConfig({
  plugins: [bagian, react(), pluginIzinSkrip()],
  build: {
    outDir: 'dist',
    // Satu berkas CSS untuk semua halaman, supaya halaman tidak menunggu CSS-nya sendiri.
    cssCodeSplit: false,
    rollupOptions: {
      output: {
        manualChunks: bagian.api.potongan,
        chunkFileNames: bagian.api.namaBerkas,
        // Potongan halaman yang isinya cuma daftar impor jangan digabung ke pintu masuk: semua kelompok jadi ikut terunduh di awal.
        experimentalMinChunkSize: 0,
      },
    },
    chunkSizeWarningLimit: 2000,
  },
  publicDir: 'public',
  // Halaman dimuat lewat alamat 'bagian:…', jadi pustaka yang dipakainya dicari langsung dari semua berkas.
  optimizeDeps: { entries: ['index.html', 'src/**/*.{js,jsx}'] },
  server: {
    port: 5173,
    host: '0.0.0.0',
    allowedHosts: 'all',
    proxy: {
      '/api': { target: 'http://localhost:5000', changeOrigin: true },
    },
  },
});
