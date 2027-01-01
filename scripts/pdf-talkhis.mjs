/* Membuat PDF siap unduh untuk semua talkhis yang terbit, lalu menaruhnya di Supabase Storage (api/_lib/talkhis-pdf.js).
   Jalankan dari akar proyek setiap kali talkhis ditambah atau isinya diubah:
     node scripts/pdf-talkhis.mjs --unggah           hanya yang belum ada
     node scripts/pdf-talkhis.mjs --unggah --semua   buat ulang semuanya (setelah tampilan PDF diubah)
     node scripts/pdf-talkhis.mjs --ke <folder> [--hanya <slug>]   simpan di komputer saja
   Perlu Google Chrome (CHROME_PATH kalau bukan di tempat biasa) dan .env berisi SUPABASE_URL serta SUPABASE_SERVICE_ROLE_KEY. */
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import http from 'node:http'; import { spawn } from 'node:child_process';

const arg = (n) => { const i = process.argv.indexOf(n); return i < 0 ? null : process.argv[i + 1]; };
const ada = (n) => process.argv.includes(n);
const ke = arg('--ke'), hanya = arg('--hanya'), unggah = ada('--unggah');
if (!ke && !unggah) { console.error('Pakai --unggah atau --ke <folder>.'); process.exit(1); }
for (const l of fs.existsSync('.env') ? fs.readFileSync('.env', 'utf8').split(/\r?\n/) : []) {
  const m = l.match(/^([A-Z_]+)=(.*)$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim().replace(/^["']|["']$/g, '');
}
const { PDF_BUCKET, pdfPath } = await import('../api/_lib/talkhis-pdf.js');
const { dokTalkhis } = await import('../src/talkhis-unduh.js');
const SB = process.env.SUPABASE_URL, KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const H = { apikey: KEY, Authorization: `Bearer ${KEY}` };
const api = async (p, o = {}) => {
  const r = await fetch(SB + p, { ...o, headers: { ...H, ...(typeof o.body === 'string' ? { 'Content-Type': 'application/json' } : {}), ...o.headers } });
  const t = await r.text();
  if (!r.ok) throw new Error(`${p.split('?')[0]} ${r.status} ${t.slice(0, 200)}`);
  return t ? JSON.parse(t) : null;
};

const rows = await api(`/rest/v1/talkhis_bank?status=eq.published&select=*&order=slug${hanya ? `&slug=eq.${encodeURIComponent(hanya)}` : ''}`);
if (unggah && !(await api('/storage/v1/bucket')).some(b => b.name === PDF_BUCKET)) {
  await api('/storage/v1/bucket', { method: 'POST', body: JSON.stringify({ id: PDF_BUCKET, name: PDF_BUCKET, public: false, allowed_mime_types: ['application/pdf'] }) });
}
const isiFolder = async (slug) => (await api(`/storage/v1/object/list/${PDF_BUCKET}`, { method: 'POST', body: JSON.stringify({ prefix: slug, limit: 100 }) })).map(f => `${slug}/${f.name}`);
const kerja = [];
for (const row of rows) {
  const sudah = unggah && !ada('--semua') ? await isiFolder(row.slug) : [];
  for (const bagan of [false, true]) {
    if (bagan && !String(row.bagan_md || '').trim()) continue;
    const tujuan = pdfPath(row, bagan);
    if (!sudah.includes(tujuan)) kerja.push({ row, bagan, tujuan });
  }
}
console.log(`${rows.length} talkhis terbit, ${kerja.length} PDF perlu dibuat`);

/* ── Chrome ── */
const publik = path.resolve('public'), dokumen = new Map();
const server = http.createServer((q, s) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  if (dokumen.has(u)) { s.setHeader('content-type', 'text/html; charset=utf-8'); return s.end(dokumen.get(u)); }
  const f = path.join(publik, u);
  if (f.startsWith(publik) && fs.existsSync(f) && fs.statSync(f).isFile()) return fs.createReadStream(f).pipe(s);
  s.statusCode = 404; s.end();
});
await new Promise(k => server.listen(0, '127.0.0.1', k));
const asal = `http://127.0.0.1:${server.address().port}`;
const profil = fs.mkdtempSync(path.join(os.tmpdir(), 'pdf-talkhis-'));
const chrome = spawn(process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--disable-gpu', '--no-first-run', '--remote-debugging-port=0', `--user-data-dir=${profil}`, 'about:blank']);
const alamat = await new Promise((k, g) => { let t = ''; chrome.on('error', g); chrome.stderr.on('data', d => { t += d; const m = t.match(/ws:\/\/\S+/); if (m) k(m[0]); }); setTimeout(() => g(new Error('Chrome tidak menjawab')), 20000).unref(); });
const ws = new WebSocket(alamat);
await new Promise((k, g) => { ws.onopen = k; ws.onerror = g; });
let no = 0; const tunggu = new Map();
ws.onmessage = (e) => { const d = JSON.parse(e.data), p = tunggu.get(d.id); if (p) { tunggu.delete(d.id); d.error ? p[1](new Error(d.error.message)) : p[0](d.result); } };
const kirim = (method, params = {}, sessionId) => new Promise((k, g) => { tunggu.set(++no, [k, g]); ws.send(JSON.stringify({ id: no, method, params, sessionId })); });

const SIAP = `new Promise(k => { const mulai = () => { const f = document.fonts, w = [];
  for (const b of ['400','700']) for (const n of ['"Noto Naskh Arabic"','Amiri','D']) w.push(f.load(b + ' 16px ' + n, 'تلخيص ١ Talqeeh'));
  for (const i of document.images) if (i.decode) w.push(i.decode());
  Promise.allSettled(w).then(() => f.ready).then(() => setTimeout(() => k(['"Noto Naskh Arabic"','D'].every(n => f.check('16px ' + n, 'تلخيص Talqeeh')) && [...document.images].every(i => i.naturalWidth)), 300)); };
  document.readyState === 'complete' ? mulai() : addEventListener('load', mulai); })`;
const cetak = async ({ row, bagan, tujuan }) => {
  const jalur = `/dok/${tujuan}.html`;
  dokumen.set(jalur, dokTalkhis(row, bagan ? row.bagan_md : row.body_md, { bagan, asal, cetak: false }));
  const { targetId } = await kirim('Target.createTarget', { url: 'about:blank' });
  const { sessionId: s } = await kirim('Target.attachToTarget', { targetId, flatten: true });
  try {
    await kirim('Page.enable', {}, s);
    await kirim('Page.navigate', { url: asal + jalur }, s);
    for (let i = 0; i < 50 && (await kirim('Runtime.evaluate', { expression: 'location.href' }, s)).result.value !== asal + jalur; i++) await new Promise(k => setTimeout(k, 100));
    const siap = await kirim('Runtime.evaluate', { expression: SIAP, awaitPromise: true, returnByValue: true }, s);
    if (siap.result?.value !== true) throw new Error('huruf atau gambar tidak termuat');
    const { data } = await kirim('Page.printToPDF', { preferCSSPageSize: true, printBackground: true, displayHeaderFooter: false }, s);
    return Buffer.from(data, 'base64');
  } finally { dokumen.delete(jalur); await kirim('Target.closeTarget', { targetId }); }
};

let gagal = 0, jumlah = 0;
const antre = [...kerja];
await Promise.all(Array.from({ length: 3 }, async () => {
  for (let k; (k = antre.shift());) {
    try {
      const pdf = await cetak(k);
      if (pdf.subarray(0, 5).toString() !== '%PDF-') throw new Error('hasil bukan PDF');
      if (ke) { const f = path.join(ke, k.tujuan); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, pdf); }
      if (unggah) await api(`/storage/v1/object/${PDF_BUCKET}/${k.tujuan}`, { method: 'POST', headers: { 'Content-Type': 'application/pdf', 'x-upsert': 'true' }, body: pdf });
      jumlah += pdf.length; console.log(`ok ${k.tujuan} ${(pdf.length / 1e6).toFixed(2)} MB`);
    } catch (e) { gagal++; console.error(`GAGAL ${k.tujuan}: ${e.message}`); }
  }
}));
// PDF dari isi lama talkhis yang sama dibuang, hanya kalau penggantinya sudah lengkap.
if (unggah && !gagal) for (const row of rows) {
  const berlaku = [pdfPath(row), pdfPath(row, true)], usang = (await isiFolder(row.slug)).filter(f => !berlaku.includes(f));
  if (usang.length) { await api(`/storage/v1/object/${PDF_BUCKET}`, { method: 'DELETE', body: JSON.stringify({ prefixes: usang }) }); console.log('dibuang', usang.join(', ')); }
}
console.log(`selesai: ${kerja.length - gagal} dibuat, ${gagal} gagal, ${(jumlah / 1e6).toFixed(1)} MB`);
await kirim('Browser.close').catch(() => {});
server.close();
await new Promise(k => (chrome.exitCode !== null ? k() : chrome.on('exit', k)));
try { fs.rmSync(profil, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* folder sementara */ }
process.exit(gagal ? 1 : 0);
