/* Admin > Analitik: dari mana pengunjung datang, dan pembuat link promosi yang tercatat asalnya (src/asal.js). */
import React, { useEffect, useState } from 'react';
import { NAMA_ASAL, denganAsal, rapiAsal } from './asal.js';

const HALAMAN = [['', 'Halaman depan'], ['main', 'Main 1 ronde Boardgame'], ['story', 'Bonus story Instagram'], ['piala', 'Piala Talqeeh'], ['bank-talkhis', 'Bank Talkhis (semua)']];
const PILIHAN = ['wa', 'status_wa', 'ig', 'tiktok'];
const inputCls = 'w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-ink focus:outline-none focus:border-emerald-400/50';
const rp = (n) => `Rp${Number(n || 0).toLocaleString('id-ID')}`;

const PembuatLink = () => {
  const [hal, setHal] = useState(''), [dari, setDari] = useState('wa'), [talkhis, setTalkhis] = useState([]), [hasil, setHasil] = useState('');
  useEffect(() => {
    let batal = false;
    fetch('/api/login?action=talkhis-bank', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ op: 'list' }) })
      .then(r => r.json()).then(d => { if (!batal) setTalkhis(Array.isArray(d?.items) ? d.items : []); }).catch(() => {});
    return () => { batal = true; };
  }, []);
  const kode = rapiAsal(dari), link = denganAsal(`https://talqeeh.id/${hal}`, kode);
  const salin = async () => { try { await navigator.clipboard.writeText(link); setHasil('Tersalin'); } catch { setHasil('Gagal menyalin. Salin manual dari kotak di atas.'); } };
  return (
    <div className="card-glass p-5 md:p-6" data-buat-link>
      <div className="text-sm text-ink font-medium mb-4" data-admin-sub>Bikin link promosi</div>
      <label className="block text-xs text-ink-muted mb-1.5" htmlFor="asal-hal">Halaman yang dibuka</label>
      <select id="asal-hal" className={inputCls} value={hal} onChange={e => { setHal(e.target.value); setHasil(''); }}>
        {HALAMAN.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        {talkhis.length > 0 && <optgroup label="Talkhis">{talkhis.map(x => <option key={x.slug} value={`bank-talkhis/${x.slug}`}>{x.maddah} · {x.fakultas}{x.tingkat ? ` ${x.tingkat}` : ''}</option>)}</optgroup>}
      </select>
      <label className="block text-xs text-ink-muted mt-4 mb-1.5" htmlFor="asal-dari">Disebar lewat</label>
      <div className="flex flex-wrap gap-1.5 mb-2">
        {PILIHAN.map(k => <button key={k} type="button" aria-pressed={kode === k} onClick={() => { setDari(k); setHasil(''); }} className={`text-xs px-2.5 py-1.5 rounded-lg border ${kode === k ? 'border-emerald-400/60 text-ink bg-emerald-500/15' : 'border-white/12 text-ink-muted hover:text-ink'}`}>{NAMA_ASAL[k]}</button>)}
      </div>
      <input id="asal-dari" className={inputCls} value={dari} maxLength={40} placeholder="Atau tulis sendiri, mis. wa syariah 1" onChange={e => { setDari(e.target.value); setHasil(''); }}/>
      <p className="text-[11px] text-ink-soft mt-1.5 leading-relaxed">Beri kode berbeda untuk tiap grup atau orang, supaya kelihatan siapa yang paling banyak membawa teman.</p>
      <div className="mt-4 rounded-lg bg-white/4 border border-white/8 px-3 py-2.5 text-xs text-ink break-all select-all" data-link-jadi>{link}</div>
      <div className="flex items-center gap-3 mt-3">
        <button type="button" onClick={salin} disabled={!kode} className="btn btn-primary text-sm px-4 py-2">Salin link</button>
        <span role="status" className="text-xs text-ink-muted">{kode ? hasil : 'Isi dulu disebar lewat mana.'}</span>
      </div>
    </div>
  );
};

export const AsalSection = ({ asal }) => {
  const baris = asal?.daftar || [];
  return (
    <div className="mb-10" data-admin-asal>
      <div className="text-xs uppercase tracking-[0.2em] text-gold-400 mb-3" data-admin-sub>Asal pengunjung</div>
      <div className="grid lg:grid-cols-3 gap-4 items-start">
        <div className="card-glass p-5 md:p-6 lg:col-span-2">
          <div className="text-sm text-ink font-medium mb-4" data-admin-sub>Hasil per asal di periode ini</div>
          {baris.length > 0 ? (
            <table className="w-full text-xs">
              <thead><tr className="text-ink-soft text-right">
                <th scope="col" className="text-left font-normal py-2 px-3">Asal</th><th scope="col" className="font-normal py-2 px-3">Pengunjung</th><th scope="col" className="font-normal py-2 px-3">Daftar</th><th scope="col" className="font-normal py-2 px-3">Beli</th><th scope="col" className="font-normal py-2 px-3">Total</th>
              </tr></thead>
              <tbody>{baris.map(b => (
                <tr key={b.kode} className="border-t border-white/8 text-right text-ink tabular-nums">
                  <td className="text-left font-medium py-2 px-3 break-all">{NAMA_ASAL[b.kode] || b.kode}</td><td className="px-3">{b.orang}</td><td className="px-3">{b.daftar}</td><td className="px-3">{b.beli}</td><td className="px-3 whitespace-nowrap">{rp(b.total)}</td>
                </tr>
              ))}</tbody>
            </table>
          ) : <p className="text-xs text-ink-muted leading-relaxed">Belum ada yang tercatat di periode ini. Bagikan link dari kotak "Bikin link promosi", lalu cek lagi besok.</p>}
          <p className="text-[11px] text-ink-soft mt-4 leading-relaxed">
            {asal?.tanpa > 0 && `${asal.tanpa.toLocaleString('id-ID')} pengunjung lain tidak diketahui asalnya. `}Tercatat sejak 1 Januari 2027. Instagram, TikTok, Facebook, dan mesin pencari biasanya terbaca sendiri. WhatsApp hanya terbaca kalau memakai link dari kotak ini. Pembelian dihitung ke link terakhir yang dibuka sebelum membayar, di periode yang sama.
          </p>
        </div>
        <PembuatLink/>
      </div>
    </div>
  );
};
