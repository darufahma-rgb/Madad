/* Talqeeh: pembagian kode per halaman. Dipakai vite.config.js (plugin) dan scripts/bagian.test.mjs.

   Berkas di src saling memakai lewat window (Object.assign(window, { ... })), jadi alat build tidak tahu siapa butuh siapa.
   Di sini semua berkas dibaca, dicatat nama apa yang ditaruh di window dan nama apa yang dipakai, lalu dirangkai:
     import('bagian:LandingPage')
   memuat berkas yang menyediakan LandingPage beserta semua berkas yang dibutuhkannya, di luar yang sudah ada di src/inti.jsx.
   Halaman baru cukup didaftarkan di src/halaman.jsx. Kebutuhannya terhitung sendiri; tidak ada daftar yang perlu dijaga. */
import { createRequire } from 'node:module';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, posix, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const babel = (() => {
  const dari = createRequire(import.meta.url);
  const m = createRequire(dari.resolve('@vitejs/plugin-react'))('@babel/core');
  return { parse: m.parseSync, jalan: m.traverse.default || m.traverse };
})();

export const SRC = resolve(dirname(fileURLToPath(import.meta.url)), '../src').replaceAll('\\', '/');
export const INTI = 'inti.jsx';

/* Sambungan yang sengaja tidak ikut dimuat. Syaratnya: pemakainya sudah berjaga kalau nama itu belum ada
   (window.X?.(), typeof X, window.X && ...), atau bagian itu memang dimuat dari tempat lain. */
export const PUTUS = {
  // Pencarian memuat datanya sendiri saat dibuka; FreeMaddahGate hanya tampil di halaman maddah yang sudah memuat datanya.
  'layout.jsx': ['maddah-data.jsx', 'mahad-data.jsx', 'muqaranah-data.jsx'],
  // Nama maddah untuk label catatan: dibaca saat tombol dibuka, di halaman maddah datanya sudah ada.
  'quick-note.jsx': ['maddah-data.jsx'],
  // maddahName() mengembalikan null kalau data belum ada; halaman yang menampilkannya memuat datanya (lihat halaman.jsx).
  'pages/ai-partner-shared.jsx': ['maddah-data.jsx', 'mahad-data.jsx'],
  // Tab belajar hanya ada di halaman materi (AiPartnerDetailPage), yang memuat kedua berkas ini.
  'pages/ai-partner.jsx': ['pages/ai-partner-study.jsx'],
  'pages/ai-partner-talkhis.jsx': ['pages/ai-partner-study.jsx'],
  // Jumlah maddah untuk "Disiapkan untukmu" dimuat menyusul, hanya untuk yang sudah mengisi profil.
  'pages/gabung.jsx': ['maddah-data.jsx'],
};

/* Berkas yang dipakai banyak halaman dikumpulkan jadi beberapa potongan. Tanpa ini satu halaman bisa memicu belasan unduhan
   kecil, padahal jumlah permintaan ke server dibatasi. Berkas yang tidak ada di sini diatur sendiri oleh alat build.
   'maddah' berisi data saja, jadi namanya tidak berganti (dan tidak terunduh ulang) saat situs ganti versi. */
