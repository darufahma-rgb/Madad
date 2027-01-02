/* Talqeeh — tabel perbandingan paket di halaman Gabung. Kolom paket utama yang disorot, dan token diterjemahkan jadi kegiatan belajar
   (berapa pesan tutor, berapa jam Live Caption) supaya bedanya dengan akun gratis langsung terlihat.
   Semua angka dihitung dari isi paket dan tarif yang berlaku (jangkauanToken di offer-value.js). Jangan menulis angka karangan di sini. */
import React from 'react';
import { t, addDict } from '../i18n.js';
import { jangkauanToken } from '../offer-value.js';

addDict('ms', {
  'Token {name} {n}× lebih banyak dari akun gratis.': 'Token {name} {n}× lebih banyak daripada akaun percuma.',
  'Paling lengkap': 'Paling lengkap',
  'Belajar dibantu AI': 'Belajar dibantu AI',
  'Bekal muqarrar Al-Azhar': 'Bekalan muqarrar Al-Azhar',
  'Token AI': 'Token AI',
  'Tanya tutor': 'Tanya tutor',
  'Ringkasan, kuis, flashcard': 'Ringkasan, kuiz, kad imbas',
  'Live Caption kuliah': 'Live Caption kuliah',
  'Talkhis muqarrarmu': 'Talkhis muqarrar anda',
  'Simulasi ujian syafawi': 'Simulasi peperiksaan syafawi',
  '±{n} pesan': '±{n} mesej',
  '±{n} kali': '±{n} kali',
  '±{n} menit': '±{n} minit',
  '±{n} jam': '±{n} jam',
  '±{n} kitab': '±{n} kitab',
  'Prompt siap pakai': 'Prompt sedia guna',
  'Bank soal imtihan': 'Bank soalan imtihan',
  'Siap Imtihan & 4 madzhab': 'Siap Imtihan & 4 mazhab',
  'Beli di Bank Talkhis': 'Beli di Bank Talkhis',
  '2 maddah': '2 maddah',
  'Harga biasa': 'Harga biasa',
  'Jumlahnya perkiraan, kalau semua token dipakai untuk satu hal itu saja. Boleh dicampur, dan token tidak hangus.': 'Jumlahnya anggaran, jika semua token digunakan untuk satu perkara itu sahaja. Boleh dicampur, dan token tidak luput.',
  'Cukup yang kecil? {name} {price}, {n} token': 'Cukup yang kecil? {name} {price}, {n} token',
  'Coba gratis dulu': 'Cuba percuma dahulu',
});
addDict('en', {
  'Token {name} {n}× lebih banyak dari akun gratis.': '{name} comes with {n}× the tokens of a free account.',
  'Paling lengkap': 'Most complete',
  'Belajar dibantu AI': 'Study with AI',
  'Bekal muqarrar Al-Azhar': 'Al-Azhar muqarrar toolkit',
  'Token AI': 'AI tokens',
  'Tanya tutor': 'Ask the tutor',
  'Ringkasan, kuis, flashcard': 'Summaries, quizzes, flashcards',
  'Live Caption kuliah': 'Lecture Live Caption',
  'Talkhis muqarrarmu': 'Talkhis of your muqarrar',
  'Simulasi ujian syafawi': 'Syafawi exam simulation',
  '±{n} pesan': '±{n} chats',
  '±{n} kali': '±{n} times',
  '±{n} menit': '±{n} min',
  '±{n} jam': '±{n} hours',
  '±{n} kitab': '±{n} books',
  'Prompt siap pakai': 'Ready-made prompts',
  'Bank soal imtihan': 'Exam question bank',
  'Siap Imtihan & 4 madzhab': 'Exam prep & 4 madhhabs',
  'Beli di Bank Talkhis': 'Buying in Bank Talkhis',
  '2 maddah': '2 maddah',
  'Harga biasa': 'Regular price',
  'Jumlahnya perkiraan, kalau semua token dipakai untuk satu hal itu saja. Boleh dicampur, dan token tidak hangus.': 'Estimates, if all tokens go to that one thing. Mix them as you like; tokens never expire.',
  'Cukup yang kecil? {name} {price}, {n} token': 'Need less? {name} {price}, {n} tokens',
  'Coba gratis dulu': 'Try it free first',
});

