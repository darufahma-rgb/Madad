/* Mencetak gambar Talqeeh Boardgame ke public/assets/monopoli/. Bangunan, benda, dan duktur digambar dari kode di gambar/ dan
   src/monopoli-gambar/. Enam karakter bertingkat memakai gambar jadi: karakter/ berisi bidak beningnya, dan
   public/assets/monopoli/karakter/ gambar kartunya (biasa, menang, sedih) yang tidak dicetak dari sini. Jalankan `node scripts/aset-monopoli/cetak.mjs` (perlu Python dengan Pillow dan numpy), lalu buka di browser:
   1. lembar.html  karakter, bangunan, kartu. Tunggu "Selesai", lalu naikkan VERSI di src/monopoli-lembar.js.
   2. index.html   sampul dan gambar tiap map (perlu WebGL). `?peta=malam` satu map saja, `?lihat=malam` hanya melihat.
   coba.html?apa=tokoh (atau benda, kota) menampilkan gambar satu per satu selagi digambar. */
import { createServer } from 'vite';
import { writeFileSync, unlinkSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PETA } from '../../src/monopoli-peta.js';
import { LEMBAR } from '../../src/monopoli-lembar.js';

const BOLEH = new Set(Object.keys(PETA).flatMap(p => [`sampul-${p}`, `peta-${p}`])), tuju = (n) => fileURLToPath(new URL(`../../public/assets/monopoli/${n}.webp`, import.meta.url));
const simpan = {
  name: 'simpan-aset', configureServer(s) {
    s.middlewares.use('/__simpan', (q, r) => {
      const nama = new URL(q.url, 'http://x').searchParams.get('n'), b = [], lembar = Object.hasOwn(LEMBAR, nama || '');
      if (q.method !== 'POST' || !(lembar || BOLEH.has(nama))) { r.statusCode = 400; return r.end('ditolak'); }
      q.on('data', x => b.push(x)); q.on('end', () => {
        if (!lembar) { writeFileSync(tuju(nama), Buffer.concat(b)); return r.end('tersimpan'); }
        const f = join(tmpdir(), `talqeeh-${nama}-${process.pid}.png`); writeFileSync(f, Buffer.concat(b));
        try { r.end(execFileSync('python', ['-I', fileURLToPath(new URL('lembar.py', import.meta.url)), f, tuju(nama)], { encoding: 'utf8' }).trim()); } catch (e) { r.statusCode = 500; r.end(`gagal: ${e.message}`); } finally { unlinkSync(f); }
      });
    });
  },
};
const s = await createServer({ plugins: [simpan], server: { port: 4197, strictPort: true, host: '127.0.0.1' } });
await s.listen();
console.log('Buka http://127.0.0.1:4197/scripts/aset-monopoli/lembar.html, sesudah itu index.html');