export const KELOMPOK = {
  // Dipakai semua halaman dan hampir tidak pernah berubah; satu potongan dengan React dan Supabase.
  vendor: ['i18n.js', 'termin.js', 'muat.jsx', 'talkhis-jenjang.js', 'titip-bab.js', 'cetak-segera.js'],
  maddah: ['maddah-data.jsx?ringkas', 'mahad-data.jsx?ringkas'],
  'maddah-lengkap': ['maddah-data.jsx', 'mahad-data.jsx'],
  perkakas: [
    'learning-methods.jsx', 'learning-profile.jsx', 'learning-frameworks-data.jsx', 'adaptive-prompt.jsx', 'output-format.jsx',
    'dashboard-companions.jsx', 'intentions-data.jsx', 'charts.jsx', 'markdown-render.jsx', 'study-progress.js',
    'imtihan-mode.jsx', 'imtihan-modes.js', 'imtihan-plan.js', 'starter-content.js',
    'components/feature-guide.jsx', 'components/ReferenceEvidence.jsx',
    'file-extract.jsx', 'file-kind.js', 'arabic-scramble.js', 'garbled-symbols.js', 'kop-talqeeh.js', 'ocr-pool.js', 'pdf-continuation.js',
  ],
  // Pilihan paket: halaman depan dan Gabung.
  harga: ['offer-value.js', 'components/paket-harga.jsx', 'components/ringgit.jsx', 'kurs.js'],
  talkhis: ['talkhis-doc.js', 'talkhis-cetak.js', 'qr-tautan.js', 'bagan-doc.js', 'components/TeksTalkhis.jsx'],
  'alat-ai': [
    'components/kanvas.jsx', 'kanvas-doc.js', 'components/MindMap.jsx', 'components/AiChart.jsx', 'components/AiRichText.jsx',
    'components/sourceMatch.js', 'pages/ai-partner-prompt.jsx', 'pages/soal-detail.jsx',
    'pages/tahriri-sim.jsx', 'tahriri-utils.js', 'score-card.jsx', 'soal-pattern.js', 'pages/pola-soal.jsx',
  ],
  'ai-materi': [
    'pages/ai-partner-study.jsx', 'pages/ai-partner-talkhis.jsx', 'pages/syafawi-call.jsx', 'syafawi-parse.js', 'partial-json.js',
    'duktur-mascot.jsx', 'mindmap-export.js', 'talkhis-kuliah.js',
  ],
  // Dipakai juga oleh kamus, yang dibaca sebelum inti: isinya tidak boleh mengimpor berkas inti.
  gambar: ['components/heir-sprites.jsx', 'components/majelis-muqaranah.jsx', 'muqaranah-contoh.js', 'mawaris-engine.js'],
  'kamus-waris': ['i18n/mawaris.js'],
  kompetisi: ['kompetisi-art.jsx', 'kompetisi-misi.jsx'],
  arena: ['arena-paket.js', 'arena-materi.js', 'syahadah.js'],
};

/* Halaman yang paling sering dibuka langsung: potongannya diunduh bersamaan dengan inti, tidak menunggu inti selesai.
   Kunci = bagian pertama alamat (#/dashboard → dashboard). Yang di MEMBER hanya untuk yang sudah masuk. */
export const PRAMUAT = {
  umum: {
    '': 'LandingPage', gabung: 'GabungPage', battle: 'MonopoliPage', 'seribu-menara': 'SeribuMenaraPage', kompetisi: 'KompetisiPage', piala: 'PialaPage',
    'bank-soal': 'BankSoalPublikPage', 'bank-talkhis': 'BankTalkhisPage', mulai: 'StarterPage', 'maddah-publik': 'MaddahPublikPage',
  },
  member: { '': 'DashboardPage', dashboard: 'DashboardPage', library: 'LibraryPage', 'ai-partner': 'AiPartnerPage', maddah: 'MaddahHubPage' },
};

/* Data maddah punya dua versi. Hampir semua halaman hanya butuh nama, kategori, dan jumlah prompt-nya, jadi mendapat versi
   ringkas: isi "template" (teks prompt) dan "tutorial" dibuang saat build, sekitar seperlima ukurannya. Yang memakai isinya
   didaftarkan di sini dan mendapat versi lengkap. */
export const RINGKAS = { 'maddah-data.jsx': 'MADDAHS', 'mahad-data.jsx': 'MAHAD_MADDAH' };
export const MEDAN_BERAT = ['template', 'tutorial'];
export const BUTUH_LENGKAP = ['pages/maddah-detail.jsx', 'pages/mahad-detail.jsx', 'prompt-rubric.jsx', 'pages/admin-eval.jsx'];
const TANDA_LENGKAP = '__maddahLengkap';

