import React, { useState, useRef, useLayoutEffect, useEffect } from 'react';
import { HEIRS, HEIR_BY_ID, fracText, daftar } from '../mawaris-engine.js';
import { HeirSprite, HeirSpriteStyles, heirColor } from '../components/heir-sprites.jsx';
import { ShareCoins } from '../components/share-coins.jsx';
import { mawarisTalkhis, mawarisTalkhisText } from '../mawaris-talkhis.js';
import { downloadMawarisJpg, printMawaris } from '../mawaris-export.js';
import { t } from '../i18n.js';
import { txWaris } from '../i18n/mawaris.js';
/* Talqeeh — Majelis Waris: belajar mawaris lewat karakter, bukan diagram.
   Susun keluarga yang ditinggalkan → terlihat siapa yang mahjub, siapa mendapat berapa, dan kenapa.
   Semua hitungan dari mesin rumus (src/mawaris-engine.js, mazhab Syafi'i), bukan AI.
   Dua mode: Jelajah (hasil langsung terlihat) dan Tebak dulu (jawab dulu, baru dibuka). */

const GROUP_COLORS = {
  'Pasangan':  { robe: '#c9a86a', dark: '#8a6d33', chip: 'border-gold-500/40 bg-gold-500/10', bar: '#c9a86a' },
  'Keturunan': { robe: '#34d399', dark: '#0f766e', chip: 'border-emerald-500/40 bg-emerald-500/10', bar: '#34d399' },
  'Orang tua': { robe: '#60a5fa', dark: '#1d4ed8', chip: 'border-sky-400/40 bg-sky-400/10', bar: '#60a5fa' },
  'Saudara':   { robe: '#a78bfa', dark: '#6d28d9', chip: 'border-violet-400/40 bg-violet-400/10', bar: '#a78bfa' },
  'Kerabat':   { robe: '#94a3b8', dark: '#475569', chip: 'border-slate-400/40 bg-slate-400/10', bar: '#94a3b8' },
};
// Nama kelompok untuk ditampilkan; kuncinya tetap nama kelompok dari mesin.
const GROUP_LABEL = { 'Pasangan': t('Pasangan'), 'Keturunan': t('Keturunan'), 'Orang tua': t('Orang tua'), 'Saudara': t('grup|Saudara'), 'Kerabat': t('Kerabat') };
// Karakter digambar di components/heir-sprites.jsx; di sini cukup dipanggil dengan kelompoknya.
const PixelHeir = ({ id, size = 64, dim = false, bob = false }) => <HeirSprite id={id} size={size} dim={dim} bob={bob}/>;

const PixelGrave = () => (
  <svg viewBox="0 0 16 14" width="64" height="56" shapeRendering="crispEdges" aria-hidden="true" style={{ imageRendering: 'pixelated' }}>
    <rect x="1" y="11" width="14" height="2" fill="#3f3a2d"/><rect x="2" y="9" width="12" height="2" fill="#57503c"/>
    <rect x="6" y="2" width="4" height="8" fill="#d6d3d1"/><rect x="7" y="1" width="2" height="1" fill="#d6d3d1"/>
    <rect x="7" y="4" width="2" height="1" fill="#78716c"/><rect x="7" y="6" width="2" height="1" fill="#78716c"/>
  </svg>
);

const LEVELS = [
  [1, t('level|Dasar')], [2, t('Siapa terhalang (hajb)')], [3, t('Penerima sisa (\'ashabah)')], [4, t('Harta kurang (\'aul) & kasus khusus')], [5, t('Kakek bersama saudara')],
];
// Tiap kasus mengandaikan: hanya ahli waris ini yang ada, tidak ada penghalang waris, dan harta sudah bersih.
/* estate = harta bersih contoh (rupiah) yang ikut terisi saat kasus dibuka. Delapan kasus bertanda * adalah kasus
   acuan dari dokumen logika hukum Talqeeh; jawabannya dikunci di scripts/mawaris.test.mjs sampai nominalnya. */
const PRESETS = [
  { level: 1, name: t('Istri, anak laki-laki, anak perempuan'), deceased: 'm', estate: 120e6, heirs: { wife: 1, son: 1, daughter: 1 } },            // *1
  { level: 1, name: t('Istri dan tiga anak laki-laki (tashih)'), deceased: 'm', estate: 240e6, heirs: { wife: 1, son: 3 } },                         // *5
  { level: 1, name: t('Istri, ayah, ibu, dan dua anak'), deceased: 'm', estate: 144e6, heirs: { wife: 1, father: 1, mother: 1, son: 1, daughter: 1 } }, // *2
  { level: 1, name: t('Suami dan anak laki-laki'), deceased: 'f', estate: 80e6, heirs: { husband: 1, son: 1 } },
  { level: 1, name: t('Ayah, ibu, anak perempuan'), deceased: 'm', estate: 96e6, heirs: { wife: 1, father: 1, mother: 1, daughter: 1 } },
  { level: 2, name: t('Saudara terhalang ayah dan anak'), deceased: 'm', estate: 120e6, heirs: { father: 1, son: 1, fullBrother: 1 } },             // *3
  { level: 2, name: t('Siapa menghalangi siapa'), deceased: 'm', estate: 240e6, heirs: { wife: 1, son: 1, father: 1, grandfather: 1, fullBrother: 1, matBrother: 1, fullUncle: 1 } },
  { level: 2, name: t('Cucu perempuan terhalang'), deceased: 'm', estate: 90e6, heirs: { daughter: 2, sonDaughter: 1, fullBrother: 1 } },
  { level: 2, name: t('Dua nenek'), deceased: 'm', estate: 120e6, heirs: { grandmotherM: 1, grandmotherP: 1, daughter: 1, patBrother: 1 } },
  { level: 2, name: t('Ibu turun karena dua saudara'), deceased: 'm', estate: 60e6, heirs: { mother: 1, father: 1, fullBrother: 2 } },
  { level: 3, name: t('Anak pr, cucu pr, saudari kandung'), deceased: 'm', estate: 120e6, heirs: { daughter: 1, sonDaughter: 1, fullSister: 1 } },  // *4
  { level: 3, name: t('Cucu laki-laki penyelamat'), deceased: 'm', estate: 90e6, heirs: { daughter: 2, sonDaughter: 1, sonSon: 1 } },
  { level: 3, name: t('Tiga macam saudari'), deceased: 'm', estate: 60e6, heirs: { fullSister: 1, patSister: 1, matSister: 1, fullUncle: 1 } },
  { level: 3, name: t('Sisa tanpa \'ashabah'), deceased: 'm', estate: 80e6, heirs: { mother: 1, daughter: 1 } },
  { level: 4, name: t('Umariyyatain: istri, ayah, ibu'), deceased: 'm', estate: 120e6, heirs: { wife: 1, father: 1, mother: 1 } },                  // *7
  { level: 4, name: t('Umariyyatain: suami, ayah, ibu'), deceased: 'f', estate: 120e6, heirs: { husband: 1, mother: 1, father: 1 } },
  { level: 4, name: t('\'Aul 6 ke 7'), deceased: 'f', estate: 70e6, heirs: { husband: 1, fullSister: 2 } },                                         // *6
  { level: 4, name: t('\'Aul 12 ke 15'), deceased: 'f', estate: 150e6, heirs: { husband: 1, father: 1, mother: 1, daughter: 2 } },                  // *8
  { level: 4, name: t('Mubahalah (\'aul 6 ke 8)'), deceased: 'f', estate: 80e6, heirs: { husband: 1, mother: 1, fullSister: 1 } },
  { level: 4, name: t('Minbariyyah (\'aul 24 ke 27)'), deceased: 'm', estate: 270e6, heirs: { wife: 1, daughter: 2, father: 1, mother: 1 } },
  { level: 4, name: t('Musytarakah'), deceased: 'f', estate: 180e6, heirs: { husband: 1, mother: 1, matBrother: 2, fullBrother: 1 } },                 // MW-001
  { level: 4, name: t('Dinariyyah Kubra (tashih 600)'), deceased: 'm', estate: 600e6, heirs: { wife: 1, mother: 1, daughter: 2, fullBrother: 12, fullSister: 1 } }, // MW-004
  { level: 5, name: t('Kakek dan satu saudara'), deceased: 'm', estate: 100e6, heirs: { grandfather: 1, fullBrother: 1 } },
  { level: 5, name: t('Kakek dan tiga saudara'), deceased: 'm', estate: 90e6, heirs: { grandfather: 1, fullBrother: 3 } },
  { level: 5, name: t('Kharqa\''), deceased: 'm', estate: 90e6, heirs: { mother: 1, grandfather: 1, fullSister: 1 } },
  { level: 5, name: t('Akdariyyah'), deceased: 'f', estate: 270e6, heirs: { husband: 1, mother: 1, grandfather: 1, fullSister: 1 } },
  { level: 5, name: t('Mu\'addah (\'Asyriyyah)'), deceased: 'm', estate: 100e6, heirs: { grandfather: 1, fullSister: 1, patBrother: 1 } },
  { level: 5, name: t('Mukhtasarah Zaid'), deceased: 'm', estate: 540e6, heirs: { mother: 1, grandfather: 1, fullSister: 1, patBrother: 1, patSister: 1 } },
  { level: 5, name: t('Malikiyyah (cara Syafi\'i)'), deceased: 'f', estate: 120e6, heirs: { husband: 1, mother: 1, grandfather: 1, matBrother: 2, patBrother: 1 } }, // MW-006
];

