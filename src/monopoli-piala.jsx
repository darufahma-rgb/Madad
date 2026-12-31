/* Main untuk Piala Talqeeh (#/battle?piala=<id maddah>), dibuka dari halaman /piala. Soalnya datang dari server tanpa kunci
   (api/_lib/piala.js), jadi tiap jawaban diperiksa di sana dan poinnya langsung dicatat, walaupun permainannya tidak selesai.
   Finalnya memakai ruang online yang sama (monopoli-ruang.js) dengan perlengkapan yang disamakan. */
import React, { useEffect, useState } from 'react';
import { t, addDict } from './i18n.js';
import { sampul } from './sampul-game.jsx';
import { IkonPetak } from './monopoli-art.jsx';
import { DADU_AWAL } from './monopoli-isi-dadu.js';
import { BARANG_AWAL } from './monopoli.js';
import { PIALA, babakPiala, jurusanFinal, maddahDari } from './piala-config.js';

addDict('ms', {
  'Final Piala {nama}': 'Final Piala {nama}',
  'Menyiapkan soalnya…': 'Menyediakan soalannya…',
  'Tiap soal yang benar di percobaan pertama memberi {n} poin. Hari ini masih {s} soal lagi yang dihitung.': 'Setiap soalan yang betul pada percubaan pertama memberi {n} mata. Hari ini masih {s} soalan lagi yang dikira.',
  'Jatah {n} soal hari ini sudah habis. Kamu masih bisa mengulang soal yang sudah dijawab, tanpa tambahan poin.': 'Jatah {n} soalan hari ini sudah habis. Anda masih boleh mengulang soalan yang sudah dijawab, tanpa tambahan mata.',
  'Semua pemain memakai perlengkapan yang sama. Nilainya dari jawaban benar, ditambah bonus urutan di papan.': 'Semua pemain memakai kelengkapan yang sama. Markahnya daripada jawapan betul, ditambah bonus kedudukan di papan.',
  'Masuk ruang final': 'Masuk bilik final',
  'Balik ke Piala': 'Kembali ke Piala',
  'Coba lagi': 'Cuba lagi',
  'Lewati': 'Langkau',
  'Jawabanmu sedang diperiksa…': 'Jawapan anda sedang disemak…',
  '+{n} poin Piala. Totalmu {m}.': '+{n} mata Piala. Jumlah anda {m}.',
  'Belum dapat poin. Soal ini bisa kamu kejar lagi besok.': 'Belum dapat mata. Soalan ini boleh dicuba lagi esok.',
  'Belum dapat poin.': 'Belum dapat mata.',
  'Soal ini sudah pernah dihitung, jadi poinnya tidak bertambah.': 'Soalan ini sudah pernah dikira, jadi matanya tidak bertambah.',
  'Belum tersambung. Pilih jawabanmu sekali lagi, atau lewati soal ini.': 'Belum bersambung. Pilih jawapan anda sekali lagi, atau langkau soalan ini.',
  'Jatah soal hari ini sudah habis. Soal baru dihitung lagi besok.': 'Jatah soalan hari ini sudah habis. Soalan baharu dikira semula esok.',
  'Masuk dulu ke akunmu, lalu daftar di halaman Piala.': 'Log masuk dahulu, kemudian daftar di halaman Piala.',
  'Kamu belum terdaftar di Piala. Daftar dulu, gratis.': 'Anda belum berdaftar di Piala. Daftar dahulu, percuma.',
  'Maddah ini bukan untuk jurusan yang kamu pilih.': 'Maddah ini bukan untuk jurusan yang anda pilih.',
  'Belum dibuka. Lihat jadwalnya di halaman Piala.': 'Belum dibuka. Lihat jadualnya di halaman Piala.',
  'Kualifikasinya sudah ditutup.': 'Kelayakannya sudah ditutup.',
  'Ruang final hanya untuk 4 peserta teratas tiap jurusan.': 'Bilik final hanya untuk 4 peserta teratas setiap jurusan.',
  'Akunmu tidak bisa ikut Piala lagi. Hubungi panitia kalau ini keliru.': 'Akaun anda tidak boleh menyertai Piala lagi. Hubungi panitia jika ini silap.',
  'Hari sudah berganti. Buka lagi maddahnya dari halaman Piala.': 'Hari sudah berganti. Buka semula maddahnya dari halaman Piala.',
  'Poin Piala': 'Mata Piala',
  'Papan skor': 'Papan markah', 'Hadiah {h}': 'Hadiah {h}', 'Final {f}': 'Final {f}',
  'Final Piala': 'Final Piala',
  'Pembahasan': 'Penjelasan',
  'Kamu urutan {n} di papan': 'Anda kedudukan {n} di papan',
  'Juara Piala dihitung dari jawaban benar, ditambah bonus urutan papan.': 'Juara Piala dikira daripada jawapan betul, ditambah bonus kedudukan papan.',
  'Finalis lain masuk dari halaman Piala. Tunggu sampai semuanya di sini, lalu tuan ruang memulai.': 'Finalis lain masuk dari halaman Piala. Tunggu sehingga semuanya di sini, kemudian tuan bilik memulakan.',
});
addDict('en', {
  'Final Piala {nama}': '{nama} Cup final',
  'Menyiapkan soalnya…': 'Getting your questions…',
  'Tiap soal yang benar di percobaan pertama memberi {n} poin. Hari ini masih {s} soal lagi yang dihitung.': 'Each question you get right on the first try gives {n} points. {s} more questions count today.',
  'Jatah {n} soal hari ini sudah habis. Kamu masih bisa mengulang soal yang sudah dijawab, tanpa tambahan poin.': "Today's {n} questions are used up. You can still repeat answered questions, without extra points.",
  'Semua pemain memakai perlengkapan yang sama. Nilainya dari jawaban benar, ditambah bonus urutan di papan.': 'Everyone plays with the same gear. Your score comes from correct answers plus a bonus for your place on the board.',
  'Masuk ruang final': 'Enter the final room',
  'Balik ke Piala': 'Back to the Cup',
  'Coba lagi': 'Try again',
  'Lewati': 'Skip',
  'Jawabanmu sedang diperiksa…': 'Checking your answer…',
  '+{n} poin Piala. Totalmu {m}.': '+{n} Cup points. Your total is {m}.',
  'Belum dapat poin. Soal ini bisa kamu kejar lagi besok.': 'No points yet. You can try this question again tomorrow.',
  'Belum dapat poin.': 'No points this time.',
  'Soal ini sudah pernah dihitung, jadi poinnya tidak bertambah.': 'This question already counted, so it adds no points.',
  'Belum tersambung. Pilih jawabanmu sekali lagi, atau lewati soal ini.': 'Not connected yet. Pick your answer again, or skip this question.',
  'Jatah soal hari ini sudah habis. Soal baru dihitung lagi besok.': "Today's questions are used up. New ones count again tomorrow.",
  'Masuk dulu ke akunmu, lalu daftar di halaman Piala.': 'Sign in first, then register on the Cup page.',
  'Kamu belum terdaftar di Piala. Daftar dulu, gratis.': 'You are not registered for the Cup yet. Register first, it is free.',
  'Maddah ini bukan untuk jurusan yang kamu pilih.': 'This subject is not for the faculty you chose.',
  'Belum dibuka. Lihat jadwalnya di halaman Piala.': 'Not open yet. See the schedule on the Cup page.',
  'Kualifikasinya sudah ditutup.': 'Qualification has closed.',
  'Ruang final hanya untuk 4 peserta teratas tiap jurusan.': 'The final room is only for the top 4 of each faculty.',
  'Akunmu tidak bisa ikut Piala lagi. Hubungi panitia kalau ini keliru.': 'Your account can no longer join the Cup. Contact the organisers if this is a mistake.',
  'Hari sudah berganti. Buka lagi maddahnya dari halaman Piala.': 'The day has changed. Open the subject again from the Cup page.',
  'Poin Piala': 'Cup points',
  'Papan skor': 'Leaderboard', 'Hadiah {h}': '{h} prize', 'Final {f}': 'Final {f}', 'Piala Talqeeh': 'Talqeeh Cup',
  'Final Piala': 'Cup final',
  'Pembahasan': 'Answers',
  'Kamu urutan {n} di papan': 'You finished {n} on the board',
  'Juara Piala dihitung dari jawaban benar, ditambah bonus urutan papan.': 'The Cup winner is decided by correct answers plus a bonus for board place.',
  'Finalis lain masuk dari halaman Piala. Tunggu sampai semuanya di sini, lalu tuan ruang memulai.': 'The other finalists enter from the Cup page. Wait until everyone is here, then the host starts.',
});