export function ringkaskan(nama, kode) {
  const buang = [];
  babel.jalan(babel.parse(kode, { sourceType: 'module', configFile: false, babelrc: false, filename: nama, parserOpts: { plugins: ['jsx'] } }), {
    ObjectProperty(p) {
      if (!MEDAN_BERAT.includes(p.node.key.name) || p.findParent((q) => q.isVariableDeclarator())?.node.id.name !== RINGKAS[nama]) return;
      buang.push([p.node.value.start, p.node.value.end]);
      p.skip();
    },
  });
  if (!buang.length) throw new Error(`${nama}: tidak ada isi yang bisa diringkas; bentuk datanya berubah? Lihat RINGKAS di scripts/bagian.mjs.`);
  let hasil = '', dari = 0;
  for (const [a, z] of buang) { hasil += `${kode.slice(dari, a)}null`; dari = z; }
  hasil += kode.slice(dari);
  // Versi lengkap yang sudah dimuat (mis. dari halaman maddah) tidak boleh tertimpa versi ringkas.
  const taruh = 'Object.assign(window,';
  if (hasil.split(taruh).length !== 2) throw new Error(`${nama}: harus punya tepat satu Object.assign(window, …).`);
  return hasil.replace(taruh, `Object.assign(window.${TANDA_LENGKAP}?.${RINGKAS[nama]} ? {} : window,`);
}
const tandaiLengkap = (nama, kode) => `${kode}\n(window.${TANDA_LENGKAP} ||= {}).${RINGKAS[nama]} = true;\n`;

/* ── Membaca satu berkas ── */
export function bacaBerkas(nama, kode) {
  const m = { nama, beri: new Set(), butuh: new Set(), awal: new Set(), impor: new Set(), susulan: new Set() };
  const pohon = babel.parse(kode, { sourceType: 'module', configFile: false, babelrc: false, filename: nama, parserOpts: { plugins: ['jsx'] } });
  const diFungsi = (p) => !!p.getFunctionParent();
  const pakai = (p, g) => { m.butuh.add(g); if (!diFungsi(p)) m.awal.add(g); };
  const bebas = (p) => { if (p.isReferencedIdentifier() && !p.scope.hasBinding(p.node.name)) pakai(p, p.node.name); };
  const dariWindow = (p) => {
    const { object: o, property: k, computed } = p.node;
    if (o.type !== 'Identifier' || o.name !== 'window' || computed || p.scope.hasBinding('window')) return;
    if (p.key === 'left' && p.parentPath.isAssignmentExpression()) m.beri.add(k.name);
    else pakai(p, k.name);
  };
  const letak = (v) => posix.normalize(posix.join(posix.dirname(nama), v));
  const sumber = (p) => { const v = p.node.source?.value; if (v?.startsWith('.')) m.impor.add(letak(v)); };
  babel.jalan(pohon, {
    Identifier: bebas,
    JSXIdentifier: bebas,
    MemberExpression: dariWindow,
    OptionalMemberExpression: dariWindow,
    JSXMemberExpression(p) { if (p.node.object.name === 'window') pakai(p, p.node.property.name); },
    // const { a, b } = window
    VariableDeclarator(p) {
      if (p.node.init?.type !== 'Identifier' || p.node.init.name !== 'window' || p.node.id.type !== 'ObjectPattern') return;
      for (const q of p.node.id.properties) if (q.key) pakai(p, q.key.name);
    },
    CallExpression(p) {
      const { callee: c, arguments: a } = p.node;
      if (c.type === 'Import' && a[0]?.type === 'StringLiteral' && a[0].value.startsWith('.')) { m.susulan.add(letak(a[0].value)); return; }
      if (c.type !== 'MemberExpression' || c.object.name !== 'Object' || c.property.name !== 'assign' || a[0]?.name !== 'window') return;
      for (const o of a.slice(1)) {
        if (o.type !== 'ObjectExpression') throw new Error(`${nama}: Object.assign(window, …) harus berisi { nama, nama } langsung supaya terbaca saat build.`);
        for (const q of o.properties) {
          if (q.type === 'SpreadElement') throw new Error(`${nama}: jangan pakai ...spread di Object.assign(window, { }), tulis namanya satu per satu.`);
          m.beri.add(q.key.name || q.key.value);
        }
      }
    },
    ImportDeclaration: sumber,
    ExportNamedDeclaration: sumber,
    ExportAllDeclaration: sumber,
  });
  return m;
}

