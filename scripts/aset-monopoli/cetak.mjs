/* Mencetak lembar gambar dan sampul Talqeeh Boardgame ke public/assets/monopoli/. Jalankan `node scripts/aset-monopoli/cetak.mjs`, lalu
   buka alamat yang muncul di browser (perlu WebGL) dan tunggu tulisan "Selesai". `?lembar=ikon,kartu` atau
   `?peta=malam` mencetak sebagian saja, `?lihat=malam` hanya melihat. */
import { createServer } from 'vite';
import { writeFileSync } from 'node:fs';
import { LEMBAR } from '../../src/monopoli-lembar.js';
import { PETA } from '../../src/monopoli-peta.js';

const BOLEH = new Set([...Object.keys(LEMBAR), ...Object.keys(PETA).flatMap(p => [`sampul-${p}`, `sampul-${p}-lebar`, `peta-${p}`])]);

const simpan = {
  name: 'simpan-aset', configureServer(s) {
    s.middlewares.use('/__simpan', (q, r) => {
      const nama = new URL(q.url, 'http://x').searchParams.get('n'), b = [];
      if (q.method !== 'POST' || !BOLEH.has(nama)) { r.statusCode = 400; return r.end(); }
      q.on('data', x => b.push(x)); q.on('end', () => { writeFileSync(new URL(`../../public/assets/monopoli/${nama}.webp`, import.meta.url), Buffer.concat(b)); r.end('ok'); });
    });
  },
};
const s = await createServer({ plugins: [simpan], server: { port: 4197, strictPort: true, host: '127.0.0.1' } });
await s.listen();
console.log('Buka http://127.0.0.1:4197/scripts/aset-monopoli/index.html');
