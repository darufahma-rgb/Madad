import React, { useState, useEffect } from 'react';
/* Talqeeh, daftar periksa panitia workshop (publik, tanpa login): talqeeh.id/panitia.
   Centangan disimpan di browser masing-masing orang (localStorage), tidak dikirim ke server dan tidak dibagikan antar panitia. */

const PANITIA_GROUPS = [
  { id: 'malam', title: 'Malam sebelum acara', when: 'Minggu, 6 Desember', items: [
    ['Coba daftar satu kali sampai lunas', 'Pakai akun Google percobaan di halaman talqeeh.id/event. Pastikan statusnya berubah lunas dan muncul di tab Peserta Workshop di admin.', true],
    ['Cek saldo token peserta percobaan', 'Setelah lunas, saldonya harus 10.000 token. Kalau 0, sesi praktik akan macet; kabari Bang Daru.', true],
    ['Siapkan data peserta Pound Mesir', 'Rekening dan cara bayar 360 LE harus sudah dikirim ke calon peserta. Yang bayar langsung ke panitia ditandai lunas manual di admin.', true],
    ['Cocokkan jumlah pendaftar dengan kuota 50', 'Buka tab Peserta Workshop. Pendaftar yang belum lunas dihubungi hari ini.'],
    ['Buka slide dari HP dan laptop', 'talqeeh.id/event-imtihan. Muat ulang dua kali supaya versi terbaru terpakai, lalu coba satu sesi sampai slide terakhir.'],
    ['Coba satu PDF kitab di AI Partner', 'Unggah PDF kitab yang biasa dipakai peserta dan lihat apakah teksnya terbaca. Kalau hasilnya simbol acak, siapkan foto halaman sebagai cadangan.', true],
    ['Cek ulang kutipan riset di slide', 'Nama peneliti dan tahun di slide “Kata riset” ditulis dari ingatan. Cocokkan ke sumbernya, atau sebut tanpa nama dan tahun.'],
    ['Isi daya semua perangkat', 'Laptop pemateri, pengisi daya, kabel HDMI atau adaptor, dan pointer.'],
  ]},
  { id: 'pagi', title: 'Pagi hingga siang hari-H', when: 'Senin, sebelum 13.00', items: [
    ['Kirim pengingat ke semua peserta lunas', 'Isi: jam registrasi 13.30, lokasi 302Labs, bawa laptop atau HP yang terisi daya, bawa satu bab muqarrar (PDF atau foto halaman).'],
    ['Minta peserta login Google di talqeeh.id sebelum datang', 'Dengan akun yang dipakai mendaftar, supaya token latihan langsung terlihat.'],
    ['Siapkan konsumsi', 'Air mineral dan roti untuk 50 orang.'],
    ['Siapkan hotspot cadangan', 'Banyak peserta mengunggah PDF bersamaan; Wi-Fi tempat bisa lambat.'],
    ['Cetak atau siapkan daftar hadir', 'Nama sesuai tab Peserta Workshop, dengan kolom tanda tangan.'],
  ]},
  { id: 'registrasi', title: 'Registrasi', when: '13.30–14.00', items: [
    ['Meja registrasi berdiri dan daftar hadir siap', ''],
    ['Cocokkan nama peserta dengan daftar lunas', 'Yang tidak ada di daftar: cek status di admin, atau tandai manual kalau terbukti sudah membayar langsung.'],
    ['Pastikan setiap peserta bisa login Google', 'Peserta yang belum punya akun diarahkan membuat akun gratis dulu.'],
    ['Bagikan alamat slide dan Wi-Fi', 'Tampilkan di layar: talqeeh.id/event-imtihan.'],
    ['Pasang layar dan suara', 'Uji proyektor, suara, dan mikrofon sebelum 14.00.'],
  ]},
  { id: 'acara', title: 'Selama acara', when: '14.00–17.00', items: [
    ['14.00 · Pembuka', 'Buka talqeeh.id/event-imtihan/pembuka.'],
    ['14.10 · Sesi 1, AI untuk Persiapan Imtihan', '30 menit. /event-imtihan/sesi-1.'],
    ['14.40 · Sesi 2, Strategi Belajar Efektif dengan AI', '30 menit. /event-imtihan/sesi-2. Lima prompt siap salin ada di sesi ini.'],
    ['15.10 · Sesi 3, Praktik Langsung Talqeeh.id', '70 menit, bagian terpanjang. /event-imtihan/sesi-3. Peragakan dulu di layar, baru peserta mengikuti.'],
    ['Panitia pendamping berkeliling selama praktik', 'Bantu peserta yang gagal login, kehabisan token, atau PDF-nya tidak terbaca. Catat setiap kendala.'],
    ['16.20 · Sesi 4, Simulasi dan Evaluasi', '25 menit. /event-imtihan/sesi-4.'],
    ['16.45 · Tanya jawab dan penutupan', '15 menit. /event-imtihan/penutup. Slide cadangan ada di /event-imtihan/tanya-jawab.'],
  ]},
  { id: 'setelah', title: 'Setelah acara', when: 'Malam itu dan besoknya', items: [
    ['Kirim terima kasih dan alamat slide ke grup peserta', 'talqeeh.id/event-imtihan.'],
    ['Kumpulkan catatan kendala', 'Tulis di tab Kendala & Keluhan di admin Talqeeh: apa yang gagal, siapa yang kena, dan apa solusinya.'],
    ['Cocokkan daftar hadir dengan daftar lunas', 'Peserta lunas yang tidak hadir perlu dihubungi.'],
    ['Rapikan bukti pembayaran Pound Mesir', 'Pastikan semua yang bayar langsung sudah ditandai lunas di admin.'],
  ]},
];