const GUESS_OPTIONS = ['Mahjub', '1/2', '1/4', '1/8', '2/3', '1/3', '1/6', '\'Ashabah', '1/6 + sisa', '1/3 sisa', 'Berbagi 1/3', 'Muqasamah'];
// Jawaban benar untuk satu baris hasil, dalam pilihan di atas.
const answerOf = (row) => row.status === 'mahjub' ? 'Mahjub' : /^'Ashabah/.test(row.shareLabel) ? '\'Ashabah' : row.shareLabel;

const CURRENCIES = [['Rp', t('Rupiah')], ['LE ', t('Pound Mesir')], ['$', t('Dolar')], ['', t('Tanpa satuan')]];
const ribuan = (digits) => (digits ? Number(digits).toLocaleString('id-ID') : '');
// Nama pendek untuk panggung; dua nenek tetap dibedakan.
const shortName = (h) => h.id === 'grandmotherM' ? 'Nenek dari ibu' : h.id === 'grandmotherP' ? 'Nenek dari ayah' : h.label.replace(/ \(.*\)/, '');
// Nama untuk ditampilkan (sudah diterjemahkan). shortName tetap Indonesia untuk logika.
const heirName = (h) => t(shortName(h));
const heirLabel = (h) => t(h.label);
const daftarT = (xs) => (xs.length <= 2 ? xs.join(` ${t('kata|dan')} `) : `${xs.slice(0, -1).join(', ')}, ${t('kata|dan')} ${xs[xs.length - 1]}`);

// Arti status tiap ahli waris dalam bahasa sehari-hari, tampil di atas alasan fikihnya.
const STATUS_PLAIN = {
  fard: t('Shahibul fardh: bagiannya sudah ditentukan nash.'),
  asabah: t('\'Ashabah: mengambil sisa (al-baqi) setelah ashabul furudh.'),
  'fard+asabah': t('Fardhan lalu ta\'shiban: bagian pasti dulu, kemudian sisanya.'),
  mahjub: '',
  habis: t('\'Ashabah, tetapi furudh sudah menghabiskan tirkah (istighraq), jadi tidak ada sisa.'),
};

// Label untuk orang awam: istilah Arabnya tetap ada, artinya ditaruh di depan.
const plainLabel = (label) => (/^'Ashabah/.test(label) ? t('Sisa ({label})', { label: label.replace(/^'A/, "'a") }) : label === 'Mahjub' ? t('Terhalang (mahjub)') : label === '-' ? t('Tidak dapat') : OPTION_LABEL[label] || label);
const OPTION_LABEL = { Mahjub: t('Terhalang (mahjub)'), "'Ashabah": t("Sisa ('ashabah)"), '1/6 + sisa': t('1/6 + sisa'), '1/3 sisa': t('1/3 dari sisa'), 'Berbagi 1/3': t('Ikut berbagi 1/3'), Muqasamah: t('Muqasamah (berbagi dengan saudara)') };
const statusPlain = (r) => /bil ghair/.test(r.shareLabel) ? t('\'Ashabah bil ghair: di-ta\'shib oleh saudara laki-lakinya, lidz-dzakari mitslu hazhzhil untsayain (laki-laki dua bagian, perempuan satu).')
  : /ma'al ghair/.test(r.shareLabel) ? t('\'Ashabah ma\'al ghair: mengambil sisa karena ada far\' warits muannats (anak atau cucu perempuan).')
  : STATUS_PLAIN[r.status];
const persen = (f) => ((f.n / f.d) * 100).toLocaleString('id-ID', { maximumFractionDigits: 2 }) + '%';

// Istilah yang muncul di hasil, dijelaskan sependek mungkin. Bisa dibaca sebelum menghitung.
const GLOSSARY = [
  ['Tirkah', 'التَّرِكة', t('Seluruh harta yang ditinggalkan mayit, sebelum dipotong biaya jenazah, utang, dan wasiat.')],
  ['Ashabul furudh', 'أصحاب الفروض', t('Ahli waris dengan bagian pasti. Pecahannya hanya enam: nishf (1/2), rubu\' (1/4), tsumun (1/8), tsulutsan (2/3), tsuluts (1/3), dan sudus (1/6).')],
  ['Far\' warits', 'الفرع الوارث', t('Keturunan mayit yang mewarisi: anak laki-laki, anak perempuan, dan keturunan lewat anak laki-laki. Kehadirannya mengubah bagian suami, istri, ayah, dan ibu.')],
  ['\'Ashabah binafsih', 'العصبة بالنفس', t('Laki-laki penerima sisa. Kalau tidak ada bagian pasti, ia mengambil semuanya; kalau sisa habis, ia tidak mendapat apa-apa.')],
  ['\'Ashabah bil ghair', 'العصبة بالغير', t('Perempuan yang ikut menjadi penerima sisa karena ada saudara laki-lakinya yang sederajat (mu\'ashshib). Lidz-dzakari mitslu hazhzhil untsayain.')],
  ['\'Ashabah ma\'al ghair', 'العصبة مع الغير', t('Saudari yang menjadi penerima sisa karena mayit punya anak atau cucu perempuan.')],
  ['Hajb hirman', 'حجب الحرمان', t('Terhalang total (mahjub): tidak mendapat warisan karena ada kerabat yang lebih dekat. Contoh: saudara terhalang oleh anak laki-laki.')],
  ['Hajb nuqshan', 'حجب النقصان', t('Bagiannya turun karena hadirnya ahli waris lain. Contoh: istri turun dari 1/4 ke 1/8 karena ada far\' warits.')],
  ['Ashlul mas\'alah', 'أصل المسألة', t('Angka pembagi bersama. Harta dibayangkan sebagai sekian keping (saham) yang sama besar supaya semua pecahan bisa dihitung bulat.')],
  ['Tashih', 'تصحيح المسألة', t('Memecah saham jadi lebih kecil supaya tiap orang mendapat jumlah saham yang bulat. Nilai harta tidak berubah.')],
  ['\'Aul', 'العَول', t('Jumlah bagian pasti melebihi harta. Asal masalah dinaikkan, sehingga bagian semua orang berkurang sebanding.')],
  ['Muqasamah', 'المقاسمة', t('Kakek berbagi dengan saudara kandung atau seayah, dihitung seperti seorang saudara laki-laki. Dipakai selama itu al-ahazhzh (paling menguntungkan) bagi kakek.')],
  ['Munasakhat', 'المناسخات', t('Satu atau beberapa ahli waris wafat berurutan sebelum harta dibagi. Tiap kematian dihitung sendiri: seluruh hak orang yang wafat dari kasus-kasus sebelumnya menjadi peninggalannya.')],
  ['Radd', 'الرَّد', t('Kebalikan \'aul: masih ada sisa tetapi tidak ada penerima sisa, jadi sisa dikembalikan kepada penerima bagian pasti selain suami/istri.')],
];

// Pesan saat hitungan ditolak: belum punya token, sesi habis, atau gangguan.
const TokenProblem = ({ problem, cost }) => {
  if (!problem) return null;
  const noTokens = problem.status === 'no_tokens' || problem.status === 'no_member' || problem.status === 'trial_used';
  return (
    <div className="mt-3 rounded-xl border border-amber-400/40 bg-amber-400/10 px-3 py-2.5" data-problem={problem.status}>
      <div className="text-xs text-ink leading-relaxed">
        {problem.status === 'no_tokens' ? t('Tokenmu tidak cukup. Sisa {balance} token, butuh {cost}.', { balance: (problem.balance || 0).toLocaleString('id-ID'), cost: problem.cost || cost })
          : problem.status === 'trial_used' ? t('Coba gratismu sudah terpakai. Token gratis hanya berlaku untuk satu hitungan. Beli token untuk melanjutkan.')
          : problem.status === 'no_member' ? t('Akunmu belum aktif untuk memakai fitur ini.')
          : problem.status === 'unauthenticated' ? t('Sesi login-mu habis. Muat ulang halaman, lalu masuk lagi.')
          : problem.status === 'unavailable' ? t('Hitungan belum bisa dipakai sekarang. Tokenmu tidak dipotong. Coba lagi sebentar.')
          : t('Ada gangguan. Tokenmu tidak dipotong. Cek koneksimu, lalu coba lagi.')}
      </div>
      {noTokens && <button onClick={() => navigate('/gabung')} className="btn btn-primary px-4 py-2 text-xs mt-2.5">{t('Beli token')}</button>}
    </div>
  );
};

/* Talkhisan gaya Azhar dari hasil hitungan: tabel الورثة | الفروض | السهام, ta'lil, dan hisab — bisa diunduh JPG, dicetak/PDF,
   atau disalin. Dibuat dari hasil rumus, bukan AI, jadi tidak memakai token. */
