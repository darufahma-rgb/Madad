/* Chat di ruang online Talqeeh Boardgame: tombolnya di papan, ruang tunggu, dan layar juara. Pesannya lewat saluran ruangnya sendiri
   (monopoli-ruang.js) dan hanya ada di memori HP yang sedang di ruang itu.

   Panelnya di kiri dan kolom tulisnya di atas, karena di situ papan ketik HP tidak pernah menutupinya: saat HP dimiringkan yang tertutup
   bagian bawah, dan saat iPhone dipegang tegak (panggungnya diputar) yang tertutup bagian kanan. */
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { t } from './i18n.js';
import { IkonPetak, Wajah } from './monopoli-art.jsx';
import { warnaTim } from './kompetisi-art.jsx';
import { useRuang } from './monopoli-ruang.jsx';
import { PANJANG_CHAT } from './monopoli-ruang.js';

const CEPAT = () => [t('Yalla, giliranmu!'), t('Bentar, ya'), t('Lagi shalat dulu'), t('Soalnya susah!'), t('Semangat!'), t('Main lagi, yuk!')];

// Memanggil `f` dengan pesan yang datang sejak komponennya tampil.
export const useChatBaru = (ruang, f) => {
  const batas = useRef(ruang?.chatKe || 0);
  useEffect(() => { if (!ruang) return; const baru = ruang.chat.filter(c => c.no > batas.current); batas.current = ruang.chatKe; if (baru.length) f(baru); }, [ruang?.chatKe]);
};

// Tinggi yang tersisa di atas papan ketik HP, atau null kalau tidak ada yang tertutup. Di panggung yang diputar papan ketiknya di kanan, jadi
// tinggi panelnya tidak berubah.
const useSisaLayar = (ref) => {
  const [sisa, setSisa] = useState(null);
  useEffect(() => {
    const v = window.visualViewport; if (!v) return;
    const ukur = () => { const layar = ref.current?.closest('.mp-layar'); if (!layar || layar.dataset.putar) return setSisa(null); const k = layar.getBoundingClientRect(), n = v.offsetTop + v.height - k.top; setSisa(v.scale < 1.05 && n < k.height - 80 ? Math.max(130, Math.round(n)) : null); };
    ukur(); v.addEventListener('resize', ukur); v.addEventListener('scroll', ukur); return () => { v.removeEventListener('resize', ukur); v.removeEventListener('scroll', ukur); };
  }, []);
  return sisa;
};