// Tanpa spasi sesudah Rp, supaya harga muat di kolom sempit di HP.
const harga = (n) => formatRupiah(n).replace(/^Rp\s+/, 'Rp');

const Isi = ({ v, utama }) => v === true ? <span className={utama ? 'text-emerald-300' : 'text-ink-muted'}><Icon name="check" strokeWidth={2.4} className={`inline-block ${utama ? 'w-5 h-5' : 'w-4 h-4'}`} style={{ stroke: 'currentColor' }}/></span>
  : v === false ? <span className="text-ink-soft"><Icon name="x" strokeWidth={2} className="inline-block w-4 h-4 opacity-60" style={{ stroke: 'currentColor' }}/></span>
  : <span className={`block leading-snug tabular-nums ${utama ? 'font-semibold text-emerald-300 text-[15px] md:text-lg' : 'text-ink-muted text-[13px] md:text-sm'}`}>{v}</span>;

// Batas kiri-kanan hijau di kolom paket utama; baris terakhir ditutup tombolnya.
const UTAMA = 'bg-emerald-500/10 border-x border-emerald-500/40';

export const TabelPaket = ({ tokens, pack, price, normal, paid, freeBusy, onAmbil, onKecil, onFree }) => {
  const g = jangkauanToken(tokens.free, tokens.guide), p = jangkauanToken(pack.tokens, tokens.guide), n = (x) => x.toLocaleString('id-ID');
  const hitung = (kunci, teks) => [g, g, p].map(x => x[kunci] > 0 && t(teks, { n: n(x[kunci]) }));
  const live = (x) => x.menit >= 60 ? t('±{n} jam', { n: n(Math.floor(x.menit / 60)) }) : x.menit > 0 && t('±{n} menit', { n: x.menit });
  const kali = tokens.free > 0 ? Math.floor(pack.tokens / tokens.free) : 0;
  const semua = t('Semua {n}', { n: CATALOG.maddah }), gratis = tokens.free > 0 && formatTokens(tokens.free);
  // Yang dibuka tiap akun mengikuti server: simulasi syafawi khusus yang pernah membeli token (canSyafawi), harga talkhis member (MEMBER_PRICE).
  const bagian = [
    [t('Belajar dibantu AI'), [
      [t('Token AI'), gratis, gratis, formatTokens(pack.tokens)],
      [t('Tanya tutor'), ...hitung('tutor', '±{n} pesan')],
      [t('Ringkasan, kuis, flashcard'), ...hitung('buat', '±{n} kali')],
      [t('Live Caption kuliah'), live(g), live(g), live(p)],
      [t('Talkhis muqarrarmu'), ...hitung('talkhis', '±{n} kitab')],
      [t('Simulasi ujian syafawi'), false, false, true],
    ]],
    [t('Bekal muqarrar Al-Azhar'), [
      [t("Maddah S1 + Ma'had"), t('2 maddah'), semua, semua],
      [t('Prompt siap pakai'), t('2 maddah'), CATALOG.prompts, CATALOG.prompts],
      [t('Bank soal imtihan'), t('2 soal'), t('Semua'), t('Semua')],
      [t('Siap Imtihan & 4 madzhab'), false, true, true],
      [t('Beli di Bank Talkhis'), t('Harga biasa'), 'Rp5.000', tokens.dua ? t('{n} bulan', { n: pack.months }) : 'Rp5.000'],
    ]],
  ];
  const sel = 'px-1 md:px-4 text-center align-middle';
  return (
    <div className="max-w-4xl mx-auto" data-tabel-paket>
      <div className="text-center mb-7">
        <h2 className="font-display text-2xl md:text-4xl font-semibold text-ink leading-tight">{t('Bandingkan paketnya')}</h2>
        {kali >= 2 && <p className="text-[15px] md:text-base text-ink-muted mt-2">{t('Token {name} {n}× lebih banyak dari akun gratis.', { name: pack.name, n: kali })}</p>}
      </div>
      <div className="card-glass-strong overflow-hidden">
        <table className="w-full table-fixed border-separate border-spacing-0">
          <colgroup><col className="w-[29%] md:w-[34%]"/><col className="w-[20%]"/><col className="w-[20%]"/><col/></colgroup>
          <thead>
            <tr>
              <th scope="col" className="text-left"><span className="sr-only">{t('Fitur')}</span></th>
              <th scope="col" className={`${sel} py-5 font-normal`}>
                <span className="block text-[13px] md:text-base font-semibold text-ink leading-tight">{t(tokens.freeName)}</span>
                <span className="block text-[13px] md:text-sm text-ink-muted mt-1.5">Rp0</span>
              </th>
              <th scope="col" className={`${sel} py-5 font-normal`}>
                <span className="block text-[13px] md:text-base font-semibold text-ink leading-tight">Library</span>
                <span className="block text-[13px] max-[380px]:text-xs md:text-sm text-ink-muted mt-1.5 whitespace-nowrap">{harga(LIBRARY_PRICE_IDR)}</span>
              </th>
              <th scope="col" className={`${sel} py-5 font-normal bg-emerald-500`}>
                <span className="block text-xs md:text-[13px] font-medium text-black/75">{t('Paling lengkap')}</span>
                <span className="block text-[15px] md:text-xl font-semibold text-black leading-tight mt-0.5">{pack.name}</span>
                <span className="block text-base md:text-xl font-semibold text-black mt-1.5 whitespace-nowrap">{harga(price)}</span>
                {normal > price && <s className="block text-[13px] text-black/70">{harga(normal)}</s>}
              </th>
            </tr>
          </thead>
          {bagian.map(([judul, baris]) => (
            <tbody key={judul}>
              <tr>
                <th scope="colgroup" colSpan={3} className="text-left text-sm md:text-base font-semibold text-ink px-3 md:px-6 pt-6 pb-2">{judul}</th>
                <td className={UTAMA}/>
              </tr>
              {baris.map(([label, ...nilai]) => (
                <tr key={label}>
                  <th scope="row" className="text-left font-normal text-ink text-[13px] md:text-[15px] leading-snug pl-3 pr-1 md:px-6 py-2.5 md:py-3 border-t border-white/5">{label}</th>
                  {nilai.map((v, i) => <td key={i} className={`${sel} py-2.5 md:py-3 border-t border-t-white/5 ${i === 2 ? UTAMA : ''}`}><Isi v={v} utama={i === 2}/></td>)}
                </tr>
              ))}
            </tbody>
          ))}
        </table>
        {!paid && (
          <div className="p-4 md:p-6 border-t border-emerald-500/40 bg-emerald-500/10">
            <button type="button" onClick={onAmbil} className="btn btn-primary w-full md:max-w-md md:flex md:mx-auto justify-center py-4 text-base font-semibold" data-tabel-ambil>{t('Ambil {name} · {price}', { name: pack.name, price: harga(price) })}</button>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-x-6 gap-y-1 mt-3 text-sm">
              {!tokens.dua && <button type="button" onClick={onKecil} className="text-ink-muted hover:text-ink underline underline-offset-4 py-2" data-tabel-kecil>{t('Cukup yang kecil? {name} {price}, {n} token', { name: tokens.small.name, price: harga(tokens.small.price), n: formatTokens(tokens.small.tokens) })}</button>}
              <button type="button" onClick={onFree} disabled={freeBusy} className="text-ink-muted hover:text-ink underline underline-offset-4 py-2 disabled:opacity-60">{t('Coba gratis dulu')}</button>
            </div>
          </div>
        )}
      </div>
      <p className="text-[13px] text-ink-muted text-center mt-4 max-w-2xl mx-auto leading-relaxed">{t('Jumlahnya perkiraan, kalau semua token dipakai untuk satu hal itu saja. Boleh dicampur, dan token tidak hangus.')}</p>
    </div>
  );
};