/* ── Peta semua berkas ── */
export function petakan(src = SRC, baca = (p) => readFileSync(p, 'utf8')) {
  const M = {};
  const telusuri = (dir) => {
    for (const e of readdirSync(src + dir, { withFileTypes: true })) {
      const n = `${dir}/${e.name}`;
      // Kamus terjemahan tidak menaruh apa pun di window dan ukurannya besar; dimuat lewat src/kamus.js.
      if (e.isDirectory()) { if (n !== '/i18n') telusuri(n); } else if (/\.jsx?$/.test(e.name)) M[n.slice(1)] = bacaBerkas(n.slice(1), baca(src + n));
    }
  };
  telusuri('');
  return M;
}

export function rangkai(M, { putus = PUTUS, inti = INTI } = {}) {
  const pemberi = {};
  for (const m of Object.values(M)) for (const g of m.beri) (pemberi[g] ||= []).push(m.nama);

  // Rantai import biasa (statis) dari satu berkas.
  const imporan = (awal) => {
    const ada = new Set(), antre = [awal];
    while (antre.length) { const n = antre.pop(); if (ada.has(n) || !M[n]) continue; ada.add(n); antre.push(...M[n].impor); }
    return ada;
  };
  const isiInti = imporan(inti);

  // Berkas lain yang dibutuhkan satu berkas lewat window. awal = dipakai saat berkasnya dibaca, jadi harus dimuat lebih dulu.
  const lewatWindow = (n, awal = false) => {
    const hasil = new Map();
    for (const g of awal ? M[n].awal : M[n].butuh) {
      if (M[n].beri.has(g) || !Object.hasOwn(pemberi, g)) continue;
      if (pemberi[g].some((p) => isiInti.has(p))) continue;
      for (const p of pemberi[g]) if (!putus[n]?.includes(p)) hasil.set(p, [...(hasil.get(p) || []), g]);
    }
    return hasil;
  };

  const kurang = [];
  for (const n of isiInti) for (const [p, g] of lewatWindow(n)) kurang.push(`${n} memakai ${g.join(', ')} dari ${p}`);
  if (kurang.length) {
    throw new Error(`Bagian inti Talqeeh memakai berkas yang belum dimuat di awal:\n  ${kurang.join('\n  ')}\n`
      + 'Kalau ini halaman baru, daftarkan di src/halaman.jsx lalu impor dari sana di src/app.jsx. '
      + 'Kalau memang harus ada sejak awal, tambahkan ke src/inti.jsx. Kalau boleh menyusul, jaga dengan window.X && dan catat di PUTUS (scripts/bagian.mjs).');
  }

  /* Semua berkas untuk satu atau beberapa nama ("AiPartnerDetailPage+TutorTab"), urut dan siap diimpor. */
  const bagian = (nama) => {
    const akar = nama.split('+').map((g) => {
      const p = pemberi[g]?.[0];
      if (!p) throw new Error(`bagian:${nama} — tidak ada berkas di src yang menaruh "${g}" di window.`);
      return p;
    });
    const ada = new Set(), antre = [...akar];
    while (antre.length) {
      const n = antre.pop();
      if (ada.has(n) || isiInti.has(n) || !M[n]) continue;
      ada.add(n); antre.push(...M[n].impor, ...lewatWindow(n).keys());
      // Berkas yang baru diunduh belakangan dengan import() tidak ikut, tapi yang ia butuhkan lewat window harus sudah ada.
      for (const d of M[n].susulan) for (const q of imporan(d)) if (!isiInti.has(q)) antre.push(...lewatWindow(q).keys());
    }
    // Yang dipakai saat berkas dibaca didahulukan; sisanya menurut abjad supaya hasil build selalu sama.
    const urut = [], sudah = new Set();
    const taruh = (n) => { if (sudah.has(n) || !ada.has(n)) return; sudah.add(n); for (const p of [...M[n].impor, ...lewatWindow(n, true).keys()]) taruh(p); urut.push(n); };
    [...ada].sort().forEach(taruh);
    return urut;
  };
  // Alamat impornya: data maddah ringkas, kecuali ada yang butuh isi lengkapnya.
  const alamat = (nama) => {
    const daftar = bagian(nama), lengkap = daftar.some((n) => BUTUH_LENGKAP.includes(n));
    return daftar.map((n) => `/src/${n}${RINGKAS[n] && !lengkap ? '?ringkas' : ''}`);
  };
  return { M, pemberi, isiInti, lewatWindow, bagian, alamat };
}

