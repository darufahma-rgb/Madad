/* Mencetak gambar Talqeeh Boardgame ke public/assets/monopoli/. Bahannya gambar jadi: lukisan/ (bangunan, benda, dan duktur, latarnya
   bening), karakter/ (bidak enam karakter), dan latar.webp (pemandangan kota). Latar lobi: `python -I scripts/aset-monopoli/latar.py`. Jalankan `node scripts/aset-monopoli/cetak.mjs` (perlu Python dengan Pillow dan numpy), lalu buka di browser:
   0. karakter.html  potret karakter dari model 3D-nya. Hanya kalau modelnya berubah; lalu salin letak kepalanya ke lembar.html.
   1. lembar.html  karakter, bangunan, kartu. Tunggu "Selesai", lalu naikkan VERSI di src/monopoli-lembar.js.
   2. index.html   sampul dan gambar tiap map (perlu WebGL). `?peta=malam` satu map saja, `?lihat=malam` hanya melihat. */
import { createServer } from 'vite';
import { writeFileSync, unlinkSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PETA } from '../../src/monopoli-peta.js';
import { LEMBAR, POSE } from '../../src/monopoli-lembar.js';

const TOKOH = LEMBAR.tokoh.isi, BOLEH = new Set([...Object.keys(PETA).flatMap(p => [`sampul-${p}`, `peta-${p}`]), ...TOKOH.flatMap(n => [`bidak-${n}`, ...POSE.map(p => `karakter-${n}-${p}`)])]);
const tuju = (n) => fileURLToPath(new URL(n.startsWith('bidak-') ? `karakter/${n.slice(6)}.webp` : `../../public/assets/monopoli/${n.replace(/^karakter-/, 'karakter/')}.webp`, import.meta.url));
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