export const pialaDiAlamat = () => { const id = (window.location.hash.match(/[?&]piala=([a-z0-9-]+)/) || [])[1]; return id && (maddahDari(id) || jurusanFinal(id)) ? id : null; };
const pesan = (status) => ({
  unauthenticated: () => t('Masuk dulu ke akunmu, lalu daftar di halaman Piala.'), bukan_peserta: () => t('Kamu belum terdaftar di Piala. Daftar dulu, gratis.'), jurusan_lain: () => t('Maddah ini bukan untuk jurusan yang kamu pilih.'),
  belum_buka: () => t('Belum dibuka. Lihat jadwalnya di halaman Piala.'), tutup: () => t('Kualifikasinya sudah ditutup.'), jatah_habis: () => t('Jatah soal hari ini sudah habis. Soal baru dihitung lagi besok.'),
  bukan_finalis: () => t('Ruang final hanya untuk 4 peserta teratas tiap jurusan.'), gugur: () => t('Akunmu tidak bisa ikut Piala lagi. Hubungi panitia kalau ini keliru.'), kedaluwarsa: () => t('Hari sudah berganti. Buka lagi maddahnya dari halaman Piala.'),
}[status] || (() => t('Belum bisa menyambung. Cek internetmu, lalu coba lagi.')))();
const panggil = async (aksi, isi) => {
  try { return (await (await window.authFetch(`/api/login?action=${aksi}`, { method: 'POST', body: JSON.stringify(isi) })).json()) || { ok: false }; } catch { return { ok: false, putus: true }; }
};

