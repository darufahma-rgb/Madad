// Pengaman pembagian kode per halaman (scripts/bagian.mjs): halaman yang lupa didaftarkan atau berkas yang kurang ketahuan di sini,
// bukan sebagai layar galat di HP pengguna.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { bacaBerkas, BUTUH_LENGKAP, daftarHalaman, KELOMPOK, petakan, PRAMUAT, PUTUS, rangkai, RINGKAS, ringkaskan } from './bagian.mjs';

const src = (n) => fs.readFileSync(new URL(`../src/${n}`, import.meta.url), 'utf8');
const M = petakan(), r = rangkai(M), daftar = daftarHalaman();
const kecil = (kode) => bacaBerkas('uji.jsx', kode);
const berkas = (isi) => Object.fromEntries(Object.entries(isi).map(([n, k]) => [n, bacaBerkas(n, k)]));

test('membaca berkas: nama yang ditaruh dan dipakai lewat window', () => {
  const m = kecil(`import './lain.js';
    const { Aa } = window; const lokal = 1;
    const Hal = () => <Kartu x={window.Bb?.()} y={lokal}/>;
    if (window.Awal) lokal;
    const nanti = () => import('./susul.js');
    window.Taruh = 1; Object.assign(window, { Hal, 'Lain': 2 });`);
  assert.deepEqual([...m.beri].sort(), ['Hal', 'Lain', 'Taruh']);
  for (const g of ['Aa', 'Kartu', 'Bb', 'Awal']) assert.ok(m.butuh.has(g), g);
  assert.ok(m.awal.has('Awal') && !m.awal.has('Kartu'));
  assert.ok(!m.butuh.has('lokal'));
  assert.deepEqual([[...m.impor], [...m.susulan]], [['lain.js'], ['susul.js']]);
  assert.throws(() => kecil('Object.assign(window, { ...x })'), /spread/);
  assert.throws(() => kecil('Object.assign(window, x)'), /langsung/);
});

test('merangkai: ikut yang dibutuhkan, urut, dan inti dijaga', () => {
  const isi = {
    'inti.jsx': "import './dasar.jsx';", 'dasar.jsx': 'Object.assign(window, { Dasar: 1 })',
    'a.jsx': 'const A = () => <B d={Dasar}/>; Object.assign(window, { A })',
    'b.jsx': 'const isi = Cc.x; const B = () => isi; Object.assign(window, { B })',
    'c.jsx': 'Object.assign(window, { Cc: {} })', 'd.jsx': "const D = () => import('./e.jsx'); Object.assign(window, { D })",
    'e.jsx': 'export const e = () => Cc;',
  };
  const { bagian } = rangkai(berkas(isi));
  assert.deepEqual(bagian('A'), ['a.jsx', 'c.jsx', 'b.jsx']);
  // Yang diunduh belakangan (e.jsx) tidak ikut, tapi kebutuhannya (c.jsx) iya.
  assert.deepEqual(bagian('D').sort(), ['c.jsx', 'd.jsx']);
  assert.throws(() => bagian('TidakAda'), /TidakAda/);
  assert.throws(() => rangkai(berkas({ ...isi, 'dasar.jsx': 'const x = () => <A/>; Object.assign(window, { Dasar: x })' })), /dasar\.jsx memakai A dari a\.jsx/);
});

