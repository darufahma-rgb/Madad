/* Talqeeh — ajakan teman untuk game Talqeeh World (server: api/_lib/game-ajak.js).
   Tautannya ?teman=<kode>#/seribu-menara. Kodenya disimpan dulu di browser, karena teman yang diajak biasanya membuat akun
   beberapa langkah kemudian, lalu dikirim ke server sekali begitu akunnya jadi.
   File ini tanpa React supaya bisa diuji langsung (scripts/game-ajak.test.mjs). */

export const KUNCI_TEMAN = 'talqeeh_teman';
const HARI = 30, KODE = /^[a-z0-9]{8}$/;
// Jawaban yang tidak akan berubah kalau dicoba lagi. Selain ini (jaringan, tabel belum ada) kodenya tetap disimpan.
const SELESAI = new Set(['tercatat', 'sudah', 'lama', 'sendiri', 'tidak_ada', 'tidak_sah']);

export const tautanAjak = (origin, kode) => `${origin}/?teman=${kode}#/seribu-menara`;
export const kodeDariAlamat = (href) => {
  try {
    const u = new URL(href);
    const k = u.searchParams.get('teman') || new URLSearchParams(u.hash.split('?')[1] || '').get('teman') || '';
    return KODE.test(k) ? k : '';
  } catch { return ''; }
};
export const bacaAjakan = (gudang, kini = Date.now()) => {
  try {
    const v = JSON.parse(gudang.getItem(KUNCI_TEMAN) || 'null');
    return v && KODE.test(v.kode) && kini - (v.at || 0) < HARI * 86400e3 ? v.kode : '';
  } catch { return ''; }
};
export const simpanAjakan = (gudang, href, kini = Date.now()) => {
  const kode = kodeDariAlamat(href);
  try { if (kode && bacaAjakan(gudang, kini) !== kode) gudang.setItem(KUNCI_TEMAN, JSON.stringify({ kode, at: kini })); } catch { /* penyimpanan dilarang */ }
};
/* Dipanggil sekali akunnya sudah masuk. panggil(body): jawaban server, atau null kalau jaringannya gagal. */
export const kirimAjakan = async (gudang, panggil) => {
  const ajakan = bacaAjakan(gudang);
  if (!ajakan) return null;
  const r = await panggil({ op: 'datang', ajakan });
  if (SELESAI.has(r?.status)) { try { gudang.removeItem(KUNCI_TEMAN); } catch { /* biarkan */ } }
  return r;
};
/* Jawaban untuk game yang meminta tautannya (pesan 'ajak'). */
export const kabarAjak = (r, origin) => (r?.ok && KODE.test(r.kode) ? { status: 'ok', link: tautanAjak(origin, r.kode), jumlah: r.jumlah || 0 } : { status: 'gagal' });

/* Permintaan ke server, dipakai halaman game dan app.jsx. */
export const panggilAjak = async (body) => {
  try {
    const r = await window.authFetch('/api/login?action=game-ajak', { method: 'POST', body: JSON.stringify(body) });
    return await r.json();
  } catch { return null; }
};