const MawarisTalkhisPanel = ({ result, deceased }) => {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState('');
  const [copied, setCopied] = useState(false);
  const tk = mawarisTalkhis(result, { deceased });
  if (!tk) return null;
  const run = async (kind) => {
    setBusy(kind);
    try { kind === 'jpg' ? await downloadMawarisJpg(tk) : await printMawaris(tk); } catch {}
    setBusy('');
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(mawarisTalkhisText(tk)); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch {}
  };
  const arFont = { fontFamily: '"Noto Naskh Arabic", "Amiri", serif' };
  return (
    <div className="mt-5 rounded-xl border border-gold-500/40 bg-gold-500/[0.06] px-3 py-3" data-mawaris-talkhis>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-sm font-semibold text-ink">{t('Talkhisan gaya Azhar')}</div>
          <div className="text-[11px] text-ink-muted">{t("Tabel الورثة · الفروض · السهام dan ta'lil berbahasa Arab, siap dicatat atau dicetak. Tanpa token.")}</div>
        </div>
        <button onClick={() => setOpen(v => !v)} className="btn btn-primary px-3.5 py-1.5 text-xs" data-mawaris-talkhis-open>{open ? t('Tutup') : t('Buat talkhisan')}</button>
      </div>
      {open && (
        <div className="mt-3">
          <div dir="rtl" lang="ar" className="rounded-lg bg-[#fbf7ee] text-[#1d1a14] p-4" style={arFont}>
            <div className="text-lg font-bold mb-3 leading-relaxed">{tk.title}</div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-[15px]">
                <thead><tr>{tk.columns.map(c => <th key={c} className="border border-[#b89a5c] bg-[#efe3c6] px-2 py-1.5 font-bold">{c}</th>)}</tr></thead>
                <tbody>
                  {tk.rows.map(r => (
                    <tr key={r.id} className={r.mahjub ? 'text-[#a14a4a]' : ''}>
                      <td className="border border-[#b89a5c] px-2 py-1.5 font-bold text-center">{r.waris}</td>
                      <td className="border border-[#b89a5c] px-2 py-1.5 text-center">{r.fard}</td>
                      {r.cells.map((c, i) => <td key={i} className="border border-[#b89a5c] px-2 py-1.5 text-center">{c}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-3 font-bold text-[#7a5a1e]">التعليل:</div>
            <ul className="mt-1 space-y-1 text-[15px] leading-relaxed">{tk.taklil.map((x, i) => <li key={i}>- {x}</li>)}</ul>
            {tk.perHead.length > 0 && <ul className="mt-2 space-y-1 text-[15px] leading-relaxed">{tk.perHead.map((x, i) => <li key={i}>- {x}</li>)}</ul>}
            <div className="mt-3 font-bold text-[#2b5e43]">{tk.hisab}</div>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button onClick={() => run('jpg')} disabled={!!busy} className="btn btn-primary px-3.5 py-1.5 text-xs disabled:opacity-50" data-mawaris-jpg>{busy === 'jpg' ? t('Membuat gambar…') : t('Unduh JPG')}</button>
            <button onClick={() => run('pdf')} disabled={!!busy} className="btn btn-ghost px-3.5 py-1.5 text-xs disabled:opacity-50">{busy === 'pdf' ? t('Menyiapkan…') : t('Cetak / simpan PDF')}</button>
            <button onClick={copy} className="btn btn-ghost px-3.5 py-1.5 text-xs">{copied ? t('✓ Tersalin') : t('Salin teks')}</button>
          </div>
        </div>
      )}
    </div>
  );
};

const MawarisPage = () => {
  const [deceased, setDeceased] = useState(PRESETS[0].deceased);
  const [heirs, setHeirs] = useState(PRESETS[0].heirs);
  const [mode, setMode] = useState('jelajah');
  const [money, setMoney] = useState({ tirkah: String(PRESETS[0].estate || ''), jenazah: '', utang: '', wasiat: '' });
  const [cur, setCur] = useState('Rp');
  // Barang peninggalan (rumah, tanah, kendaraan, emas…). Tiap barang wajib punya nilai supaya bisa dihitung.
  const [items, setItems] = useState([]);
  const setItem = (id, patch) => setItems(list => list.map(it => (it.id === id ? { ...it, ...patch } : it)));
  // Nominal per orang bisa pecahan; tampil paling banyak dua angka di belakang koma.
  const rupiah = (n) => cur + n.toLocaleString('id-ID', { maximumFractionDigits: 2 });
  const [sisa, setSisa] = useState('radd');
  const [level, setLevel] = useState(1);
  const stageRef = useRef(null);
  const [links, setLinks] = useState([]);
  const [focus, setFocus] = useState(null);
  const [guesses, setGuesses] = useState({});
  const [checked, setChecked] = useState(false);
  const [openGroup, setOpenGroup] = useState('Keturunan');

  /* Hitungan berbayar token: dijalankan di server (api/_lib/mawaris.js) dan memotong token per hitungan. Hasil
     disimpan per susunan selama halaman terbuka, jadi membuka lagi susunan yang sama tidak dipotong dua kali. */
  const auth = useAuth();
  const [cache, setCache] = useState({});
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState(null); // { status, cost, balance }
  const tokenCfg = window.useTokens?.();
  const [cost, setCost] = useState(300);
  useEffect(() => { if (tokenCfg?.mawaris) setCost(tokenCfg.mawaris); }, [tokenCfg?.mawaris]);
  const [trialNote, setTrialNote] = useState(false);
  /* Munasakhat bertingkat: beberapa ahli waris wafat berurutan sebelum harta dibagi. `chain.ledger` adalah daftar
     pemegang hak sampai kasus sebelumnya; kasus yang sedang dibuka menambah atau menggabung ke daftar itu.
     Keterangan lama: kasus pertama disimpan di `chain`, lalu halaman dipakai
     untuk kasus kedua (ahli waris orang yang wafat itu) dengan bagiannya sebagai harta. `same` = orang yang sama di
     dua kasus, dipilih pengguna (mis. saudara yang juga anak pewaris pertama). */
  const [chain, setChain] = useState(null);
  const [same, setSame] = useState({});
  const [names, setNames] = useState({}); // nama orang yang diketik pengguna, per kunci pemegang hak
  const keyOf = (rule) => JSON.stringify([deceased, rule, HEIRS.map(h => heirs[h.id] || 0)]);
  const result = cache[keyOf(sisa)] || null;
  const reveal = !!result && (mode === 'jelajah' || checked);
  const openLogin = () => {
    try { sessionStorage.setItem('talqeeh_return_to', JSON.stringify({ path: '/mawaris', at: Date.now() })); } catch {}
    window.dispatchEvent(new CustomEvent('talqeeh:open-login', { detail: { keepPlan: false } }));
  };
  // Mengembalikan true kalau hasil sudah tersedia.
  const calc = async () => {
    if (result) return true;
    if (auth?.authStatus !== 'member') { openLogin(); return false; }
    setBusy(true); setProblem(null);
    try {
      const r = await window.authFetch('/api/login?action=mawaris', { method: 'POST', body: JSON.stringify({ deceased, heirs, sisa }) });
      const d = await r.json().catch(() => null);
      if (d?.cost) setCost(d.cost);
      if (d?.ok && d.result) {
        setCache(c => ({ ...c, [keyOf(sisa)]: d.result, ...(d.alt ? { [keyOf(sisa === 'radd' ? 'baitulmal' : 'radd')]: d.alt } : {}) }));
        window.refreshAiStatus?.();
        if (d.trial) setTrialNote(true);
        return true;
      }
      setProblem({ status: d?.status || (r.status === 401 ? 'unauthenticated' : 'error'), cost: d?.cost, balance: d?.balance });
    } catch { setProblem({ status: 'error' }); }
    finally { setBusy(false); }
    return false;
  };
  const resetGuess = () => { setGuesses({}); setChecked(false); };

  const setCount = (id, n) => {
    const max = HEIR_BY_ID[id].max;
    setHeirs(prev => ({ ...prev, [id]: Math.max(0, Math.min(max, n)) }));
    resetGuess();
  };
  // Membuka contoh kasus ikut mengisi harta contohnya (barang dan potongan dikosongkan) supaya nominalnya langsung terlihat.
  const load = (p) => {
    setChain(null); setSame({}); setNames({});
    setDeceased(p.deceased); setHeirs(p.heirs); resetGuess();
    if (p.estate) { setMoney({ tirkah: String(p.estate), jenazah: '', utang: '', wasiat: '' }); setItems([]); setCur('Rp'); }
  };
  const holderLabel = (id, n) => `${heirName(HEIR_BY_ID[id])} (${t('kasus {n}', { n })})`;
  const openCase = (label, amount, gender) => {
    setSame({}); setDeceased(gender); setHeirs({}); resetGuess();
    setMoney({ tirkah: String(Math.round(amount)), jenazah: '', utang: '', wasiat: '' }); setItems([]);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  // Kematian kedua: dimulai dari salah satu ahli waris kasus pertama.
  const startChain = (r, rowsNow, estate) => {
    const amount = (estate * r.each.n) / r.each.d;
    setChain({
      back: { deceased, heirs, money, items, cur }, estate, extra: 0, n: 2,
      current: { label: holderLabel(r.id, 1), amount },
      ledger: rowsNow.filter(x => x.total.n > 0).map(x => ({ key: `1:${x.id}`, label: holderLabel(x.id, 1), gender: HEIR_BY_ID[x.id].gender, people: x.id === r.id ? x.count - 1 : x.count, each: (estate * x.each.n) / x.each.d })).filter(x => x.people > 0),
    });
    setNames({});
    openCase(holderLabel(r.id, 1), amount, HEIR_BY_ID[r.id].gender);
  };
  /* Pemegang hak saat ini: daftar dari kasus-kasus sebelumnya ditambah hasil kasus yang sedang dibuka. Orang yang sama
     digabung bila pengguna menandainya dan jumlah orangnya satu di kedua sisi. */
  const holdersNow = (rowsNow, estate) => {
    if (!chain) return [];
    const list = chain.ledger.map(h => ({ ...h }));
    for (const x of rowsNow) {
      if (!x.total.n || !(estate > 0)) continue;
      const each = (estate * x.each.n) / x.each.d;
      const target = same[x.id] && x.count === 1 ? list.find(h => h.key === same[x.id] && h.people === 1) : null;
      if (target) { target.each += each; target.label = `${target.label} = ${heirName(HEIR_BY_ID[x.id]).toLowerCase()} (${t('kasus {n}', { n: chain.n })})`; }
      else list.push({ key: `${chain.n}:${x.id}`, label: holderLabel(x.id, chain.n), gender: HEIR_BY_ID[x.id].gender, people: x.count, each });
    }
    return list;
  };
  // Kematian berikutnya: salah satu pemegang hak wafat; seluruh haknya sampai saat ini menjadi peninggalannya.
  const nextDeath = (key, rowsNow, estate) => {
    const list = holdersNow(rowsNow, estate);
    const h = list.find(x => x.key === key);
    if (!h) return;
    const label = names[h.key] || h.label;
    setChain({
      ...chain, n: chain.n + 1, extra: chain.extra + Math.max(0, estate - chain.current.amount),
      current: { label, amount: h.each },
      ledger: list.map(x => (x.key === key ? { ...x, people: x.people - 1 } : x)).filter(x => x.people > 0),
    });
    openCase(label, h.each, h.gender);
  };
  const endChain = () => {
    if (!chain) return;
    const b = chain.back;
    setDeceased(b.deceased); setHeirs(b.heirs); setMoney(b.money); setItems(b.items); setCur(b.cur); setChain(null); setSame({}); setNames({}); resetGuess();
  };
  const switchDeceased = (g) => { setDeceased(g); setHeirs(prev => ({ ...prev, husband: 0, wife: 0 })); resetGuess(); };
  const randomCase = () => {
    const pool = PRESETS.filter(p => p.level === level);
    const others = pool.filter(p => JSON.stringify(p.heirs) !== JSON.stringify(heirs));
    load(others[Math.floor(Math.random() * others.length)]);
  };

  const rows = result?.supported ? result.rows : [];
  const present = HEIRS.filter(h => (heirs[h.id] || 0) > 0 && !(h.id === 'husband' && deceased === 'm') && !(h.id === 'wife' && deceased === 'f'));
  const rowOf = (id) => rows.find(r => r.id === id);
  /* Harta peninggalan (tirkah) tidak sama dengan harta yang dibagi: biaya jenazah, utang, lalu wasiat (paling banyak
     sepertiga dari sisanya) dikeluarkan lebih dulu. */
  const num = (v) => Number(String(v).replace(/\D/g, '')) || 0;
  const cash = num(money.tirkah);
  const itemsTotal = items.reduce((sum, it) => sum + num(it.value), 0);
  // Barang yang belum diberi nilai: nominal ditahan sampai nilainya diisi, supaya hasilnya tidak menyesatkan.
  const unvalued = items.filter(it => !num(it.value));
  const tirkah = cash + itemsTotal;
  const afterDebts = Math.max(0, tirkah - num(money.jenazah) - num(money.utang));
  const wasiatMax = Math.floor(afterDebts / 3);
  const wasiat = Math.min(num(money.wasiat), wasiatMax);
  const wasiatCapped = num(money.wasiat) > wasiatMax;
  const estateNum = unvalued.length ? 0 : Math.max(0, afterDebts - wasiat);

  // Garis dari ahli waris yang mahjub ke penghalangnya, supaya sebabnya terlihat, bukan hanya "tidak dapat".
  const blockPairs = reveal ? rows.filter(r => r.status === 'mahjub').flatMap(r => (r.blockedByAll || [r.blockedBy]).map(b => `${r.id}>${b}`)).join(',') : '';
  useLayoutEffect(() => {
    const measure = () => {
      const stage = stageRef.current;
      if (!stage || !blockPairs) { setLinks([]); return; }
      const box = stage.getBoundingClientRect();
      const mid = (id) => { const el = stage.querySelector(`[data-heir="${id}"]`); if (!el) return null; const b = el.getBoundingClientRect(); return { x: b.left - box.left + b.width / 2, y: b.top - box.top + b.height / 2 }; };
      setLinks(blockPairs.split(',').map(pair => { const [from, to] = pair.split('>'); const a = mid(from), b = mid(to); return a && b ? { key: pair, a, b } : null; }).filter(Boolean));
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [blockPairs, present.map(h => h.id).join(',')]);
  const score = checked ? rows.filter(r => guesses[r.id] === answerOf(r)).length : 0;
  const allGuessed = present.length > 0 && present.every(h => guesses[h.id]);
  const groups = [...new Set(HEIRS.map(h => h.group))];

  return (
    <div className="min-h-screen pb-24">
      <HeirSpriteStyles/>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&display=swap');`}</style>
      <div className="container-x pt-8 md:pt-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-[11px] uppercase tracking-[0.2em] text-gold-400 mb-2">Majelis Waris · Visual Mawaris</div>
            <h1 className="font-display text-3xl md:text-5xl font-semibold text-ink leading-tight">{t('Belajar mawaris,')}<br className="md:hidden"/> {t('lihat orangnya.')}</h1>
            <p className="text-sm md:text-base text-ink-muted mt-3 max-w-2xl leading-relaxed">
              {t('Susun keluarga yang ditinggalkan. Kamu langsung melihat siapa yang terhalang, siapa mendapat berapa, dan alasannya.')}
            </p>
          </div>
          <div className="flex rounded-xl border border-white/10 p-1 bg-black/20" role="tablist" aria-label={t('Mode belajar')}>
            {[['jelajah', t('Jelajah')], ['tebak', t('Tebak dulu')]].map(([id, label]) => (
              <button key={id} role="tab" aria-selected={mode === id} onClick={() => { setMode(id); resetGuess(); }}
                className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${mode === id ? 'bg-gold-500 text-black' : 'text-ink-muted hover:text-ink'}`}>
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Mazhab: parameter hitungan, bukan catatan kaki. Satu susunan keluarga bisa berbeda hasil antar mazhab. */}
        <div className="mt-5 flex flex-wrap items-center gap-2 text-xs">
          <span className="text-ink-muted">{t('Mazhab hitungan:')}</span>
          <span className="px-2.5 py-1 rounded-md border border-gold-500/50 bg-gold-500/15 text-ink font-semibold">Syafi'i</span>
          <span className="text-ink-soft">{t('Perbandingan mazhab menyusul sebagai modul tersendiri.')}</span>
        </div>

        {/* Cara pakai dan kamus istilah: gratis dibaca, supaya hasilnya nanti mudah dipahami. */}
        <div className="mt-4 grid md:grid-cols-3 gap-2">
          {[['1', t('Susun keluarganya'), t('Pilih contoh kasus per level, atau tambah sendiri siapa saja yang ditinggalkan.')],
            ['2', t('Hitung'), t('Lihat siapa yang terhalang dan bagian tiap orang. Di mode Tebak dulu, jawab dulu baru periksa.')],
            ['3', t('Baca dari atas'), t('Animasi keping saham, lalu bagian tiap orang, lalu langkah hitungannya.')]].map(([n, title, text]) => (
            <div key={n} className="flex items-start gap-2.5 rounded-xl border border-white/10 px-3 py-2.5">
              <span className="w-6 h-6 rounded-md bg-gold-500/20 border border-gold-500/40 text-gold-200 text-xs font-bold grid place-items-center flex-shrink-0">{n}</span>
              <div><div className="text-xs font-semibold text-ink">{title}</div><div className="text-[11px] text-ink-muted leading-relaxed mt-0.5">{text}</div></div>
            </div>
          ))}
        </div>
        <button onClick={() => navigate('/tutorial')} className="mt-2 w-full flex items-center gap-2.5 rounded-xl border border-gold-500/30 bg-gold-500/10 px-3 py-2.5 text-left hover:bg-gold-500/15" data-tutorial-link>
          <span className="w-7 h-7 rounded-full bg-gold-500 text-black grid place-items-center text-xs flex-shrink-0" aria-hidden="true">▶</span>
          <span className="text-xs text-ink"><b>{t('Tonton tutorial 1 menit')}</b> <span className="text-ink-muted">· {t('cara memakai Majelis Waris dari awal sampai akhir')}</span></span>
        </button>
        <details className="mt-2 rounded-xl border border-white/10 px-3 py-2.5" data-glossary>
          <summary className="text-xs font-semibold text-ink cursor-pointer">{t('Belum paham istilahnya? Buka kamus singkat')}</summary>
          <dl className="mt-2.5 grid md:grid-cols-2 gap-x-6 gap-y-2.5">
            {GLOSSARY.map(([term, arab, text]) => (
              <div key={term}><dt className="text-xs font-semibold text-gold-300">{term} <span dir="rtl" lang="ar" className="font-normal text-ink ml-1.5" style={{ fontFamily: '"Amiri", serif', fontSize: 15 }}>{arab}</span></dt><dd className="text-[11px] text-ink-muted leading-relaxed mt-0.5">{text}</dd></div>
            ))}
          </dl>
        </details>

        {/* Kasus per level */}
        <div className="mt-4 flex gap-1.5 overflow-x-auto pb-1">
          {LEVELS.map(([n, label]) => (
            <button key={n} onClick={() => setLevel(n)} aria-pressed={level === n}
              className={`px-3 py-1.5 rounded-lg border text-xs whitespace-nowrap flex-shrink-0 ${level === n ? 'border-gold-500/60 bg-gold-500/15 text-ink font-semibold' : 'border-white/10 text-ink-muted hover:text-ink'}`}>
              {t('Level {n} · {label}', { n, label })}
            </button>
          ))}
        </div>
        <div className="mt-2 flex gap-2 overflow-x-auto pb-2 -mx-1 px-1">
          {mode === 'tebak'
            ? <button onClick={randomCase} className="btn btn-ghost px-4 py-2 text-sm flex-shrink-0"><Icon name="refresh" className="w-4 h-4"/> {t('Kasus acak level {n}', { n: level })}</button>
            : PRESETS.filter(p => p.level === level).map(p => (
              <button key={p.name} onClick={() => load(p)}
                className={`px-3.5 py-2 rounded-full border text-xs md:text-sm whitespace-nowrap flex-shrink-0 transition-colors ${JSON.stringify(p.heirs) === JSON.stringify(heirs) && p.deceased === deceased ? 'border-gold-500/60 bg-gold-500/15 text-ink' : 'border-white/10 text-ink-muted hover:text-ink hover:border-white/25'}`}>
                {p.name}
              </button>
            ))}
        </div>

        <div className="mt-4 grid lg:grid-cols-[1.25fr_1fr] gap-5 items-start">
          {/* ── Panggung ── */}
          <div className="min-w-0">
            {chain && (
              <div className="mb-3 rounded-2xl border border-gold-500/40 bg-gold-500/10 px-4 py-3" data-chain>
                <div className="text-sm font-semibold text-ink">{t('Munasakhat · kematian ke-{n}', { n: chain.n })}</div>
                <p className="text-xs text-ink-muted mt-1 leading-relaxed">
                  <b className="text-ink">{chain.current.label}</b> {t('wafat sebelum harta dibagi. Seluruh haknya sampai saat ini, {amount}, menjadi peninggalannya.', { amount: rupiah(chain.current.amount) })}{' '}
                  {t('Susun ahli waris orang yang wafat ini, lalu hitung. Kalau ia punya harta lain, tambahkan di kartu harta.')}
                </p>
                <button onClick={endChain} className="mt-2 text-xs text-gold-300 hover:text-gold-200 underline underline-offset-2">{t('Batalkan munasakhat, kembali ke kasus pertama')}</button>
              </div>
            )}
            <div className="panggung-gelap relative rounded-3xl border border-white/10 overflow-hidden"
              style={{ background: 'linear-gradient(180deg, #0c1a16 0%, #10261f 60%, #1a2a1c 100%)' }}>
              <div className="absolute inset-x-0 bottom-0 h-16 pointer-events-none"
                style={{ backgroundImage: 'linear-gradient(rgba(201,168,106,0.12) 1px, transparent 1px), linear-gradient(90deg, rgba(201,168,106,0.12) 1px, transparent 1px)', backgroundSize: '24px 16px' }}/>
              <div className="relative p-4 md:p-6">
                <div className="flex flex-col items-center">
                  <PixelGrave/>
                  <div className="mt-1 flex items-center gap-2 text-xs text-[#d9cfb8]">
                    <span>{t('Yang wafat:')}</span>
                    {[['m', t('Laki-laki')], ['f', t('Perempuan')]].map(([g, label]) => (
                      <button key={g} onClick={() => switchDeceased(g)} aria-pressed={deceased === g}
                        className={`px-2.5 py-1 rounded-md border ${deceased === g ? 'border-gold-500/70 bg-gold-500/20 text-white' : 'border-white/15 text-[#b9c7bd] hover:text-white'}`}>
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {present.length === 0 ? (
                  <p className="text-center text-sm text-[#b9c7bd] py-10">{t('Belum ada ahli waris. Tambahkan dari daftar di bawah.')}</p>
                ) : (<>
                  {links.length > 4 && <p className="mt-3 text-center text-[11px] text-[#b9c7bd]">{t('Ketuk karakter yang terhalang untuk melihat siapa penghalangnya.')}</p>}
                  <div ref={stageRef} className="relative mt-5 grid grid-cols-3 sm:grid-cols-4 gap-x-2 gap-y-5">
                    <svg className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true">
                      {/* Banyak yang mahjub → garis hanya untuk karakter yang diketuk, supaya tidak jadi benang kusut. */}
                      {links.filter(l => links.length <= 4 || l.key.startsWith(focus + '>')).map(l => (
                        <g key={l.key}>
                          <line x1={l.a.x} y1={l.a.y} x2={l.b.x} y2={l.b.y} stroke="#fb7185" strokeWidth="1.5" strokeDasharray="4 4" opacity="0.75"/>
                          <circle cx={l.b.x} cy={l.b.y} r="3" fill="#fb7185"/>
                        </g>
                      ))}
                    </svg>
                    {present.map(h => {
                      const row = rowOf(h.id);
                      const mahjub = reveal && row?.status === 'mahjub';
                      const guess = guesses[h.id];
                      const right = checked && row && guess === answerOf(row);
                      return (
                        <div key={h.id} className={`flex flex-col items-center text-center ${mahjub ? 'cursor-pointer' : ''}`}
                          onClick={mahjub ? () => setFocus(f => (f === h.id ? null : h.id)) : undefined}>
                          <div className={`min-h-[26px] mb-1 px-2 py-0.5 rounded-md text-[11px] font-bold leading-tight ${!reveal || !row ? 'text-[#b9c7bd] border border-dashed border-white/20' : mahjub ? 'bg-rose-600/90 text-white' : row.status === 'habis' ? 'bg-white/15 text-white' : 'bg-gold-500 text-black'}`}>
                            {reveal && row ? plainLabel(row.shareLabel) : (mode === 'tebak' && guess && (OPTION_LABEL[guess] || guess)) || '?'}
                          </div>
                          <div className="relative" data-heir={h.id}>
                            <PixelHeir id={h.id} size={72} dim={mahjub} bob/>
                            {heirs[h.id] > 1 && <span className="absolute -top-1 -right-3 px-1.5 rounded-full bg-white text-night-950 text-[10px] font-bold">×{heirs[h.id]}</span>}
                            {checked && row && <span className={`absolute -bottom-1 -right-3 w-5 h-5 rounded-full grid place-items-center text-[11px] font-bold ${right ? 'bg-emerald-500 text-black' : 'bg-rose-600 text-white'}`}>{right ? '✓' : '✕'}</span>}
                          </div>
                          <div className="mt-1 text-[11px] leading-tight text-[#e9e2d0]">{heirName(h)}</div>
                          {mahjub && <div className="text-[10px] leading-tight text-rose-300">{t('oleh {names}', { names: daftarT((row.blockedByAll || [row.blockedBy]).map(b => heirName(HEIR_BY_ID[b]).toLowerCase())) })}</div>}
                        </div>
                      );
                    })}
                  </div>
                </>)}
              </div>
            </div>

            {/* ── Pilih ahli waris ── */}
            <div className="mt-4 card-glass-strong p-4 md:p-5">
              <div className="text-sm font-semibold text-ink">{t('Siapa saja yang ditinggalkan?')}</div>
              <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
                {groups.map(g => {
                  const n = HEIRS.filter(h => h.group === g).reduce((s, h) => s + (present.some(p => p.id === h.id) ? heirs[h.id] : 0), 0);
                  return (
                    <button key={g} onClick={() => setOpenGroup(g)} aria-pressed={openGroup === g}
                      className={`px-3 py-1.5 rounded-lg border text-xs whitespace-nowrap flex-shrink-0 ${openGroup === g ? GROUP_COLORS[g].chip + ' text-ink' : 'border-white/10 text-ink-muted hover:text-ink'}`}>
                      {GROUP_LABEL[g] || g}{n > 0 && <span className="ml-1.5 font-bold">{n}</span>}
                    </button>
                  );
                })}
              </div>
              <div className="mt-3 grid sm:grid-cols-2 gap-2">
                {HEIRS.filter(h => h.group === openGroup).map(h => {
                  const off = (h.id === 'husband' && deceased === 'm') || (h.id === 'wife' && deceased === 'f');
                  const n = off ? 0 : (heirs[h.id] || 0);
                  return (
                    <div key={h.id} className={`flex items-center gap-2.5 rounded-xl border px-2.5 py-2 ${n ? GROUP_COLORS[h.group].chip : 'border-white/10'} ${off ? 'opacity-40' : ''}`}>
                      <PixelHeir id={h.id} size={40}/>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs md:text-sm text-ink leading-tight">{heirLabel(h)}</div>
                        <div className="text-[11px] text-ink-soft" dir="rtl" lang="ar" style={{ textAlign: 'left' }}>{h.ar}</div>
                      </div>
                      {off ? <span className="text-[10px] text-ink-soft">{deceased === 'm' ? t('mayit laki-laki') : t('mayit perempuan')}</span> : (
                        <div className="flex items-center gap-1">
                          <button onClick={() => setCount(h.id, n - 1)} disabled={n === 0} aria-label={t('Kurangi {name}', { name: heirLabel(h) })}
                            className="w-8 h-8 rounded-lg border border-white/15 text-ink disabled:opacity-30 hover:bg-white/10">−</button>
                          <span className="w-5 text-center text-sm font-semibold text-ink">{n}</span>
                          <button onClick={() => setCount(h.id, n + 1)} disabled={n >= h.max} aria-label={t('Tambah {name}', { name: heirLabel(h) })}
                            className="w-8 h-8 rounded-lg border border-white/15 text-ink disabled:opacity-30 hover:bg-white/10">+</button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              {present.length > 0 && <button onClick={() => { setHeirs({}); resetGuess(); }} className="mt-3 text-xs text-ink-muted hover:text-ink underline underline-offset-2">{t('Kosongkan semua')}</button>}
            </div>

            {/* ── Tirkah mayit: bisa diisi bebas ── */}
            <div className="mt-4 card-glass-strong p-4 md:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-sm font-semibold text-ink">{t('Harta peninggalan mayit (tirkah)')}</div>
                <div className="flex gap-1">
                  {CURRENCIES.map(([sym, label]) => (
                    <button key={label} onClick={() => setCur(sym)} aria-pressed={cur === sym} title={label}
                      className={`px-2.5 py-1 rounded-md border text-xs ${cur === sym ? 'border-gold-500/60 bg-gold-500/15 text-ink font-semibold' : 'border-white/10 text-ink-muted hover:text-ink'}`}>
                      {sym.trim() || t('Angka')}
                    </button>
                  ))}
                </div>
              </div>
              <p className="text-xs text-ink-muted mt-1.5 leading-relaxed">{t('Isi sesukamu. Harta tidak langsung dibagi: biaya jenazah, utang, lalu wasiat dikeluarkan lebih dulu.')}</p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {[['tirkah', t('Uang (tunai, tabungan, piutang)')], ['jenazah', t('Biaya pengurusan jenazah')], ['utang', t('Utang mayit')], ['wasiat', t('Wasiat (maks. 1/3)')]].map(([k, label]) => (
                  <label key={k} className={`block ${k === 'tirkah' ? 'col-span-2' : ''}`}>
                    <span className="text-[11px] text-ink-muted">{label}</span>
                    <input value={ribuan(money[k])} onChange={(e) => setMoney(m => ({ ...m, [k]: e.target.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 15) }))} inputMode="numeric" placeholder="0" data-money={k}
                      className={`mt-1 w-full rounded-lg border border-white/12 bg-black/20 px-2.5 py-2 text-ink placeholder:text-ink-soft ${k === 'tirkah' ? 'text-base font-semibold' : 'text-sm'}`}/>
                  </label>
                ))}
              </div>
              <div className="mt-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-ink">{t('Barang peninggalan')}</span>
                  <button onClick={() => setItems(list => [...list, { id: Date.now() + Math.random(), name: '', value: '' }])} className="btn btn-ghost px-3 py-1.5 text-xs" data-add-item>
                    {t('+ Tambah barang')}
                  </button>
                </div>
                {items.length === 0
                  ? <p className="mt-1.5 text-xs text-ink-soft">{t('Rumah, tanah, kendaraan, emas, dan sejenisnya. Tiap barang perlu ditaksir nilainya.')}</p>
                  : (
                    <div className="mt-2 space-y-2">
                      {items.map((it, i) => {
                        const missing = !num(it.value);
                        return (
                          <div key={it.id} className="grid grid-cols-[1fr_1fr_auto] gap-2 items-start" data-item>
                            <input value={it.name} onChange={(e) => setItem(it.id, { name: e.target.value.slice(0, 40) })} placeholder={t('Nama barang {n}', { n: i + 1 })} aria-label={t('Nama barang {n}', { n: i + 1 })}
                              className="w-full rounded-lg border border-white/12 bg-black/20 px-2.5 py-2 text-sm text-ink placeholder:text-ink-soft"/>
                            <div>
                              <input value={ribuan(it.value)} onChange={(e) => setItem(it.id, { value: e.target.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 15) })} inputMode="numeric"
                                placeholder={t('Nilai taksiran')} aria-label={t('Nilai {name}', { name: it.name || t('barang {n}', { n: i + 1 }) })} aria-invalid={missing}
                                className={`w-full rounded-lg border bg-black/20 px-2.5 py-2 text-sm text-ink placeholder:text-ink-soft ${missing ? 'border-amber-400/70' : 'border-white/12'}`}/>
                              {missing && <div className="text-[11px] text-amber-300 mt-1">{t('Nilainya wajib diisi.')}</div>}
                            </div>
                            <button onClick={() => setItems(list => list.filter(x => x.id !== it.id))} aria-label={t('Hapus {name}', { name: it.name || t('barang {n}', { n: i + 1 }) })}
                              className="w-9 h-9 rounded-lg border border-white/12 text-ink-muted hover:text-rose-400 hover:border-rose-400/50">×</button>
                          </div>
                        );
                      })}
                      <p className="text-[11px] text-ink-soft leading-relaxed">{t('Pakai nilai taksiran saat pembagian (harga pasar hari itu). Barang bisa dijual lalu dibagi, atau diambil satu ahli waris dengan mengganti selisihnya.')}</p>
                    </div>
                  )}
              </div>
              {unvalued.length > 0 ? (
                <div className="mt-3 rounded-lg border border-amber-400/40 bg-amber-400/10 px-3 py-2.5 text-xs text-ink leading-relaxed" data-unvalued>
                  {t('Nominal belum bisa dihitung: {n} barang belum diberi nilai{names}. Isi nilainya, atau hapus barangnya.', { n: unvalued.length, names: unvalued.some(it => it.name) ? ` (${unvalued.filter(it => it.name).map(it => it.name).join(', ')})` : '' })}
                </div>
              ) : tirkah > 0 ? (
                <div className="mt-3 rounded-lg border border-white/10 px-3 py-2.5 text-xs text-ink leading-relaxed">
                  <div className="flex justify-between gap-3"><span className="text-ink-muted">{t('Uang')}</span><span>{rupiah(cash)}</span></div>
                  {items.map(it => <div key={it.id} className="flex justify-between gap-3"><span className="text-ink-muted truncate">{it.name || t('Barang tanpa nama')}</span><span>{rupiah(num(it.value))}</span></div>)}
                  <div className="flex justify-between gap-3 mt-1 pt-1 border-t border-white/10"><span className="text-ink-muted">{t('Seluruh tirkah')}</span><span>{rupiah(tirkah)}</span></div>
                  <div className="flex justify-between gap-3"><span className="text-ink-muted">{t('Biaya jenazah dan utang')}</span><span>− {rupiah(tirkah - afterDebts)}</span></div>
                  <div className="flex justify-between gap-3"><span className="text-ink-muted">{t('Wasiat')}</span><span>− {rupiah(wasiat)}</span></div>
                  <div className="flex justify-between gap-3 mt-1.5 pt-1.5 border-t border-white/10 font-semibold"><span>{t('Dibagi kepada ahli waris')}</span><span className="text-emerald-300" data-estate>{rupiah(estateNum)}</span></div>
                  {wasiatCapped && <div className="text-amber-300 mt-2">{t('Wasiat melebihi sepertiga dari sisa harta, jadi yang dihitung hanya {amount}. Kelebihannya butuh persetujuan ahli waris.', { amount: rupiah(wasiatMax) })}</div>}
                  {afterDebts === 0 && <div className="text-amber-300 mt-2">{t('Harta habis untuk biaya jenazah dan utang, tidak ada yang diwariskan.')}</div>}
                </div>
              ) : <p className="mt-3 text-xs text-ink-soft">{t('Kosongkan kalau hanya ingin melihat pecahan dan sahamnya.')}</p>}
            </div>
          </div>

          {/* ── Hasil / Tebakan ── */}
          <div className="card-glass-strong p-4 md:p-6 lg:sticky lg:top-24 min-w-0">
            {present.length === 0 ? (
              <p className="text-sm text-ink-muted">{t('Hasil pembagian muncul di sini setelah ada ahli waris.')}</p>
            ) : mode === 'tebak' && !checked ? (
              <div>
                <div className="text-sm font-semibold text-ink">{t('Tebak dulu bagiannya')}</div>
                <p className="text-xs text-ink-muted mt-1 leading-relaxed">{t('Pilih bagian tiap ahli waris, baru periksa. Berpikir dulu membuat hafalanmu lebih melekat.')}</p>
                <p className="text-[11px] text-ink-soft mt-1.5 leading-relaxed">{t('Terhalang = tidak dapat karena ada kerabat yang lebih dekat. Sisa = mengambil apa yang tersisa setelah bagian pasti dibagikan.')}</p>
                <div className="mt-4 space-y-3">
                  {present.map(r => (
                    <div key={r.id}>
                      <div className="text-xs text-ink mb-1.5">{heirLabel(r)}{heirs[r.id] > 1 ? ` ×${heirs[r.id]}` : ''}</div>
                      <div className="flex flex-wrap gap-1.5">
                        {GUESS_OPTIONS.map(o => (
                          <button key={o} onClick={() => setGuesses(g => ({ ...g, [r.id]: o }))} aria-pressed={guesses[r.id] === o}
                            className={`px-2.5 py-1.5 rounded-lg border text-xs ${guesses[r.id] === o ? 'border-gold-500 bg-gold-500 text-black font-semibold' : 'border-white/12 text-ink-muted hover:text-ink hover:border-white/30'}`}>
                            {OPTION_LABEL[o] || o}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                <button onClick={async () => { if (await calc()) setChecked(true); }} disabled={!allGuessed || busy} className="btn btn-primary w-full px-5 py-3 text-sm mt-5 disabled:opacity-50" data-calc>
                  {busy ? t('Memeriksa…') : !allGuessed ? t('Jawab semua dulu') : auth?.authStatus !== 'member' ? t('Masuk untuk memeriksa') : result ? t('Periksa jawaban') : t('Periksa jawaban · {cost} token', { cost })}
                </button>
                <TokenProblem problem={problem} cost={cost}/>
              </div>
            ) : !result ? (
              <div data-paywall>
                <div className="text-sm font-semibold text-ink">{t('Hitung pembagiannya')}</div>
                <p className="text-xs text-ink-muted mt-1.5 leading-relaxed">
                  {t('Susunan keluarganya sudah siap. Tekan tombol di bawah untuk melihat siapa yang mahjub, bagian tiap ahli waris, asal masalah, dan dasarnya.')}
                </p>
                <button onClick={calc} disabled={busy} className="btn btn-primary w-full px-5 py-3 text-sm mt-4 disabled:opacity-60" data-calc>
                  {busy ? t('Menghitung…') : auth?.authStatus !== 'member' ? t('Masuk untuk menghitung') : t('Hitung pembagian · {cost} token', { cost })}
                </button>
                <p className="text-[11px] text-ink-soft mt-2.5 leading-relaxed">
                  {t('Majelis Waris dipakai dengan token Talqeeh: {cost} token per hitungan. Susunan yang sama tidak dipotong dua kali selama halaman ini terbuka.', { cost })}{' '}
                  {t('Token gratis akun baru hanya berlaku untuk satu hitungan coba.')}
                </p>
                <TokenProblem problem={problem} cost={cost}/>
              </div>
            ) : !result.supported ? (
              <div>
                <div className="text-sm font-semibold text-ink">{t('Kasus ini belum bisa dihitung di sini')}</div>
                <p className="text-sm text-ink-muted mt-2 leading-relaxed">{txWaris(result.reason)}</p>
                <p className="text-xs text-ink-soft mt-2">{t('Tokenmu tidak dipotong untuk kasus ini.')}</p>
              </div>
            ) : (
              <div>
                {checked && (
                  <div className={`mb-4 rounded-xl border px-4 py-3 ${score === rows.length ? 'border-emerald-500/40 bg-emerald-500/10' : 'border-gold-500/35 bg-gold-500/10'}`}>
                    <div className="text-sm font-semibold text-ink">{t('Benar {score} dari {total}', { score, total: rows.length })}</div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <button onClick={resetGuess} className="btn btn-ghost px-3.5 py-1.5 text-xs">{t('Coba lagi')}</button>
                      <button onClick={randomCase} className="btn btn-primary px-3.5 py-1.5 text-xs">{t('Kasus berikutnya')}</button>
                    </div>
                  </div>
                )}
                {trialNote && (
                  <div className="mb-4 rounded-xl border border-gold-500/35 bg-gold-500/10 px-4 py-3" data-trial-note>
                    <div className="text-xs text-ink leading-relaxed">{t('Ini hitungan coba gratismu. Untuk hitungan berikutnya, kamu perlu membeli token.')}</div>
                    <button onClick={() => navigate('/gabung')} className="btn btn-primary px-3.5 py-1.5 text-xs mt-2">{t('Lihat paket token')}</button>
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-ink">{t('Asal masalah {n}', { n: result.aul ? result.aul.from : result.ashl })}</span>
                  {result.aul && <span className="px-2 py-0.5 rounded-md bg-rose-600/20 border border-rose-500/40 text-xs text-ink">{t("'Aul menjadi {n}", { n: result.aul.to })}</span>}
                  {result.base !== (result.aul ? result.aul.to : result.ashl) && <span className="px-2 py-0.5 rounded-md bg-white/10 border border-white/20 text-xs text-ink">{t('Tashih menjadi {n}', { n: result.base })}</span>}
                  {result.radd && <span className="px-2 py-0.5 rounded-md bg-sky-500/15 border border-sky-400/40 text-xs text-ink">Radd</span>}
                  {result.specialCase && <span className="px-2 py-0.5 rounded-md bg-gold-500/15 border border-gold-500/40 text-xs text-ink">{{ umariyyatain: 'Umariyyatain', musytarakah: 'Musytarakah', akdariyyah: 'Akdariyyah' }[result.specialCase]}</span>}
                </div>

                {result.arab && <div dir="rtl" lang="ar" className="mt-2 text-base text-gold-300" style={{ fontFamily: '"Amiri", "Noto Naskh Arabic", "Traditional Arabic", serif' }} data-arab-summary>{result.arab}</div>}
                <p className="mt-3 text-sm text-ink leading-relaxed" data-summary>
                  <b>{t('Ringkasnya:')}</b> {t('{n} ahli waris mendapat bagian', { n: rows.filter(r => r.total.n > 0).length })}{rows.some(r => r.status === 'mahjub') ? t(', {n} terhalang ({names})', { n: rows.filter(r => r.status === 'mahjub').length, names: rows.filter(r => r.status === 'mahjub').map(r => heirName(HEIR_BY_ID[r.id]).toLowerCase()).join(', ') }) : ''}{rows.some(r => r.status === 'habis') ? t(', {n} tidak kebagian sisa', { n: rows.filter(r => r.status === 'habis').length }) : ''}.
                  {result.aul ? ' ' + t('Jumlah bagian melebihi harta, jadi semua bagian dikurangi sebanding (\'aul).') : result.radd ? ' ' + t('Masih ada sisa tanpa penerima sisa, jadi sisanya dikembalikan (radd).') : ''}
                </p>

                {result.stages?.length > 0 && <ShareCoins stages={result.stages.map(s => ({ ...s, title: txWaris(s.title), caption: txWaris(s.caption) }))} nameOf={(id) => heirName(HEIR_BY_ID[id])}/>}

                <div className="mt-4 text-xs font-semibold text-ink">{t('Bagian tiap ahli waris')}</div>
                <div className="mt-2 space-y-2.5">
                  {rows.map(r => {
                    const h = HEIR_BY_ID[r.id];
                    const wrong = checked && guesses[r.id] !== answerOf(r);
                    return (
                      <div key={r.id} className={`rounded-xl border px-3 py-2.5 ${r.status === 'mahjub' ? 'border-rose-600/30 bg-rose-600/5' : 'border-white/10'}`}>
                        <div className="flex items-start gap-2.5">
                          <PixelHeir id={r.id} size={38} dim={r.status === 'mahjub'}/>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                              <div className="text-sm font-semibold text-ink">{heirLabel(h)}{r.count > 1 ? ` ×${r.count}` : ''}</div>
                              <div className={`text-sm font-bold ${r.status === 'mahjub' ? 'text-rose-400' : 'text-gold-300'}`}>{plainLabel(r.shareLabel)}</div>
                            </div>
                            {r.total.n > 0 && (
                              <div className="mt-1 text-sm text-ink">
                                <span className="font-semibold">{persen(r.total)}</span> {t('dari harta')}
                                {estateNum > 0 && <span className="text-emerald-300 font-semibold"> · {rupiah((estateNum * r.each.n) / r.each.d)}{r.count > 1 ? ' ' + t('per orang') : ''}</span>}
                              </div>
                            )}
                            {r.arab && <div dir="rtl" lang="ar" className="mt-1.5 text-[15px] leading-relaxed text-ink" style={{ fontFamily: '"Amiri", "Noto Naskh Arabic", "Traditional Arabic", serif' }} data-arab>{r.arab}</div>}
                            <div className="text-xs text-ink-muted mt-1 leading-relaxed"><span className="text-gold-300/90">{statusPlain(r)}</span> {txWaris(r.reason)}</div>
                            {r.nuqshan && <div className="text-xs text-amber-300 mt-1">{t('Bagiannya berkurang (hajb nuqshan): {why}', { why: ((s) => s.charAt(0).toLowerCase() + s.slice(1))(txWaris(r.nuqshan)) })}</div>}
                            <div className="text-[11px] text-ink-soft mt-1 leading-relaxed">
                              {r.total.n > 0 && <>{t('{n} dari {base} keping saham ({frac})', { n: r.siham * r.count, base: result.base, frac: fracText(r.total) })}{r.count > 1 ? t(', tiap orang {n} keping', { n: r.siham }) : ''} · </>}
                              {t('Dasar:')} {r.dalilUrl ? <a href={r.dalilUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-ink">{txWaris(r.dalil)}</a> : txWaris(r.dalil)}
                              {r.rules?.length > 0 && <span> · {t('Aturan')} {r.rules.join(', ')}</span>}
                            </div>
                            {!chain && mode === 'jelajah' && estateNum > 0 && r.total.n > 0 && (
                              <button onClick={() => startChain(r, rows, estateNum)} className="mt-1.5 text-[11px] text-gold-300 hover:text-gold-200 underline underline-offset-2" data-chain-start={r.id}>
                                {r.count > 1 ? t('Salah satunya wafat sebelum harta dibagi? Lanjut ke munasakhat') : t('Orang ini wafat sebelum harta dibagi? Lanjut ke munasakhat')}
                              </button>
                            )}
                            {wrong && <div className="text-xs text-rose-300 mt-1">{t('Jawabanmu tadi: {guess}. Yang benar: {answer}.', { guess: OPTION_LABEL[guesses[r.id]] || guesses[r.id], answer: plainLabel(r.shareLabel) })}</div>}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  {result.baitulMal.n > 0 && (
                    <div className="rounded-xl border border-white/10 px-3 py-2.5 text-xs text-ink-muted">
                      {t('Sisa {frac} harta{amount} tidak terbagi kepada ahli waris di atas.', { frac: fracText(result.baitulMal), amount: estateNum > 0 ? ` (${rupiah((estateNum * result.baitulMal.n) / result.baitulMal.d)})` : '' })}
                    </div>
                  )}
                </div>

                {chain && estateNum > 0 && (() => {
                  const list = holdersNow(rows, estateNum);
                  const total = list.reduce((acc, h) => acc + h.each * h.people, 0) + (estateNum * result.baitulMal.n) / result.baitulMal.d;
                  const candidates = chain.ledger.filter(h => h.people === 1);
                  const singles = rows.filter(x => x.total.n > 0 && x.count === 1);
                  const other = chain.extra + Math.max(0, estateNum - chain.current.amount);
                  return (
                    <div className="mt-4 rounded-xl border border-gold-500/40 bg-gold-500/10 px-3 py-3" data-rekap>
                      <div className="text-sm font-semibold text-ink">{t('Rekap {n} kematian', { n: chain.n })}</div>
                      {candidates.length > 0 && singles.length > 0 && (
                        <div className="mt-2 space-y-1.5">
                          <div className="text-[11px] text-ink-muted">{t('Ada ahli waris di kasus ini yang juga sudah punya hak dari kasus sebelumnya? Tandai supaya bagiannya dijumlahkan.')}</div>
                          {singles.map(x => (
                            <label key={x.id} className="flex items-center justify-between gap-2 text-xs text-ink">
                              <span>{t('{name} di kasus ini adalah', { name: heirName(HEIR_BY_ID[x.id]) })}</span>
                              <select value={same[x.id] || ''} onChange={(e) => setSame(m => ({ ...m, [x.id]: e.target.value }))} data-same={x.id}
                                className="rounded-md border border-white/15 bg-black/30 px-2 py-1 text-xs text-ink max-w-[55%]">
                                <option value="">{t('orang baru')}</option>
                                {candidates.map(h => <option key={h.key} value={h.key}>{names[h.key] || h.label}</option>)}
                              </select>
                            </label>
                          ))}
                        </div>
                      )}
                      <div className="mt-3 space-y-1.5">
                        {list.map(h => (
                          <div key={h.key} className="rounded-lg border border-white/10 px-2.5 py-2" data-holder={h.key}>
                            <div className="flex items-baseline justify-between gap-3 text-xs">
                              <input value={names[h.key] || ''} onChange={(e) => setNames(n => ({ ...n, [h.key]: e.target.value.slice(0, 30) }))} placeholder={t('Beri nama (opsional)')} aria-label={t('Nama untuk {label}', { label: h.label })}
                                className="min-w-0 flex-1 bg-transparent text-ink font-semibold placeholder:text-ink-soft placeholder:font-normal outline-none"/>
                              <b className="text-ink whitespace-nowrap">{rupiah(h.each)}{h.people > 1 ? ' ' + t('per orang') : ''}</b>
                            </div>
                            <div className="text-[11px] text-ink-muted mt-0.5">{h.label}{h.people > 1 ? ` ×${h.people}` : ''}</div>
                            <button onClick={() => nextDeath(h.key, rows, estateNum)} className="mt-1 text-[11px] text-gold-300 hover:text-gold-200 underline underline-offset-2" data-next-death={h.key}>
                              {h.people > 1 ? t('Salah satunya juga wafat sebelum harta dibagi? Lanjut kematian ke-{n}', { n: chain.n + 1 }) : t('Orang ini juga wafat sebelum harta dibagi? Lanjut kematian ke-{n}', { n: chain.n + 1 })}
                            </button>
                          </div>
                        ))}
                        <div className="flex items-baseline justify-between gap-3 text-xs pt-1.5 font-semibold">
                          <span className="text-ink">{t('Total terbagi')}</span><span className="text-emerald-300" data-rekap-total>{rupiah(total)}</span>
                        </div>
                      </div>
                      <p className="mt-2 text-[11px] text-ink-soft leading-relaxed">
                        {t('Harta pewaris pertama {amount}{other}. Tiap kematian dihitung sendiri; hak orang yang wafat tidak hilang dan tidak dihitung dua kali.', { amount: rupiah(chain.estate), other: other > 0.5 ? t(', ditambah harta lain orang yang wafat kemudian {amount}', { amount: rupiah(other) }) : '' })}
                      </p>
                    </div>
                  );
                })()}

                {result.steps?.length > 0 && (
                  <details className="mt-4 rounded-xl border border-white/10 px-3 py-2.5" open data-steps>
                    <summary className="text-sm font-semibold text-ink cursor-pointer">{t('Langkah hitungannya')}</summary>
                    <ol className="mt-2 space-y-1.5 text-xs text-ink-muted leading-relaxed list-decimal pl-4">
                      {result.steps.map((st, i) => <li key={i}>{txWaris(st)}</li>)}
                    </ol>
                  </details>
                )}

                {result.sisaApplies && (
                  <div className="mt-4 rounded-xl border border-sky-400/30 bg-sky-400/5 px-3 py-2.5">
                    <div className="text-xs font-semibold text-ink">{t('Masih ada sisa harta dan tidak ada penerima sisa. Sisanya ke mana?')}</div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {[['radd', t('Dikembalikan ke ahli waris (radd)')], ['baitulmal', t('Diserahkan ke baitul mal')]].map(([id, label]) => (
                        <button key={id} onClick={() => { setSisa(id); resetGuess(); }} aria-pressed={sisa === id}
                          className={`px-2.5 py-1.5 rounded-lg border text-xs ${sisa === id ? 'border-sky-400 bg-sky-400/20 text-ink font-semibold' : 'border-white/12 text-ink-muted hover:text-ink'}`}>
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {result.notes.map((n, i) => (
                  <p key={i} className="mt-3 text-xs text-ink-muted leading-relaxed border-l-2 border-gold-500/50 pl-3">{txWaris(n)}</p>
                ))}

                {reveal && <MawarisTalkhisPanel result={result} deceased={deceased}/>}

              </div>
            )}
          </div>
        </div>

        <p className="mt-8 text-xs text-ink-soft leading-relaxed max-w-3xl">
          {t("Alat belajar, bukan fatwa. Hitungan mengikuti mazhab Syafi'i dan dibuat dengan rumus pasti, bukan AI. Setiap kasus mengandaikan tidak ada penghalang waris (pembunuhan, beda agama) dan semua ahli waris hidup saat pewaris wafat. Belum mencakup janin, khuntsa, mafqud, dan dzawil arham. Untuk pembagian waris yang sebenarnya, rujuk ulama atau lembaga yang berwenang.")}
        </p>
      </div>
    </div>
  );
};

Object.assign(window, { MawarisPage });