/* Daftar halaman dari src/halaman.jsx: { LandingPage: 'LandingPage', AiPartnerPage: 'AiPartnerPage+MADDAHS+…' } */
export const daftarHalaman = (kode = readFileSync(`${SRC}/halaman.jsx`, 'utf8')) => {
  const muat = Object.fromEntries([...kode.matchAll(/^const (\w+) = \(\) => import\('bagian:([^']+)'\)/gm)].map((m) => [m[1], m[2]]));
  const daftar = {};
  for (const m of kode.matchAll(/^export const (\w+) = \w+\((?:'\w+', )?(?:\(\) => import\('bagian:([^']+)'\)|(\w+))\)/gm)) daftar[m[1]] = m[2] || muat[m[3]];
  return daftar;
};

/* Berkas yang dipakai lebih dari satu halaman biasanya jadi potongan sendiri, dan halaman pertamanya tinggal daftar impor kosong:
   dua unduhan. Kalau semua halaman yang memakai berkas-berkas itu memang butuh seluruh isi halaman pertama tadi (mis. materi AI
   Partner selalu butuh daftar AI Partner), keduanya digabung. Hasilnya { nama berkas atau nama halaman: nama potongan }. */
export function gabungHalaman({ alamat }, daftar) {
  const isi = daftar.map((nama) => [nama, new Set(alamat(nama).map((a) => a.slice(5)))]), kelompok = new Set(Object.values(KELOMPOK).flat());
  const rumah = new Map();
  for (const [nama, A] of isi) {
    const sendiri = [...A].filter((n) => !kelompok.has(n));
    if (!sendiri.length || sendiri.some((n) => rumah.has(n))) continue;
    if (!isi.every(([, B]) => !sendiri.some((n) => B.has(n)) || [...A].every((n) => B.has(n)))) continue;
    for (const n of [nama, ...sendiri]) rumah.set(n, `hal-${nama.split('+')[0]}`);
  }
  return rumah;
}

/* ── Plugin Vite ── */
const AWALAN = 'bagian:', DALAM = '\0bagian:';
export function pluginBagian() {
  let peta = null, rakitan = null;
  const siap = () => {
    if (rakitan) return rakitan;
    rakitan = rangkai(peta ||= petakan());
    // Halaman yang isinya sama persis (mis. Beranda dan Library) memakai satu potongan, dinamai menurut yang pertama terdaftar.
    const isi = new Map();
    rakitan.kunci = (nama) => { const a = rakitan.alamat(nama).join(); if (!isi.has(a)) isi.set(a, nama); return DALAM + isi.get(a); };
    for (const nama of Object.values(daftarHalaman())) rakitan.kunci(nama);
    rakitan.rumah = gabungHalaman(rakitan, [...isi.values()]);
    return rakitan;
  };
  return {
    name: 'talqeeh-bagian',
    enforce: 'pre',
    buildStart() { peta = rakitan = null; if (existsSync(`${SRC}/${INTI}`)) siap(); },
    resolveId(id) { return id.startsWith(AWALAN) ? siap().kunci(id.slice(AWALAN.length)) : null; },
    load(id) {
      if (!id.startsWith(DALAM)) return null;
      return { code: siap().alamat(id.slice(DALAM.length)).map((a) => `import ${JSON.stringify(a)};`).join('\n'), moduleSideEffects: true };
    },
    transform(kode, id) {
      const [berkas, tanya] = id.replaceAll('\\', '/').split('?'), n = berkas.startsWith(`${SRC}/`) ? berkas.slice(SRC.length + 1) : '';
      if (!RINGKAS[n]) return null;
      return { code: tanya === 'ringkas' ? ringkaskan(n, kode) : tandaiLengkap(n, kode), map: null };
    },
    // Mode dev: berkas yang disimpan dibaca ulang; kalau kebutuhannya berubah, bagian-bagiannya dirangkai lagi.
    handleHotUpdate({ file, server, modules }) {
      const n = file.replaceAll('\\', '/').split('/src/')[1];
      if (!peta || !n || n.startsWith('i18n/') || !/\.jsx?$/.test(n)) return undefined;
      try { peta[n] = bacaBerkas(n, readFileSync(file, 'utf8')); } catch { return undefined; }
      rakitan = null;
      return [...modules, ...[...server.moduleGraph.idToModuleMap.entries()].filter(([id]) => id.startsWith(DALAM)).map(([, m]) => m)];
    },
    // Dipakai build.rollupOptions.output di vite.config.js.
    api: {
      potongan(id) {
        if (id.includes('vite/preload-helper')) return 'vendor';
        if (id.startsWith(DALAM)) return siap().rumah.get(id.slice(DALAM.length));
        const p = id.replaceAll('\\', '/');
        if (/\/node_modules\/(react|react-dom|scheduler|@supabase)\//.test(p)) return 'vendor';
        const n = p.startsWith(`${SRC}/`) ? p.slice(SRC.length + 1) : '';
        const k = Object.keys(KELOMPOK).find((x) => KELOMPOK[x].includes(n));
        // Berkas inti dikunci di potongannya sendiri supaya tidak tersedot ke kelompok yang memakainya.
        return k === 'vendor' ? k : siap().isiInti.has(n) ? 'inti' : k || siap().rumah.get(n);
      },
      namaBerkas(c) { return `assets/${c.name.replace(/^_*bagian_/, 'hal-').split('_')[0]}-[hash].js`; },
    },
    transformIndexHtml: { order: 'post', handler: (html, ctx) => (ctx.bundle ? pramuat(ctx.bundle, siap().kunci) : undefined) },
  };
}

/* Tag untuk index.html: inti diunduh sejak awal, dan halaman yang dituju menyusul di jalur yang sama. */
function pramuat(bundel, kunci) {
  const potongan = Object.values(bundel).filter((c) => c.type === 'chunk');
  const berisi = (id) => potongan.find((c) => c.facadeModuleId === id) || potongan.find((c) => c.moduleIds.includes(id));
  const rantai = (c, ada = new Set()) => { if (c && !ada.has(c.fileName)) { ada.add(c.fileName); for (const i of c.imports) rantai(bundel[i], ada); } return ada; };
  const inti = rantai(berisi(`${SRC}/${INTI}`)), masuk = rantai(potongan.find((c) => c.isEntry));
  if (!inti.size) throw new Error('src/inti.jsx tidak ketemu di hasil build.');
  // Teks di inti diterjemahkan saat berkasnya dibaca, jadi kamus harus selesai dimuat lebih dulu (src/main.jsx).
  const kamus = rantai(berisi(`${SRC}/kamus.js`));
  if (kamus.has(berisi(`${SRC}/${INTI}`).fileName)) throw new Error('Potongan kamus ikut memuat inti: teks di luar bahasa Indonesia jadi tidak diterjemahkan. Pisahkan berkas penyebabnya di KELOMPOK (scripts/bagian.mjs).');
  const daftar = daftarHalaman();
  const peta = {};
  for (const [siapa, rute] of Object.entries(PRAMUAT)) {
    peta[siapa] = {};
    for (const [r, h] of Object.entries(rute)) {
      const f = [...rantai(daftar[h] && berisi(kunci(daftar[h])))].filter((x) => !inti.has(x) && !masuk.has(x));
      if (!f.length) throw new Error(`PRAMUAT: halaman ${h} tidak ketemu di hasil build.`);
      peta[siapa][r] = f.map((x) => x.replace(/^assets\//, ''));
    }
  }
  const skrip = `(function(p){try{var m=!!localStorage.getItem('madad_session'),r=(location.hash.replace(/^#\\/?/,'')||location.pathname.slice(1)).replace(/[?].*/,'').replace(/\\/$/,'');`
    + `var f=(m&&p.member[r])||p.umum[r]||(m?0:p.member[r]&&p.umum['']);(f||[]).forEach(function(x){var l=document.createElement('link');l.rel='modulepreload';l.crossOrigin='';l.href='/assets/'+x;document.head.appendChild(l)})}catch(e){}})(${JSON.stringify(peta)})`;
  return [
    ...[...inti].filter((f) => !masuk.has(f)).map((f) => ({ tag: 'link', attrs: { rel: 'modulepreload', crossorigin: '', href: `/${f}` }, injectTo: 'head' })),
    { tag: 'script', children: skrip, injectTo: 'head' },
  ];
}