/* Balasan piala-mulai → materi yang dipakai papannya. `bawaan`: di ruang final materinya cukup disebut namanya, karena tiap finalis
   mengambil soalnya sendiri. `ingat`: catatan soal dari server, dalam bentuk yang dipakai pilihSoal (monopoli.js). */
export const susunMateriPiala = (d) => ({
  id: `piala-${d.materi.id}`, judul: d.materi.judul, maddah: d.materi.maddah, bawaan: true, pinjam: true, ringkas: d.materi.ringkas, istilah: [], kartu: [], soal: d.materi.soal.map(q => ({ ...q })),
  piala: { id: d.materi.id, final: d.babak === 'final', hari: d.hari, sisa: d.sisa, total: d.total, ruang: d.ruang || null, dapat: 0 },
  ingat: Object.fromEntries(Object.entries(d.riwayat || {}).map(([i, n]) => [i, n === 0 ? { k: 0, t: 0, s: '2000-01-01' } : { k: n > 0 ? 2 : 1, t: 0 }])),
});
export const ambilPiala = async (id) => { const d = await panggil('piala-mulai', { materi: id }); return d.ok ? { materi: susunMateriPiala(d) } : { galat: pesan(d.status), ulang: !d.status }; };

// Jatahnya habis: hanya soal yang sudah pernah dijawab yang boleh keluar. null = tidak dibatasi.
export const batasPiala = (materi, ingat, bab) => {
  if (materi.piala?.sisa !== 0) return null;
  const pernah = new Set(Object.keys(ingat || {}).map(Number)), bareng = bab ? [...bab.boleh].filter(i => pernah.has(i)) : [];
  return pernah.size ? { utama: new Set(), boleh: bareng.length ? new Set(bareng) : pernah } : null;
};
export const kabarPoin = (c, final) => (c.poin > 0 ? t('+{n} poin Piala. Totalmu {m}.', { n: c.poin, m: c.total }) : c.status === 'sudah' ? t('Soal ini sudah pernah dihitung, jadi poinnya tidak bertambah.') : final ? t('Belum dapat poin.') : t('Belum dapat poin. Soal ini bisa kamu kejar lagi besok.'));

/* Soal ke-i siap ditampilkan. Kuncinya diminta ke server saat dijawab, lalu dilengkapi juga di materinya untuk pembahasan di akhir. */
export const soalPiala = (materi, i, cepat) => {
  const q = materi.soal[i], x = materi.piala;
  const periksa = async (pilih) => {
    let d; for (let n = 0; n < 2; n++) { d = await panggil('piala-jawab', { materi: x.id, i, cepat, pilih, hari: x.hari }); if (d.ok || d.status) break; await new Promise(r => setTimeout(r, 900)); }
    if (!d.ok) { if (d.status === 'jatah_habis') x.sisa = 0; return { galat: d.status && d.status !== 'terlalu_sering' ? pesan(d.status) : t('Belum tersambung. Pilih jawabanmu sekali lagi, atau lewati soal ini.') }; }
    Object.assign(q, d.utuh, { explanation: d.explanation, buka: true }); Object.assign(x, { total: d.catatan.total, dapat: x.dapat + d.catatan.poin, ...(!x.final && { sisa: d.catatan.sisa }) });
    return { benar: d.benar, soal: { answer: d.answer, explanation: d.explanation, kabar: kabarPoin(d.catatan, x.final), dapat: d.catatan.poin > 0, ...(cepat && { kunci: q.cepat.options[d.answer] }) } };
  };
  // Sesudah dibuka, `q.options` kembali ke urutan aslinya, jadi yang ditampilkan disimpan dulu.
  q.acak ||= q.options;
  return cepat ? { ...q.cepat, isi: null, kunci: null, explanation: '', hint: '', periksa } : { question: q.question, questionTranslation: q.questionTranslation, options: q.acak, explanation: '', hint: '', periksa };
};

