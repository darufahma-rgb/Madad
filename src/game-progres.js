/* Talqeeh — progres game Talqeeh World ikut akun (server: api/_lib/game-save.js, halaman: src/progres-akun.jsx).
   Game-nya sendiri tidak tahu apa-apa soal akun: ia membaca simpanannya sekali saat dibuka, lalu terus menulis ke
   localStorage. Jadi isi simpanan hanya boleh diganti dari sini selama game-nya TIDAK terpasang (lihat `boleh`).
   Talkhis yang dipasang di game tidak ikut: isinya bisa hasil beli, dan tetap di perangkat.
   File ini tanpa React dan tanpa DOM supaya bisa diuji langsung (scripts/game-progres.test.mjs). */

export const KUNCI = 'haromi-pekan';         // milik game
export const KUNCI_AWAN = 'haromi-awan';     // { kode, rev, jejak, kirim }: simpanan di perangkat ini milik siapa dan sudah sampai mana
export const KUNCI_TITIP = 'haromi-titip';   // progres akun lain yang belum sempat naik, dikembalikan saat pemiliknya masuk lagi

// Pilihan yang cocoknya per perangkat (suara, kamera, tampilan, sumber soal), jadi tidak dikirim dan tidak ditimpa.
const PERANGKAT = ['mute', 'musik', 'zum', 'kota', 'musim', 'rupa', 'sumber'];
const objek = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const angka = (v) => (Number.isFinite(+v) ? +v : 0);
const pisah = (data, punyaPerangkat) => Object.fromEntries(Object.entries(objek(data)).filter(([k]) => PERANGKAT.includes(k) === punyaPerangkat));
export const isiAwan = (data) => pisah(data, false);

/* Sidik isi simpanan. Kuncinya diurutkan dulu, karena database mengembalikan urutan kunci yang berbeda. */
const urut = (v) => (Array.isArray(v) ? `[${v.map(urut).join()}]`
  : v && typeof v === 'object' ? `{${Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => `${JSON.stringify(k)}:${urut(v[k])}`).join()}}`
    : JSON.stringify(v) ?? 'null');
