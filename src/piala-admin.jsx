/* Panitia Piala Talqeeh Boardgame di Admin > Mitra: peserta per jurusan, menggugurkan akun, urutan papan final, dan mengesahkan juara.
   Server: piala-admin, piala-ubah, piala-sahkan (api/admin-members.js). `call(aksi, isi)` sama dengan yang dipakai AdminMisi. */
import React, { useEffect, useState } from 'react';
import { JURUSAN, MADDAH, PIALA } from './piala-config.js';

/* Link grup WhatsApp peserta. Tersimpan di server dan hanya dikirim ke akun yang terdaftar (api/_lib/piala-grup.js). */
const LinkGrup = ({ link, onSimpan }) => {
  const [isi, setIsi] = useState(link || '');
  useEffect(() => { setIsi(link || ''); }, [link]);
  return (
    <form className="rounded-xl bg-white/5 p-4" data-admin-grup-piala onSubmit={e => { e.preventDefault(); onSimpan(isi.trim()); }}>
      <label htmlFor="grup-piala" className="font-semibold text-ink">Grup WhatsApp peserta</label>
      <p className="mt-1 text-sm text-ink-muted">{link ? 'Pengumumannya tampil di akun semua peserta. Kosongkan lalu simpan untuk mematikannya.' : 'Belum diisi, jadi pengumumannya belum tampil di akun peserta.'}</p>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row"><input id="grup-piala" type="url" inputMode="url" value={isi} onChange={e => setIsi(e.target.value)} placeholder="https://chat.whatsapp.com/..." className="min-w-0 flex-1 rounded-lg bg-night-800 px-3 py-2.5 text-sm text-ink"/><button type="submit" className="btn btn-primary justify-center" disabled={isi.trim() === (link || '')}>Simpan link</button></div>
    </form>
  );
};

export const AdminPiala = ({ call }) => {
  const [d, setD] = useState(null), [kode, setKode] = useState(JURUSAN[0].kode), [galat, setGalat] = useState(''), [kabar, setKabar] = useState('');
  const muat = async () => { try { const x = await call('piala-admin'); setD(x?.data || x); } catch (e) { setGalat(e.message || 'Belum bisa dimuat'); } };
  const kerja = async (aksi, isi, tanya) => { if (tanya && !window.confirm(tanya)) return; setGalat(''); setKabar(''); try { await call(aksi, isi); setKabar('Tersimpan.'); await muat(); } catch (e) { setGalat(e.message || 'Gagal disimpan'); } };
  useEffect(() => { muat(); }, []);
  if (!d) return <p className="text-sm text-ink-muted">{galat || 'Memuat Piala Boardgame…'}</p>;
  if (d.belum) return <p className="text-sm text-ink-muted">Tabel Piala Boardgame belum dibuat. Jalankan migrations/piala_boardgame.sql di Supabase.</p>;
  const x = d.jurusan[kode], j = JURUSAN.find(q => q.kode === kode), kurang = MADDAH.length + JURUSAN.length - d.materi.length, finalis = x.peserta.filter(b => b.finalis);
  return (
    <section className="space-y-4" data-admin-piala>
      <h2 className="text-lg font-semibold text-ink">Piala Boardgame</h2>
      {kurang > 0 && <p className="text-sm text-gold-400">Isi soalnya belum lengkap: {d.materi.length} dari {MADDAH.length + JURUSAN.length} set sudah masuk.</p>}
      <LinkGrup link={d.grup} onSimpan={link => kerja('piala-grup', { link })}/>
      <div className="flex flex-wrap gap-2">{JURUSAN.map(q => <button key={q.kode} type="button" onClick={() => setKode(q.kode)} aria-pressed={q.kode === kode} className={`btn ${q.kode === kode ? 'btn-primary' : 'btn-ghost'}`}>{q.nama} ({d.jurusan[q.kode].peserta.length})</button>)}</div>
      {galat && <p role="alert" className="text-sm text-rose-300">{galat}</p>}{kabar && <p role="status" className="text-sm text-emerald-400">{kabar}</p>}
      <div className="rounded-xl bg-white/5 p-4">
        <h3 className="font-semibold text-ink">Final {j.nama}, {PIALA.finalLabel} pukul {j.jam}</h3>
        {!finalis.length ? <p className="mt-1 text-sm text-ink-muted">Belum ada yang mencapai {PIALA.poinFinalis} poin.</p> : <ul className="mt-2 space-y-2">{finalis.map(b => (
          <li key={b.member_code} className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink"><span className="min-w-0 flex-1">{b.nama || b.member_code} <small className="text-ink-muted">{b.member_code}</small></span><span className="text-ink-muted">Jawaban final {b.final_poin} poin</span>
            <label className="flex items-center gap-2 text-ink-muted">Urutan papan<select className="rounded-lg bg-night-800 px-2 py-1.5 text-ink" value={b.final_urutan || ''} onChange={e => kerja('piala-ubah', { code: b.member_code, urutan: Number(e.target.value) || null })}><option value="">-</option>{[1, 2, 3, 4].map(n => <option key={n} value={n}>{n}</option>)}</select></label>
            {b.juara && <b>Juara {b.juara}</b>}</li>
        ))}</ul>}
        {x.final.urut.length > 0 && <><p className="mt-3 text-sm text-ink-muted">Nilai akhir: {x.final.urut.map((b, i) => `${i + 1}. ${b.nama || b.member_code} (${b.nilai})`).join(', ')}{x.final.bentrok ? '. Ada urutan papan yang sama, betulkan dulu.' : ''}</p>
          <button type="button" className="btn btn-gold mt-3" onClick={() => kerja('piala-sahkan', { jurusan: kode }, `Sahkan juara ${j.nama}? Token juara 2 sampai 4 langsung dikirim ke akunnya.`)}>Sahkan juara {j.nama}</button></>}
      </div>
      <ol className="divide-y divide-white/10">{x.peserta.map(b => <li key={b.member_code} className="flex items-center gap-3 py-2 text-sm text-ink"><span className="w-7 tabular-nums text-ink-muted">{b.pos}</span><span className="min-w-0 flex-1 truncate">{b.nama || '-'} <small className="text-ink-muted">{b.member_code}, tingkat {b.tingkat}</small></span><span className="tabular-nums">{b.poin} poin, {b.benar}/{b.jawab}</span><button type="button" className="text-rose-300 hover:underline" onClick={() => kerja('piala-ubah', { code: b.member_code, gugur: true }, `Gugurkan ${b.nama || b.member_code}? Ia hilang dari papan skor.`)}>Gugurkan</button></li>)}</ol>
      {d.gugur.length > 0 && <p className="text-sm text-ink-muted">Digugurkan: {d.gugur.map(b => <button key={b.member_code} type="button" className="mr-3 underline" onClick={() => kerja('piala-ubah', { code: b.member_code, gugur: false }, `Kembalikan ${b.nama || b.member_code}?`)}>{b.nama || b.member_code}</button>)}</p>}
    </section>
  );
};