const PANITIA_KEY = 'daftar-periksa-panitia-v1';
const readChecked = () => { try { return JSON.parse(localStorage.getItem(PANITIA_KEY) || '{}') || {}; } catch { return {}; } };

const PANITIA_FACTS = [
  ['Hari', 'Senin, 7 Desember 2026'],
  ['Jam (Kairo)', 'Registrasi 13.30, acara 14.00–17.00'],
  ['Tempat', "302Labs, Rabi'ah Adawiyah, dekat Wisma Nusantara"],
  ['Kuota dan biaya', '50 peserta · Rp120.000 atau 360 LE'],
  ['Slide materi', 'talqeeh.id/event-imtihan'],
  ['WA panitia', '+62 813-1150-6025'],
];

const PanitiaPage = () => {
  const [checked, setChecked] = useState(readChecked);
  useEffect(() => {
    // Halaman kerja internal: jangan diindeks mesin pencari.
    const meta = document.createElement('meta');
    meta.name = 'robots'; meta.content = 'noindex';
    document.head.appendChild(meta);
    return () => { meta.remove(); };
  }, []);
  const persist = (next) => { setChecked(next); try { localStorage.setItem(PANITIA_KEY, JSON.stringify(next)); } catch {} };
  const toggle = (id) => { const next = { ...checked }; if (next[id]) delete next[id]; else next[id] = 1; persist(next); };
  const all = PANITIA_GROUPS.flatMap(g => g.items.map((_, i) => `${g.id}-${i}`));
  const done = all.filter(id => checked[id]).length;
  const pct = all.length ? Math.round(done / all.length * 100) : 0;

  return (
    <div className="container-x py-8 md:py-12" data-panitia>
      <div className="max-w-3xl mx-auto">
        <div className="text-xs uppercase tracking-[0.22em] text-gold-400 mb-2">Khusus panitia</div>
        <h1 className="font-display text-3xl md:text-4xl font-semibold text-ink mb-2">Daftar periksa panitia</h1>
        <p className="text-ink-muted mb-6">Workshop “Menuju Imtihan: Belajar Efektif dengan AI”. Centangan tersimpan di perangkatmu sendiri dan tidak dibagikan ke panitia lain.</p>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5 mb-6">
          {PANITIA_FACTS.map(([k, v]) => (
            <div key={k} className="rounded-xl bg-white/[0.04] border border-white/8 px-3.5 py-2.5 min-w-0">
              <div className="text-[11px] uppercase tracking-wider text-ink-soft">{k}</div>
              <div className="text-sm text-ink break-words">{v}</div>
            </div>
          ))}
        </div>

        <a href="/admin#/admin/workshop" onClick={(e) => { e.preventDefault(); window.location.href = '/admin#/admin/workshop'; }} className="flex items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 mb-4 hover:bg-emerald-500/15" data-panitia-checkin>
          <span className="min-w-0"><b className="block text-emerald-200">Daftar hadir peserta (check-in)</b><span className="block text-xs text-ink-muted">Buka tab Peserta Workshop, pilih “Check-in hari-H”. Perlu masuk admin Talqeeh.</span></span>
          <span className="text-emerald-200 flex-shrink-0">Buka →</span>
        </a>

        <div className="sticky top-14 z-20 -mx-1 px-1 py-3 mb-2 backdrop-blur" style={{ background: 'var(--bg-0, rgba(12,12,12,0.92))' }}>
          <div className="flex items-baseline justify-between text-sm text-ink-muted">
            <span><b className="text-ink num">{done}</b> dari <b className="text-ink num">{all.length}</b> selesai</span>
            <span className="num">{pct}%</span>
          </div>
          <div className="h-1.5 rounded-full bg-white/10 mt-1.5 overflow-hidden"><div className="h-full bg-emerald-400 transition-all" style={{ width: `${pct}%` }}/></div>
          <button onClick={() => persist({})} className="mt-2 text-xs text-ink-soft hover:text-ink underline">Kosongkan centangan</button>
        </div>

        {PANITIA_GROUPS.map(g => {
          const ids = g.items.map((_, i) => `${g.id}-${i}`);
          return (
            <section key={g.id} className="mt-7">
              <div className="flex items-baseline justify-between gap-3 flex-wrap mb-2">
                <h2 className="font-display text-xl font-semibold text-ink">{g.title}</h2>
                <span className="text-xs font-semibold text-gold-300 bg-gold-400/10 border border-gold-400/25 rounded-full px-2.5 py-0.5">{g.when}</span>
              </div>
              <div className="text-xs text-ink-soft mb-2 num">{ids.filter(id => checked[id]).length} dari {ids.length} selesai</div>
              <ul className="rounded-2xl border border-white/10 bg-white/[0.03] overflow-hidden divide-y divide-white/8">
                {g.items.map(([text, hint, must], i) => {
                  const id = ids[i];
                  const on = !!checked[id];
                  return (
                    <li key={id}>
                      <label className="flex gap-3 px-4 py-3 cursor-pointer hover:bg-white/[0.04]">
                        <input type="checkbox" checked={on} onChange={() => toggle(id)} className="sr-only peer"/>
                        <span className={`flex-shrink-0 mt-0.5 w-5 h-5 rounded-md border-2 flex items-center justify-center peer-focus-visible:ring-2 peer-focus-visible:ring-emerald-400 ${on ? 'bg-emerald-400 border-emerald-400' : 'border-white/30'}`}>
                          {on && <svg viewBox="0 0 12 12" className="w-3 h-3" fill="none" stroke="#06140d" strokeWidth="3"><path d="M2 6.5l2.6 2.6L10 3.4"/></svg>}
                        </span>
                        <span className={`min-w-0 break-words ${on ? 'text-ink-soft line-through decoration-white/20' : 'text-ink'}`}>
                          {must && <span className="inline-block text-[10px] font-bold uppercase tracking-wide rounded px-1.5 py-px mr-1.5 align-[1px] bg-amber-500/15 text-amber-300">Wajib dicek</span>}
                          {text}
                          {hint && <span className="block text-[13px] text-ink-muted mt-0.5 no-underline">{hint}</span>}
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}

        <p className="mt-8 rounded-xl border border-white/10 border-l-4 border-l-gold-400 bg-white/[0.03] px-4 py-3 text-sm text-ink-muted">
          <b className="text-ink">Catatan.</b> “Wajib dicek” berarti hal yang hanya bisa dipastikan lewat admin Talqeeh, Supabase, atau Mayar. Kalau ada yang gagal, hubungi Bang Daru sebelum acara, bukan saat acara.
        </p>
      </div>
    </div>
  );
};

Object.assign(window, { PanitiaPage });