export const jejak = (data) => {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (const c of urut(data)) { const n = c.codePointAt(0); a = Math.imul(a ^ n, 2654435761); b = Math.imul(b ^ n, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
};

/* Total EXP sejak awal main (rumus levelnya sama dengan `butuh` di src/level.js milik game). Tidak pernah turun, jadi
   dipakai sebagai ukuran "siapa yang mainnya lebih jauh". */
export const totalExp = (data) => {
  const { l, x } = objek(data?.sosok), n = Math.max(0, angka(l) - 1);
  return 100 * n + 35 * n * (n - 1) / 2 + angka(x);
};

const terbesar = (a, b) => {
  const x = objek(a), y = objek(b);
  return Object.fromEntries([...new Set([...Object.keys(x), ...Object.keys(y)])].map(k => [k, Math.max(angka(x[k]), angka(y[k]))]));
};
const kartu = (a, b) => (Array.isArray(a) && Array.isArray(b) ? a.map((n, i) => Math.max(angka(n), angka(b[i]))) : a ?? b);
const TERBESAR = ['sem', 'bestN', 'raksasa', 'latihan', 'seen2', 'seen3', 'seenB', 'seenN', 'seenZ', 'seenNarik'];
const KOLEKSI = ['up', 'aks', 'garasi', 'oleh', 'akhir', 'jurus', 'ingat'];

/* Dua perangkat sama-sama maju tanpa saling tahu (misalnya satu HP sedang offline). Yang EXP-nya lebih banyak menentukan
   hal yang naik turun: uang, isi tas, level, dan pekan yang sedang jalan. Uang tidak dijumlah, supaya tidak jadi dua kali.
   Yang sudah didapat di perangkat satunya tidak hilang: barang, kartu belajar, sanad, akhir cerita, lencana. */
export const gabungBeda = (lokal, awan, seri = 'awan') => {
  const beda = totalExp(lokal) - totalExp(awan);
  const lokalMenang = beda > 0 || (beda === 0 && seri === 'lokal');
  const [a, b] = lokalMenang ? [lokal, awan] : [awan, lokal];
  const out = { ...b, ...a };
  for (const k of TERBESAR) if (k in out) out[k] = Math.max(angka(a[k]), angka(b[k]));
  for (const k of KOLEKSI) if (k in out) out[k] = terbesar(a[k], b[k]);
  if ('own' in out) out.own = [...new Set([a.own, b.own].flatMap(v => (Array.isArray(v) ? v : [])))];
  if ('buku' in out) { const x = objek(a.buku), y = objek(b.buku); out.buku = Object.fromEntries(Object.keys({ ...y, ...x }).map(k => [k, kartu(x[k], y[k])])); }
  if ('sanad' in out) { const x = objek(a.sanad), y = objek(b.sanad); out.sanad = Object.fromEntries(Object.keys({ ...y, ...x }).map(k => [k, x[k] && (x[k].c || !y[k]?.c) ? x[k] : y[k] ?? x[k]])); }  // yang ada contoh buatan pemainnya didahulukan
  if ('nama' in out) { const x = objek(a.nama), y = objek(b.nama); out.nama = Object.fromEntries(Object.keys({ ...y, ...x }).map(k => [k, x[k] || y[k] || ''])); }
  if (a.sosok || b.sosok) { const x = objek(a.sosok), y = objek(b.sosok); 
    out.sosok = { ...(a.sosok ? x : y), st: terbesar(x.st, y.st), m: terbesar(x.m, y.m), lc: terbesar(x.lc, y.lc) };
    if (x.hd || y.hd) out.sosok.hd = { ...objek(y.hd), ...objek(x.hd), b: terbesar(x.hd?.b, y.hd?.b) };   // bab cerita yang sudah tamat, per tipe Masisir
    if (x.pp || y.pp) out.sosok.pp = terbesar(x.pp, y.pp);   // stempel acara PPMI
    if (x.tf || y.tf) { const p = objek(x.tf), q = objek(y.tf); out.sosok.tf = Object.fromEntries(Object.keys({ ...q, ...p }).map(k => [k, terbesar(p[k], q[k])])); }   // akrabnya teman flat
  }
  return { hasil: out, lokalMenang };
};

/* Isi yang benar kalau simpanan di perangkat dan di akun dilihat bersama. Keduanya tanpa pilihan per perangkat.
   meta mengatakan simpanan di perangkat ini lanjutan dari rev berapa. */
export const tentukan = (lokal, awan, meta, seri) => {
  if (!awan?.data) return { hasil: lokal };
  if (!lokal) return { hasil: awan.data };
  // `kirim`: kiriman terakhir dari sini yang jawabannya tidak sempat diterima (aplikasinya keburu ditutup), padahal masuk.
  const lanjutan = meta?.rev === awan.rev || (!!meta?.kirim && meta.kirim === jejak(awan.data));
  if (lanjutan && totalExp(lokal) >= totalExp(awan.data)) return { hasil: lokal };  // EXP turun = simpanannya rusak atau diulang dari nol
  if (meta?.jejak && meta.jejak === jejak(lokal)) return { hasil: awan.data };      // di sini tidak ada yang baru
  return gabungBeda(lokal, awan.data, seri);
};

const GAGAL_TETAP = new Set(['unavailable', 'no_member', 'akun_lain', 'tidak_sah']);

/* Akun lain masuk di browser ini (src/auth.jsx): simpanan yang belum bertanda dicatat milik akun sebelumnya, supaya siapkan()
   di bawah memisahkannya. Simpanannya sendiri dibiarkan, karena game-nya bisa sedang terbuka dan masih menulis di tab lain. */
export const tandaiPemilik = (gudang, kode) => {
  if (gudang.getItem(KUNCI) === null || gudang.getItem(KUNCI_AWAN) !== null) return;
  try { gudang.setItem(KUNCI_AWAN, JSON.stringify({ kode, rev: 0, jejak: null, kirim: null })); }
  catch { gudang.removeItem(KUNCI); }   // penyimpanan penuh: lebih baik hilang daripada masuk ke akun lain
};

/* Penghubung satu akun dengan simpanan di perangkat ini.
   gudang: localStorage. panggil(body): Promise berisi jawaban server, atau null kalau jaringannya gagal.
   boleh(): true kalau game tidak terpasang, jadi simpanannya aman ditulis.
   kabar(status): 'memuat' | 'tersimpan' | 'tertunda' (jaringan) | 'lokal' (akun ini tidak bisa menyimpan). */
export const buatAwan = ({ kode, gudang, panggil, boleh = () => true, kabar = () => {}, kini = Date.now }) => {
  let awan = null, diambil = 0, basi = false, siap = false, mati = false, seri = 'awan', jalan = null, lagi = null;

  const ambil = (kunci) => { try { const v = JSON.parse(gudang.getItem(kunci)); return v && typeof v === 'object' && !Array.isArray(v) ? v : null; } catch { return null; } };
  const taruh = (kunci, v) => { try { gudang.setItem(kunci, JSON.stringify(v)); return true; } catch { return false; } };
  const meta = () => { const m = ambil(KUNCI_AWAN); return m?.kode === kode ? m : null; };
  const catat = (m) => taruh(KUNCI_AWAN, { rev: 0, jejak: null, kirim: null, ...m, kode });

  /* Simpanan di perangkat ini milik akun lain (pemiliknya sudah keluar)? Jangan ikut masuk ke akun ini. */
  const siapkan = () => {
    const m = ambil(KUNCI_AWAN), titip = ambil(KUNCI_TITIP);
    const milikLain = !!m?.kode && m.kode !== kode, adaTitipan = titip?.kode === kode;
    if ((milikLain || adaTitipan) && !boleh()) return false;   // simpanannya perlu diganti, tapi game-nya sedang terpasang
    if (milikLain) {
      const lokal = ambil(KUNCI);
      if (lokal && jejak(isiAwan(lokal)) !== m.jejak) taruh(KUNCI_TITIP, { kode: m.kode, data: lokal, meta: m });
      gudang.removeItem(KUNCI);
      gudang.removeItem(KUNCI_AWAN);
    }
    if (adaTitipan) {
      const ada = ambil(KUNCI);
      if (ada) taruh(KUNCI, { ...gabungBeda(isiAwan(ada), isiAwan(titip.data), 'lokal').hasil, ...pisah(ada, true) });
      else if (taruh(KUNCI, titip.data)) catat(titip.meta);
      if (ambil(KUNCI_TITIP)?.kode === kode) gudang.removeItem(KUNCI_TITIP);   // bisa sudah berganti jadi titipan akun yang barusan keluar
    }
    if (!meta()) catat({});
    return siap = true;
  };

  const gagal = (r) => {
    if (GAGAL_TETAP.has(r?.status)) mati = true;
    kabar(mati ? 'lokal' : 'tertunda');
    return { ok: false };
  };

  // Satu putaran: ambil kalau perlu, gabung, tulis ke perangkat kalau boleh, kirim kalau diminta.
  const putaran = async (kirim) => {
    if (mati) return { ok: false };
    if (!siap && !siapkan()) return { ok: false };
    if (!awan || basi) {
      const r = await panggil({ op: 'get', kode });
      if (!r?.ok) return gagal(r);
      awan = { rev: r.rev, data: r.data }; diambil = kini(); basi = false;
    }
    for (let i = 0; i < 4; i++) {
      const penuh = ambil(KUNCI), lokal = penuh && isiAwan(penuh), m = meta();
      const { hasil, lokalMenang } = tentukan(lokal, awan, m, seri);
      if (!hasil) { kabar('tersimpan'); return { ok: true }; }
      const jHasil = jejak(hasil), jAwan = awan.data ? jejak(awan.data) : null;
      let jLokal = lokal ? jejak(lokal) : null;
      if (jLokal !== jHasil && boleh() && taruh(KUNCI, { ...hasil, ...pisah(penuh, true) })) { jLokal = jHasil; catat({ rev: awan.rev }); }
      const sama = jLokal === jHasil;
      // Game sedang dimainkan dengan simpanan yang sudah tertinggal dari akunnya. `bersih`: tidak ada permainan baru yang hilang kalau dimuat ulang.
      const sisa = { tertinggal: !sama, bersih: !!m?.jejak && m.jejak === jLokal };
      if (jHasil === jAwan) { if (sama) catat({ rev: awan.rev, jejak: jHasil }); kabar('tersimpan'); return { ok: true, ...sisa }; }
      if (!kirim) return { ok: true, ...sisa };
      if (lokalMenang) seri = 'lokal';
      if (sama) catat({ ...meta(), kirim: jHasil });
      const r = await panggil({ op: 'put', kode, rev: awan.rev, data: hasil });
      if (r?.ok) {
        awan = { rev: r.rev, data: hasil };
        if (sama) catat({ rev: r.rev, jejak: jHasil });
        kabar('tersimpan');
        return { ok: true, ...sisa };
      }
      if (r?.status !== 'beda') return gagal(r);
      awan = { rev: r.rev, data: r.data }; diambil = kini();   // perangkat lain lebih dulu: gabung dengan yang terbaru, kirim lagi
    }
    return gagal(null);
  };

  /* Satu permintaan dalam satu waktu. Kalau sedang tidak sibuk, putaran langsung jalan sampai panggilan jaringan pertamanya
     tanpa menunggu apa pun, supaya kiriman saat aplikasi ditutup sempat berangkat. */
  const mulai = (kirim) => {
    if (jalan) {
      lagi = { kirim: kirim || !!lagi?.kirim, janji: lagi?.janji || jalan.then(() => { const n = lagi; lagi = null; return mulai(n.kirim); }) };
      return lagi.janji;
    }
    const p = putaran(kirim).catch(() => gagal(null)).then((r) => { if (jalan === p) jalan = null; return r; });
    jalan = p;
    return p;
  };

  return {
    ambil: () => mulai(false),
    simpan: () => mulai(true),
    // Isi akun mungkin sudah berubah dari perangkat lain: ambil lagi pada putaran berikutnya.
    segarkan: (umur = 0) => { if (awan && kini() - diambil >= umur) basi = true; },
    adaLokal: () => !!ambil(KUNCI),
  };
};