const Panel = ({ ruang, giliranku, onTutup }) => {
  const [isi, setIsi] = useState(''), [galat, setGalat] = useState(''), ref = useRef(null), tutup = useRef(onTutup); tutup.current = onTutup;
  useEffect(() => {
    const luar = (e) => { if (!ref.current?.contains(e.target) && !e.target.closest?.('[data-chat]')) tutup.current(); }, esc = (e) => { if (e.key === 'Escape') tutup.current(); };
    window.addEventListener('pointerdown', luar); window.addEventListener('keydown', esc); return () => { window.removeEventListener('pointerdown', luar); window.removeEventListener('keydown', esc); };
  }, []);
  useEffect(() => { ruang.bacaChat(); }, [ruang.chatKe]);
  const kirim = (x) => { const r = ruang.kirimChat(x); setGalat(r === 'putus' ? t('Belum terkirim, sambunganmu lagi putus.') : r === 'cepat' ? t('Pelan-pelan, tunggu sebentar.') : ''); return r === 'terkirim'; };
  const pesan = ruang.chat.filter(c => !ruang.dibisukan.has(c.id)), teman = ruang.temanChat, sisa = useSisaLayar(ref), daftar = useRef(null), diBawah = useRef(true), akhir = pesan[pesan.length - 1];
  // Selalu ke pesan terakhir, kecuali pemiliknya sedang menggulir ke atas membaca yang lama.
  useLayoutEffect(() => { const el = daftar.current; if (el && (diBawah.current || akhir?.aku)) el.scrollTop = el.scrollHeight; }, [akhir?.no, pesan.length, sisa, galat]);
  return (
    <aside className="mp-obrolan" ref={ref} role="dialog" aria-label={t('Chat')} data-obrolan data-mengetik={sisa != null || undefined} style={sisa != null ? { bottom: 'auto', height: sisa } : undefined}>
      <header className="mp-kepala"><h2>{t('Chat')}</h2>{giliranku && <button type="button" className="giliran" data-giliran-chat onClick={onTutup}>{t('Giliranmu main!')}</button>}<button type="button" className="mp-bulat" data-tutup-chat aria-label={t('Tutup')} onClick={onTutup}><IkonPetak nama="silang"/></button></header>
      <form onSubmit={e => { e.preventDefault(); if (isi.trim() && kirim(isi)) setIsi(''); }}>
        <input type="text" className="mp-isian" data-tulis-chat aria-label={t('Tulis pesan')} placeholder={t('Tulis pesan')} autoComplete="off" enterKeyHint="send" dir="auto" maxLength={PANJANG_CHAT} value={isi} onChange={e => { setIsi(e.target.value); setGalat(''); }}/>
        <button type="submit" className="mp-btn hijau" data-kirim-chat aria-label={t('Kirim')} disabled={!isi.trim()}><IkonPetak nama="kirim"/></button>
      </form>
      {galat && <p className="galat" role="alert">{galat}</p>}
      <div className="cepat" role="group" aria-label={t('Pesan cepat')}>{CEPAT().map((x, i) => <button key={i} type="button" data-chat-cepat={i} onClick={() => kirim(x)}>{x}</button>)}</div>
      <div className="daftar" ref={daftar} onScroll={e => { const el = e.currentTarget; diBawah.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40; }} role="log" aria-label={t('Pesan')} tabIndex={0}>
        {pesan.length ? pesan.map(c => <div key={c.no} className="pesan" data-pesan={c.no} data-aku={c.aku || undefined} style={{ '--w': warnaTim(c.kode) }}><span className="foto"><Wajah p={c.p}/></span><p><b>{c.aku ? t('Kamu') : c.nama}</b><span dir="auto">{c.teks}</span></p></div>)
          : <p className="kosong">{t('Belum ada pesan. Yang kalian tulis hanya kelihatan di ruang ini dan tidak disimpan.')}</p>}
      </div>
      {teman.length > 0 && <footer role="group" aria-label={t('Bisukan pesan')}><b>{t('Bisukan')}</b>{teman.map(o => <button key={o.id} type="button" data-bisukan={o.nama} aria-pressed={ruang.dibisukan.has(o.id)} aria-label={ruang.dibisukan.has(o.id) ? t('Tampilkan lagi pesan {nama}', { nama: o.nama }) : t('Bisukan pesan {nama}', { nama: o.nama })} onClick={() => ruang.bisukanChat(o.id)}><IkonPetak nama={ruang.dibisukan.has(o.id) ? 'bisu' : 'suara'}/><span>{o.nama}</span></button>)}</footer>}
    </aside>
  );
};

/* `cuplik`: pesan yang baru masuk ikut tampil di bawah tombolnya. Di papan tidak perlu, karena muncul di samping pemainnya. */
export const TombolChat = ({ ruang, giliranku, cuplik }) => {
  useRuang(ruang);
  const [buka, setBuka] = useState(false), [baru, setBaru] = useState(null), ref = useRef(null), n = ruang.chatBelum;
  useChatBaru(ruang, b => { const x = b.filter(c => !c.aku).pop(); if (x && cuplik) setBaru(x); });
  useEffect(() => { if (!baru) return; const id = setTimeout(() => setBaru(null), 5000); return () => clearTimeout(id); }, [baru]);
  return (
    <div className="mp-chat" ref={ref}>
      <button type="button" className="mp-bulat" data-chat aria-expanded={buka} aria-label={n ? t('Chat, {n} pesan baru', { n }) : t('Chat')} onClick={() => { setBuka(!buka); setBaru(null); }}><IkonPetak nama="chat"/>{n > 0 && <i className="belum" data-belum={n}>{n > 9 ? '9+' : n}</i>}</button>
      {baru && !buka && <span className="cuplik" role="status" key={baru.no}><b>{baru.nama}</b><span dir="auto">{baru.teks}</span></span>}
      {buka && createPortal(<Panel ruang={ruang} giliranku={giliranku} onTutup={() => setBuka(false)}/>, ref.current?.closest('.mp-layar') || document.body)}
    </div>
  );
};