// Perlengkapan finalis disamakan: tidak ada kekuatan, barang, andalan, atau dadu khusus.
export const setarakan = (pemain) => pemain.map(p => ({ ...p, lv: 1, barang: BARANG_AWAL, liontin: [], dadu: DADU_AWAL, kekuatan: [], setara: true }));
export const kirimUrutanFinal = async (urutan) => { for (let n = 0; n < 4; n++) { const d = await panggil('piala-final-usai', { urutan }); if (d.ok || d.status) return d; await new Promise(r => setTimeout(r, 4000)); } return { ok: false }; };
export const kePiala = () => window.navigate?.('/piala');

// Pintu ke halaman Piala dari lobi. Hilang sendiri sesudah finalnya lewat.
export const TombolPiala = ({ onBuka, saat = Date.now() }) => {
  const babak = babakPiala(saat); if (babak === 'usai') return null;
  return (
    <button type="button" className="mp-piala-tombol" data-lobi-piala={babak} onClick={onBuka}>
      <IkonPetak nama="piala"/><span><b>{t('Piala Talqeeh')}</b><small>{['daftar', 'main'].includes(babak) ? t('Hadiah {h}', { h: `Rp${PIALA.hadiah.toLocaleString('id-ID')}` }) : t('Final {f}', { f: PIALA.finalLabel })}</small></span>
    </button>
  );
};

// Layar pertama dari halaman Piala. Satu ketukan memulai semuanya (browser baru mengizinkan suara dan layar penuh sesudah diketuk).
export const LayarPiala = ({ id, siap, onMulai }) => {
  const [x, setX] = useState({}), [coba, setCoba] = useState(0), final = jurusanFinal(id);
  useEffect(() => { if (!siap) return; let batal = false; setX({}); ambilPiala(id).then(h => !batal && setX(h)); return () => { batal = true; }; }, [id, siap, coba]);
  const m = x.materi, judul = final ? t('Final Piala {nama}', { nama: final.nama }) : maddahDari(id).judul;
  return (
    <div className="mp-muat mp-coba" data-layar-piala={id}>
      <div className="adegan"><img className="sampul" src={sampul('muat')} alt="Talqeeh Boardgame" width="1672" height="941"/></div>
      <div className="bawah">
        <div>
          <h1>{judul}</h1>
          <p role={x.galat ? 'alert' : 'status'}>{x.galat || (!m ? t('Menyiapkan soalnya…') : m.piala.final ? t('Semua pemain memakai perlengkapan yang sama. Nilainya dari jawaban benar, ditambah bonus urutan di papan.')
            : m.piala.sisa ? t('Tiap soal yang benar di percobaan pertama memberi {n} poin. Hari ini masih {s} soal lagi yang dihitung.', { n: PIALA.poin.pertama, s: m.piala.sisa }) : t('Jatah {n} soal hari ini sudah habis. Kamu masih bisa mengulang soal yang sudah dijawab, tanpa tambahan poin.', { n: PIALA.maksSehari }))}</p>
        </div>
        <div className="tombol">
          {x.ulang ? <button type="button" className="mp-utama" onClick={() => setCoba(n => n + 1)}>{t('Coba lagi')}</button> : !x.galat && <button type="button" className="mp-utama" data-mulai-piala disabled={!m} onClick={() => onMulai(m)}>{final ? t('Masuk ruang final') : t('Mulai main')}</button>}
          <button type="button" className={x.galat && !x.ulang ? 'mp-utama' : 'nanti'} data-balik-piala onClick={kePiala}>{t('Balik ke Piala')}</button>
        </div>
      </div>
    </div>
  );
};