test('semua halaman terdaftar dan bisa dirangkai', () => {
  const baris = src('halaman.jsx').match(/^export const \w+ = (halaman|pelengkap|buatPemuat)\(/gm).length;
  assert.equal(Object.keys(daftar).length, baris);
  for (const [nama, isi] of Object.entries(daftar)) assert.ok(isi && r.bagian(isi).length, nama);
  // Nama yang diambil dari window sama dengan nama yang dimuat.
  for (const m of src('halaman.jsx').matchAll(/= halaman\('(\w+)', (?:\(\) => import\('bagian:([^']+)'\)|(\w+))\)/g)) {
    const isi = r.bagian(m[2] || 'MaddahDetailPage+MAHAD_MADDAH');
    assert.ok(r.pemberi[m[1]]?.some((p) => isi.includes(p)), m[1]);
  }
});

test('app.jsx memakai halaman dari halaman.jsx, bukan dari window', () => {
  const app = src('app.jsx');
  const impor = new Set(app.match(/import \{([^}]+)\} from '\.\/halaman\.jsx'/)[1].split(',').map((x) => x.trim()).filter(Boolean));
  for (const m of app.matchAll(/page = <(\w+)/g)) {
    assert.ok(impor.has(m[1]) || r.pemberi[m[1]]?.some((p) => r.isiInti.has(p)), `${m[1]} belum didaftarkan di src/halaman.jsx`);
  }
  for (const n of impor) assert.ok(daftar[n], n);
});

test('nama yang dipakai lewat window benar-benar ditaruh di window', () => {
  // window.X?.() yang tidak ada pemberinya diam saja: tombolnya mati tanpa galat. Biasanya karena berkasnya dipindah tanpa
  // Object.assign(window, …). Yang diperiksa hanya nama yang diekspor kode kita sendiri, jadi bawaan browser tidak perlu didaftar.
  const diekspor = new Map();
  for (const n of Object.keys(M)) for (const m of fs.readFileSync(new URL(`../src/${n}`, import.meta.url), 'utf8').matchAll(/^export (?:const|let|async function|function|class) (\w+)/gm)) diekspor.set(m[1], n);
  const putus = [];
  for (const m of Object.values(M)) for (const g of m.butuh) if (!r.pemberi[g] && diekspor.has(g)) putus.push(`${m.nama} memakai ${g}, yang ada di ${diekspor.get(g)}`);
  assert.deepEqual(putus, []);
});

test('halaman tidak ikut termuat di inti', () => {
  // Berkas halaman yang memang selalu dipakai kerangka aplikasi. Menambahnya membuat semua halaman lebih berat.
  const boleh = ['pages/ai-partner-shared.jsx', 'pages/event-testimonial.jsx', 'pages/upgrade-wall.jsx'];
  assert.deepEqual([...r.isiInti].filter((n) => n.startsWith('pages/')).sort(), boleh);
  for (const n of Object.keys(RINGKAS)) assert.ok(!r.isiInti.has(n), n);
  // Kamus terjemahan hanya untuk bahasa selain Indonesia. Halaman waris memakai penerjemah hasil hitungnya (txWaris) dari kamusnya.
  for (const m of Object.values(M)) if (m.nama !== 'kamus.js' && !m.nama.startsWith('i18n/')) for (const i of m.impor) assert.ok(!i.startsWith('i18n/') || m.nama === 'pages/mawaris.jsx', `${m.nama} mengimpor ${i}`);
});

test('kamus.js memuat semua berkas terjemahan', () => {
  const ada = fs.readdirSync(new URL('../src/i18n/', import.meta.url)).filter((f) => f.endsWith('.js')).sort();
  const langsung = [...M['kamus.js'].impor].filter((x) => x.startsWith('i18n/'));
  const dimuat = [...new Set(langsung.flatMap((x) => [x, ...[...fs.readFileSync(new URL(`../src/${x}`, import.meta.url), 'utf8').matchAll(/from '\.\/([\w-]+\.js)'/g)].map((m) => `i18n/${m[1]}`)]))].map((x) => x.replace('i18n/', '')).filter((x) => ada.includes(x)).sort();
  assert.deepEqual(dimuat, ada);
  // Kamus di potongan lain terbaca lebih dulu, jadi untuk kata kembar yang menang bisa tertukar. Lihat i18n/mawaris-daftar.js.
  const terpisah = Object.values(KELOMPOK).flat().filter((x) => x.startsWith('i18n/'));
  for (const x of terpisah) assert.ok(!langsung.includes(x), `${x} diimpor langsung oleh kamus.js`);
});

test('potongan bersama tidak saling menunggu', () => {
  // Berkas yang dibaca lebih dulu daripada nama window yang dipakainya akan galat, dan urutan antar potongan tidak bisa dijamin.
  for (const n of Object.keys(M)) if (!r.isiInti.has(n)) assert.deepEqual([...r.lewatWindow(n, true).keys()], [], `${n} memakai nama window saat dibaca; pakai import biasa`);
  const semua = Object.values(KELOMPOK).flat();
  assert.equal(new Set(semua).size, semua.length);
  for (const n of semua) assert.ok(M[n.split('?')[0]] || fs.existsSync(new URL(`../src/${n}`, import.meta.url)), `KELOMPOK: ${n} tidak ada di src`);
  // Kamus dibaca sebelum inti, jadi yang diimpornya (langsung atau lewat satu kelompok) tidak boleh menarik inti.
  for (const n of KELOMPOK.gambar) for (const i of M[n].impor) assert.ok(!r.isiInti.has(i) || KELOMPOK.vendor.includes(i), `${n} mengimpor ${i} dari inti`);
  for (const [n, p] of Object.entries(PUTUS)) for (const x of [n, ...p]) assert.ok(M[x], `PUTUS: ${x} tidak ada di src`);
  for (const h of Object.values(PRAMUAT).flatMap((x) => Object.values(x))) assert.ok(daftar[h], `PRAMUAT: ${h}`);
});

/* ── Data maddah ringkas ── */
const jalankan = (kode, window) => { new Function('window', kode.replace(/^\s*import .*$/gm, '').replace(/^export /gm, ''))(window); return window; };

test('data maddah ringkas: hanya teks prompt dan tutorial yang hilang', () => {
  const jumlah = (x) => JSON.stringify(x, (k, v) => (k === 'template' || k === 'tutorial' ? (v ? 1 : 0) : v));
  for (const [n, g] of Object.entries(RINGKAS)) {
    const lengkap = jalankan(src(n), {}), ringkas = jalankan(ringkaskan(n, src(n)), {});
    assert.deepEqual(Object.keys(ringkas), Object.keys(lengkap));
    assert.equal(ringkas[g].length, lengkap[g].length);
    assert.equal(jumlah(ringkas[g]).replace(/"(template|tutorial)":[01]/g, ''), jumlah(lengkap[g]).replace(/"(template|tutorial)":[01]/g, ''));
    assert.ok(JSON.stringify(ringkas[g]).length < JSON.stringify(lengkap[g]).length / 3, n);
    // Kalau yang lengkap sudah dimuat, yang ringkas tidak menimpanya.
    const w = { [g]: lengkap[g], __maddahLengkap: { [g]: true } };
    assert.equal(jalankan(ringkaskan(n, src(n)), w)[g], lengkap[g]);
  }
});

test('halaman yang membaca teks prompt mendapat data lengkap', () => {
  for (const n of BUTUH_LENGKAP) assert.ok(M[n], n);
  // Berkas ini memakai .template atau .tutorial dari datanya sendiri, bukan dari data maddah.
  const sendiri = ['pages/prompt-library.jsx', 'pages/sample-nahwu.jsx', 'pages/admin-prompt-quality.jsx'];
  for (const n of Object.keys(M)) {
    if (RINGKAS[n] || BUTUH_LENGKAP.includes(n) || sendiri.includes(n)) continue;
    assert.ok(!/\??\.(template|tutorial)\b/.test(src(n).replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '')), `${n} memakai teks prompt: tambahkan ke BUTUH_LENGKAP di scripts/bagian.mjs, atau ke daftar "sendiri" di tes ini kalau bukan data maddah`);
  }
  for (const nama of ['MaddahDetailPage', 'MahadDetailPage', 'AdminPage']) assert.ok(!r.alamat(daftar[nama]).some((a) => a.includes('?ringkas')), nama);
  for (const nama of ['DashboardPage', 'AiPartnerPage', 'MaddahHubPage']) assert.ok(r.alamat(daftar[nama]).some((a) => a.includes('?ringkas')), nama);
});

test('jumlah maddah di halaman depan cocok dengan datanya', () => {
  const w = jalankan(src('mahad-data.jsx'), jalankan(src('maddah-data.jsx'), {}));
  const isi = src('layout.jsx').match(/perKelompok: \{([^}]+)\}/)[1];
  for (const m of isi.matchAll(/(\w+): (\d+)/g)) {
    assert.equal(w.MADDAHS.filter((x) => x.category === m[1]).length, Number(m[2]), `CATALOG.perKelompok.${m[1]} di src/layout.jsx`);
  }
});

test('halaman tidak menunggu server lain untuk tampil', () => {
  // <link rel="stylesheet"> dan <script src> dari server lain menahan halaman sampai server itu menjawab.
  const src = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8').replace(/<!--[\s\S]*?-->/g, '');
  for (const [tag] of src.matchAll(/<link[^>]*rel="stylesheet"[^>]*>/g)) assert.doesNotMatch(tag, /https?:/, tag);
  for (const [tag] of src.matchAll(/<script[^>]*src="https?:[^>]*>/g)) assert.match(tag, /\b(async|defer|type="module")/, tag);
});
