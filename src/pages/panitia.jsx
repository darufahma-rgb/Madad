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
    ['Cek jadwal sholat resmi dan siapkan tempat sholat', 'Keputusan: jeda Ashar 14.40–14.50 dan acara selesai 16.50 sebelum Maghrib (≈16.55). Waktu adzan di jadwal ini perkiraan; cek di aplikasi sholat, dan pastikan ada tempat sholat serta arahnya.', true],
    ['Coba papan skor Liga Imtihan', 'Buka slide, tekan S untuk papan skor dan angka 1 sampai 4 untuk menambah poin. Atur ulang skor sebelum acara dimulai.'],
    ['Siapkan hotspot cadangan', 'Banyak peserta mengunggah PDF bersamaan; Wi-Fi tempat bisa lambat.'],
    ['Pastikan semua panitia bisa membuka check-in', 'Buka talqeeh.id/panitia dari HP masing-masing, masukkan PIN (tanya Bang Daru), dan pastikan daftar peserta muncul di kartu Check-in peserta.', true],
  ]},
  { id: 'registrasi', title: 'Registrasi', when: '13.30–14.00', items: [
    ['Meja registrasi berdiri', 'Minimal satu panitia memegang HP dengan halaman check-in terbuka di talqeeh.id/panitia.'],
    ['Check-in tiap peserta yang datang', 'Cari namanya (atau 4 digit akhir WA) lalu ketuk. Yang bertanda “belum lunas” ditanya dulu: kalau bayar di tempat, terima pembayarannya dan minta Bang Daru menandai lunas di admin. Tetap check-in supaya terhitung hadir.'],
    ['Peserta yang namanya tidak ada di daftar', 'Arahkan mendaftar dulu di talqeeh.id/event, atau catat di kertas dan kabari Bang Daru. Jangan dibiarkan tanpa dicatat.'],
    ['Pastikan setiap peserta bisa login Google', 'Peserta yang belum punya akun diarahkan membuat akun gratis dulu.'],
    ['Bagikan alamat slide dan Wi-Fi', 'Tampilkan di layar: talqeeh.id/event-imtihan.'],
    ['Bagi peserta jadi empat tim untuk Liga Imtihan', 'Per barisan tempat duduk. Minta tiap tim menyebut nama timnya; pemateri mengganti nama di papan skor (tombol S).'],
    ['Pasang layar dan suara', 'Uji proyektor, suara, dan mikrofon sebelum 14.00.'],
  ]},
  { id: 'acara', title: 'Selama acara', when: '14.00–16.50', items: [
    ['14.00 · Pembuka (Daru)', '5 menit saja. Buka talqeeh.id/event-imtihan/pembuka.'],
    ['14.05 · Pengantar: cara kerja AI (Fairuz)', '10 menit. /event-imtihan/pengantar-ai.'],
    ['14.15 · Sesi 1, AI untuk Persiapan Imtihan', '25 menit. /event-imtihan/sesi-1. Adzan Ashar sekitar 14.37, jeda dimulai 14.40.'],
    ['14.40 · Jeda dan sholat Ashar', '10 menit. Umumkan jeda dan arah tempat sholat.'],
    ['14.50 · Sesi 2, Strategi Belajar Efektif dengan AI', '25 menit. /event-imtihan/sesi-2. Lima prompt siap salin ada di sesi ini.'],
    ['15.15 · Sesi 3, Praktik Langsung Talqeeh.id', '65 menit, bagian terpanjang. /event-imtihan/sesi-3. Peragakan dulu di layar, baru peserta mengikuti.'],
    ['Panitia pendamping berkeliling selama praktik', 'Bantu peserta yang gagal login, kehabisan token, atau PDF-nya tidak terbaca. Catat setiap kendala.'],
    ['16.20 · Sesi 4, Simulasi dan Evaluasi', '18 menit. /event-imtihan/sesi-4, lalu juara Liga Imtihan.'],
    ['16.38 · Ranking 1 Imtihan', '6 menit. /event-imtihan/ranking1. Semua berdiri; bantu menghitung yang masih berdiri setelah tiap soal dan sampaikan angkanya ke pemateri.'],
    ['16.44 · Tanya jawab dan penutupan', '6 menit, selesai 16.50. /event-imtihan/penutup. Maghrib sekitar 16.55, siapkan jamaah.'],
  ]},
  { id: 'setelah', title: 'Setelah acara', when: 'Malam itu dan besoknya', items: [
    ['Kirim terima kasih dan alamat slide ke grup peserta', 'talqeeh.id/event-imtihan.'],
    ['Kumpulkan catatan kendala', 'Tulis di tab Kendala & Keluhan di admin Talqeeh: apa yang gagal, siapa yang kena, dan apa solusinya.'],
    ['Catat jumlah hadir', 'Lihat angka “Hadir x dari y pendaftar” di kartu check-in sebelum halaman ditutup, lalu laporkan ke Bang Daru. Pendaftar yang lunas tapi tidak hadir perlu dihubungi.'],
    ['Rapikan bukti pembayaran Pound Mesir', 'Pastikan semua yang bayar langsung sudah ditandai lunas di admin.'],
  ]},
];

const PANITIA_KEY = 'daftar-periksa-panitia-v1';
const TOKEN_PIN_KEY = 'talqeeh_panitia_token_pin';
const readChecked = () => { try { return JSON.parse(localStorage.getItem(PANITIA_KEY) || '{}') || {}; } catch { return {}; } };

const PANITIA_FACTS = [
  ['Hari', 'Senin, 7 Desember 2026'],
  ['Jam (Kairo)', 'Registrasi 13.30, acara 14.00–17.00'],
  ['Tempat', "302Labs, Rabi'ah Adawiyah, dekat Wisma Nusantara"],
  ['Kuota dan biaya', '50 peserta · Rp120.000 atau 360 LE'],
  ['Slide materi', 'talqeeh.id/event-imtihan'],
  ['WA panitia', '+62 813-1150-6025'],
];

const PIN_KEY = 'talqeeh_panitia_pin';
const panitiaCall = async (action, body) => {
  const r = await fetch(`/api/login?action=${action}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (r.status === 429) return { ok: false, status: 'rate_limited' };
  return d;
};

// Gerbang PIN. PIN diperiksa server; yang tersimpan di sesi browser hanya PIN yang sudah terbukti benar.
const PanitiaGate = ({ onOk }) => {
  const [pin, setPin] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); if (busy || !pin) return;
    setBusy(true); setErr('');
    const d = await panitiaCall('panitia-list', { pin }).catch(() => null);
    setBusy(false);
    if (d?.ok) { try { sessionStorage.setItem(PIN_KEY, pin); } catch {} onOk(pin, d); }
    else setErr(d?.status === 'rate_limited' ? 'Terlalu banyak percobaan salah. Coba lagi 15 menit lagi.' : d?.status === 'wrong_pin' ? 'PIN salah.' : 'Gagal memeriksa PIN. Coba lagi.');
  };
  return (
    <div className="container-x py-16 md:py-24" data-panitia-gate>
      <form onSubmit={submit} className="max-w-sm mx-auto card-glass-strong p-6 text-center">
        <div className="text-xs uppercase tracking-[0.22em] text-gold-400 mb-2">Khusus panitia</div>
        <h1 className="font-display text-2xl font-semibold text-ink mb-4">Masukkan PIN</h1>
        <input value={pin} onChange={e => setPin(e.target.value.replace(/\D/g, '').slice(0, 8))} inputMode="numeric" autoComplete="off" autoFocus placeholder="PIN"
          className="w-full text-center tracking-[0.5em] text-2xl bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-ink outline-none"/>
        {err && <div className="text-sm text-rose-300 mt-3" role="alert">{err}</div>}
        <button disabled={busy || !pin} className="btn btn-primary w-full mt-4 disabled:opacity-50">{busy ? 'Memeriksa…' : 'Masuk'}</button>
      </form>
    </div>
  );
};

// Check-in peserta hari-H: cari nama, ketuk tombol hadir; ketuk barisnya untuk melihat detail peserta.
const money = (r) => (r.currency === 'EGP' ? `${r.amount} LE` : `Rp${Number(r.amount || 0).toLocaleString('id-ID')}`);
const dt = (iso) => (iso ? new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '-');
const isFree = (r) => r.status === 'paid' && r.paid_via === 'gratis';
const payLabel = (r) => isFree(r) ? 'KURSI GRATIS' : (r.status === 'paid' ? (r.currency === 'EGP' ? 'Lunas · Pound' : 'Lunas') : (r.currency === 'EGP' ? 'Belum lunas · Pound' : 'Belum lunas'));
const VIA = { webhook: 'Mayar', status_check: 'Mayar', admin: 'ditandai admin', gratis: 'kursi gratis' };

// Tombol salin: Clipboard API, dan cadangan lewat textarea sementara untuk browser/app yang menolaknya.
const CopyBtn = ({ value, label, block = false, text = 'Salin' }) => {
  const [ok, setOk] = useState(false);
  const copy = async (e) => {
    e.stopPropagation();
    const text = String(value || '');
    let done = false;
    try { await navigator.clipboard.writeText(text); done = true; } catch {}
    if (!done) {
      try {
        const ta = document.createElement('textarea');
        ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select(); done = document.execCommand('copy'); ta.remove();
      } catch {}
    }
    if (done) { setOk(true); setTimeout(() => setOk(false), 1600); }
    else window.prompt('Salin manual:', text);
  };
  return (
    <button type="button" onClick={copy} aria-label={`Salin ${label}`} data-panitia-copy
      className={`${block ? 'rounded-xl py-2 text-sm' : 'ml-2 text-xs rounded-lg px-2.5 py-1 align-middle'} font-semibold border ${ok ? 'border-emerald-400/60 text-emerald-200 bg-emerald-500/15' : 'border-white/15 text-ink-muted hover:text-ink'}`}>
      {ok ? 'Tersalin ✓' : text}
    </button>
  );
};

// Nomor ke format internasional untuk wa.me. 08xx = Indonesia (62), 01xx 11 digit = Mesir (20); +62/+20 dipakai apa adanya.
const waNumber = (raw) => {
  let d = String(raw || '').replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  if (d.startsWith('0')) d = (/^01[0125]\d{8}$/.test(d) ? '20' : '62') + d.slice(1);
  return d;
};
const firstName = (name) => { const w = String(name || '').trim().split(/\s+/)[0] || ''; return w ? w[0].toUpperCase() + w.slice(1).toLowerCase() : ''; };
// Pesan konfirmasi kehadiran untuk pendaftar Pound Mesir, sudah disesuaikan nama dan status bayarnya.
const confirmMessage = (r) => {
  const payLine = isFree(r) ? 'Kursimu sudah dicatat gratis, jadi tidak ada biaya yang perlu dibayar.'
    : r.status === 'paid' ? 'Pembayaran 360 LE sudah tercatat lunas, jazakallahu khairan.'
    : 'Biaya 360 LE dibayar langsung ke panitia saat registrasi di tempat.';
  return `Assalamu'alaikum Kak ${firstName(r.name)}, saya dari panitia workshop "Menuju Imtihan: Belajar Efektif dengan AI" 🙏

Mau konfirmasi, besok jadi hadir?

📅 Senin, 7 Desember 2026
📍 302Labs, Rabi'ah Adawiyah (dekat Wisma Nusantara)
🕐 Registrasi 13.30, acara 14.00–17.00 waktu Kairo
💰 ${payLine}

Mohon balas "jadi" atau "tidak jadi" ya, supaya kursinya bisa kami atur. Kalau tidak jadi, kursinya kami berikan ke teman yang menunggu.

Jazakumullahu khairan 🙏`;
};

const initials = (name) => String(name || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();

const PanitiaCheckin = ({ pin, first }) => {
  const [data, setData] = useState(first || null);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('all');
  const [open, setOpen] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [err, setErr] = useState('');
  const load = async () => {
    const d = await panitiaCall('panitia-list', { pin }).catch(() => null);
    if (d?.ok) { setData(d); setErr(''); }
    else if (d?.status === 'wrong_pin') { try { sessionStorage.removeItem(PIN_KEY); } catch {} window.location.reload(); }
    else setErr('Gagal memuat daftar peserta.');
  };
  useEffect(() => { if (!first) load(); }, []);
  const patchRow = (id, patch) => setData(x => { const rows = x.rows.map(y => (y.id === id ? { ...y, ...patch } : y)); return { ...x, rows, attended: rows.filter(y => y.attended_at).length }; });
  const toggle = async (r) => {
    setBusyId(r.id); setErr('');
    // Yang tadinya ditandai tidak jadi tetapi ternyata datang: tanda tidak jadi dicabut dulu.
    if (r.declined_at && !r.attended_at) {
      const u = await panitiaCall('panitia-declined', { pin, id: r.id, attended: false }).catch(() => null);
      if (u?.ok) patchRow(r.id, { declined_at: null });
    }
    const d = await panitiaCall('panitia-attend', { pin, id: r.id, attended: !r.attended_at }).catch(() => null);
    if (d?.ok) patchRow(r.id, { attended_at: d.attended_at });
    else setErr(d?.error || 'Gagal menyimpan. Coba lagi.');
    setBusyId(null);
  };
  const toggleDeclined = async (r) => {
    setBusyId(r.id); setErr('');
    const d = await panitiaCall('panitia-declined', { pin, id: r.id, attended: !r.declined_at }).catch(() => null);
    if (d?.ok) patchRow(r.id, { declined_at: d.declined_at });
    else setErr(d?.error || 'Gagal menyimpan. Coba lagi.');
    setBusyId(null);
  };
  const toggleGroup = async (r) => {
    setBusyId(r.id); setErr('');
    const d = await panitiaCall('panitia-group', { pin, id: r.id, attended: !r.joined_group_at }).catch(() => null);
    if (d?.ok) patchRow(r.id, { joined_group_at: d.joined_group_at });
    else setErr(d?.error || 'Gagal menyimpan. Coba lagi.');
    setBusyId(null);
  };
  const setFree = async (r, free) => {
    const ask = free ? `Jadikan ${r.name} KURSI GRATIS? Tercatat lunas tanpa pemasukan dan memakai 1 kursi dari kuota.` : `Batalkan kursi gratis ${r.name}? Statusnya kembali ke belum lunas.`;
    if (!window.confirm(ask)) return;
    setBusyId(r.id); setErr('');
    const d = await panitiaCall('panitia-free', { pin, id: r.id, attended: free }).catch(() => null);
    if (d?.ok) patchRow(r.id, { status: d.status, paid_via: d.paid_via, paid_at: d.paid_at });
    else setErr(d?.error || 'Gagal menyimpan. Coba lagi.');
    setBusyId(null);
  };
  // Tambah token (PIN kedua, khusus admin/panitia yang diberi akses). PIN disimpan di sessionStorage setelah berhasil.
  const giveBonus = async (r) => {
    const amount = (data?.bonusTokens || 30000).toLocaleString('id-ID');
    let tokenPin = '';
    if (data?.tokenPinRequired) {
      try { tokenPin = sessionStorage.getItem(TOKEN_PIN_KEY) || ''; } catch {}
      if (!tokenPin) tokenPin = (window.prompt(`PIN token (khusus admin/panitia yang diberi akses) untuk menambah ${amount} token:`) || '').trim();
      if (!tokenPin) return;
    }
    if (!window.confirm(`Tambah ${amount} token ke akun ${r.name}? Hanya bisa sekali per peserta.`)) return;
    setBusyId(r.id); setErr('');
    const d = await panitiaCall('panitia-bonus', { pin, tokenPin, id: r.id }).catch(() => null);
    if (d?.ok) {
      if (tokenPin) { try { sessionStorage.setItem(TOKEN_PIN_KEY, tokenPin); } catch {} }
      patchRow(r.id, { bonus_given: true });
      window.alert(`${amount} token masuk ke akun ${r.name}.${d.balance != null ? ` Saldo sekarang ${d.balance.toLocaleString('id-ID')} token.` : ''}`);
    } else {
      if (d?.status === 'wrong_token_pin') { try { sessionStorage.removeItem(TOKEN_PIN_KEY); } catch {} }
      if (d?.already) patchRow(r.id, { bonus_given: true });
      setErr(d?.error || 'Gagal menambah token. Coba lagi.');
    }
    setBusyId(null);
  };
  const all = data?.rows || [];
  const here = all.filter(r => r.attended_at).length;
  const nDeclined = all.filter(r => r.declined_at && !r.attended_at).length;
  const expected = all.length - nDeclined;   // yang masih diharapkan hadir
  const nGroup = all.filter(r => r.joined_group_at).length;
  const nFree = all.filter(isFree).length;
  const nPaid = all.filter(r => r.status === 'paid' && !isFree(r)).length;
  const nUnpaid = all.filter(r => r.status !== 'paid').length;
  const k = q.trim().toLowerCase();
  const rows = all.filter(r => (filter === 'all' || (filter === 'here' ? r.attended_at : filter === 'nogroup' ? (!r.joined_group_at && !r.declined_at) : filter === 'declined' ? (r.declined_at && !r.attended_at) : (!r.attended_at && !r.declined_at)))
    && (!k || `${r.name} ${r.email} ${r.whatsapp}`.toLowerCase().includes(k)));
  const pct = expected ? Math.round(here / expected * 100) : 0;
  return (
    <section className="mb-12" data-panitia-checkin>
      <h2 className="font-display text-2xl lg:text-3xl font-semibold text-ink mb-4">Check-in peserta</h2>
      {!data && !err && <div className="text-sm text-ink-muted">Memuat peserta…</div>}
      {err && <div className="text-sm text-rose-300 mb-3" role="alert">{err}</div>}
      {data && !data.ready && <div className="text-sm text-amber-300">Data pendaftaran belum siap. Kabari Bang Daru.</div>}
      {data?.ready && data.attendance && data.group && !data.declined && <div className="text-sm text-amber-300 mb-3">Penanda tidak jadi belum aktif (migrations/event_declined.sql belum dijalankan). Kabari Bang Daru.</div>}
      {data?.ready && data.attendance && !data.group && <div className="text-sm text-amber-300 mb-3">Penanda grup belum aktif (migrations/event_group.sql belum dijalankan). Kabari Bang Daru.</div>}
      {data?.ready && !data.attendance && <div className="text-sm text-amber-300 mb-3">Fitur check-in belum aktif di database (migrations/event_attendance.sql belum dijalankan). Kabari Bang Daru.</div>}
      {data?.ready && (
        <div className="lg:grid lg:grid-cols-[22rem_minmax(0,1fr)] lg:gap-8 lg:items-start">
          {/* Panel kiri (laptop): ringkasan, filter, pencarian. Menempel saat halaman digulir. */}
          <aside className="lg:sticky lg:top-20 space-y-3 mb-4 lg:mb-0">
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5">
              <div className="flex items-end justify-between gap-3">
                <div><span className="font-display text-6xl font-semibold text-emerald-300 num leading-none" data-panitia-here>{here}</span><span className="text-3xl text-ink-muted num"> / {expected}</span><div className="text-sm text-ink-muted mt-2">sudah hadir dari yang masih datang{nDeclined ? ` (${nDeclined} tidak jadi)` : ''}</div></div>
                <div className="text-right"><div className="num text-2xl text-ink">{pct}%</div><div className="text-sm text-ink-muted">{expected - here} belum</div></div>
              </div>
              <div className="h-2.5 rounded-full bg-white/10 mt-4 overflow-hidden"><div className="h-full bg-emerald-400 transition-all" style={{ width: `${pct}%` }}/></div>
            </div>
            <div className="rounded-xl border border-sky-400/30 bg-sky-500/10 px-4 py-2.5 flex items-center justify-between text-sm" data-panitia-group-count>
              <span className="text-ink-muted">Sudah masuk grup event</span><span className="num font-semibold text-sky-200">{nGroup} / {all.length}</span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="rounded-xl border border-white/10 bg-white/[0.03] py-2.5"><div className="num text-lg font-semibold text-ink">{nPaid}</div><div className="text-ink-soft">Lunas</div></div>
              <div className="rounded-xl border border-yellow-300/30 bg-yellow-400/10 py-2.5"><div className="num text-lg font-semibold text-yellow-200">{nFree}</div><div className="text-ink-soft">Kursi gratis</div></div>
              <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 py-2.5"><div className="num text-lg font-semibold text-amber-200">{nUnpaid}</div><div className="text-ink-soft">Belum lunas</div></div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-1 gap-2">
              {[['all', 'Semua', all.length], ['pending', 'Belum hadir', expected - here], ['here', 'Sudah hadir', here], ['declined', 'Tidak jadi', nDeclined], ['nogroup', 'Belum masuk grup', all.filter(r => !r.joined_group_at && !r.declined_at).length]].map(([id, label, n]) => (
                <button key={id} onClick={() => setFilter(id)} className={`py-2.5 lg:py-3 lg:px-4 rounded-xl text-sm font-semibold border lg:flex lg:justify-between ${filter === id ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200' : 'border-white/12 text-ink-muted hover:text-ink'}`}><span>{label}</span><span className="num ml-1 lg:ml-0">({n})</span></button>
              ))}
            </div>
            <input value={q} onChange={e => setQ(e.target.value)} placeholder="Cari nama, email, atau nomor WA" className="w-full text-base bg-white/5 border border-white/10 rounded-xl px-4 py-3.5 text-ink outline-none"/>
            <p className="hidden lg:block text-xs text-ink-soft leading-relaxed">Menandai hadir tidak mengubah status bayar. Pelunasan ditandai di admin Talqeeh (tab Peserta Workshop). Kursi gratis bisa ditandai langsung di kartu peserta.</p>
          </aside>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start lg:items-stretch">
            {rows.map(r => {
              const on = !!r.attended_at, isOpen = open === r.id, paid = r.status === 'paid', free = isFree(r);
              return (
                <div key={r.id} className={`rounded-2xl border overflow-hidden flex flex-col ${r.declined_at && !on ? 'opacity-70 border-rose-400/30 bg-rose-500/[0.05]' : on ? 'border-emerald-500/40 bg-emerald-500/[0.07]' : free ? 'border-yellow-300/30 bg-yellow-400/[0.04]' : 'border-white/10 bg-white/[0.03]'}`} data-panitia-person>
                  <button onClick={() => setOpen(isOpen ? null : r.id)} className="flex items-start gap-3.5 w-full text-left px-4 lg:px-5 pt-4 lg:pt-5 pb-3" aria-expanded={isOpen}>
                    <span className={`flex-shrink-0 w-11 h-11 lg:w-14 lg:h-14 rounded-full flex items-center justify-center font-display font-semibold text-base lg:text-xl ${on ? 'bg-emerald-400 text-[#06140d]' : 'bg-white/10 text-ink'}`} aria-hidden="true">{initials(r.name)}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-lg lg:text-xl font-semibold text-ink leading-tight break-words">{r.name}</span>
                      <span className="mt-2 flex flex-wrap items-center gap-1.5">
                        <span className={`text-xs lg:text-sm font-semibold rounded-full px-2.5 py-0.5 border ${free ? 'border-yellow-300/70 text-yellow-200 bg-yellow-400/15' : paid ? 'border-emerald-400/40 text-emerald-200 bg-emerald-500/10' : 'border-amber-400/50 text-amber-200 bg-amber-500/10'}`} data-panitia-pay>{free ? '★ ' : ''}{payLabel(r)}</span>
                        {r.declined_at && !on && <span className="text-xs font-semibold rounded-full px-2.5 py-0.5 border border-rose-400/50 text-rose-200 bg-rose-500/15" data-panitia-declined>✕ Tidak jadi hadir</span>}
                        {r.joined_group_at && <span className="text-xs font-semibold rounded-full px-2.5 py-0.5 border border-sky-400/40 text-sky-200 bg-sky-500/10">✓ Di grup</span>}
                        {on && <span className="text-xs lg:text-sm text-emerald-300">hadir {new Date(r.attended_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</span>}
                      </span>
                      <span className="lg:hidden block text-xs text-ink-soft mt-2">{isOpen ? 'tutup detail ▲' : 'lihat detail ▼'}</span>
                    </span>
                  </button>
                  <dl className={`${isOpen ? 'grid' : 'hidden'} lg:grid px-4 lg:px-5 pb-4 pt-3 grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm lg:text-[15px] border-t border-white/8`} data-panitia-detail>
                    <dt className="text-ink-soft">WhatsApp</dt><dd className="text-ink break-all"><a href={`https://wa.me/${waNumber(r.whatsapp)}`} target="_blank" rel="noopener noreferrer" className="text-emerald-300 underline">{r.whatsapp}</a><CopyBtn value={r.whatsapp} label="nomor WhatsApp"/></dd>
                    <dt className="text-ink-soft">Email</dt><dd className="text-ink break-all">{r.email}<CopyBtn value={r.email} label="email"/></dd>
                    <dt className="text-ink-soft">Bayar</dt><dd className="text-ink">{free ? 'Kursi gratis, tidak perlu membayar.' : `${money(r)} ${r.currency === 'EGP' ? '(Pound Mesir, bayar ke panitia)' : '(Rupiah, lewat Mayar)'}`}</dd>
                    <dt className="text-ink-soft">Status</dt><dd className={paid ? 'text-emerald-300' : 'text-amber-300'}>{free ? `Kursi gratis · dicatat ${dt(r.paid_at)}` : paid ? `Lunas · ${VIA[r.paid_via] || '-'} · ${dt(r.paid_at)}` : 'Belum lunas. Tagih di tempat, lalu minta Bang Daru menandai lunas di admin.'}</dd>
                    <dt className="text-ink-soft">Mendaftar</dt><dd className="text-ink">{dt(r.created_at)}</dd>
                    {r.note && <><dt className="text-ink-soft">Catatan</dt><dd className="text-ink break-words">{r.note}</dd></>}
                  </dl>
                  {r.currency === 'EGP' && !on && !r.declined_at && (
                    <div className="px-4 lg:px-5 pb-2 mt-auto grid grid-cols-2 gap-2" data-panitia-confirm>
                      <CopyBtn value={confirmMessage(r)} label={`pesan konfirmasi ${r.name}`} block text="Salin pesan konfirmasi"/>
                      <a href={`https://wa.me/${waNumber(r.whatsapp)}?text=${encodeURIComponent(confirmMessage(r))}`} target="_blank" rel="noopener noreferrer"
                        className="rounded-xl border border-emerald-400/40 text-emerald-200 hover:bg-emerald-500/10 py-2 text-sm font-semibold text-center">Kirim lewat WA</a>
                    </div>
                  )}
                  {!on && (
                    <div className={`px-4 lg:px-5 pb-2 ${r.currency === 'EGP' && !r.declined_at ? '' : 'mt-auto'}`}>
                      <button disabled={busyId === r.id || !data.declined} onClick={() => toggleDeclined(r)} aria-pressed={!!r.declined_at} data-panitia-decline
                        className={`w-full rounded-xl border py-2 text-sm font-semibold disabled:opacity-50 ${r.declined_at ? 'border-rose-400/50 bg-rose-500/15 text-rose-200' : 'border-white/15 text-ink-muted hover:text-rose-200'}`}>
                        {r.declined_at ? '✕ Tidak jadi hadir · ketuk untuk batalkan' : 'Tandai tidak jadi hadir'}
                      </button>
                    </div>
                  )}
                  <div className={`px-4 lg:px-5 pb-2 ${(r.currency === 'EGP' && !on && !r.declined_at) || !on ? '' : 'mt-auto'}`}>
                    <button disabled={busyId === r.id || !data.group} onClick={() => toggleGroup(r)} aria-pressed={!!r.joined_group_at} data-panitia-group
                      className={`w-full rounded-xl border py-2 text-sm font-semibold disabled:opacity-50 ${r.joined_group_at ? 'border-sky-400/50 bg-sky-500/15 text-sky-200' : 'border-white/15 text-ink-muted hover:text-ink'}`}>
                      {r.joined_group_at ? '✓ Sudah masuk grup event' : 'Tandai sudah masuk grup'}
                    </button>
                  </div>
                  {data.bonusEnabled && (
                    <div className="px-4 lg:px-5 pb-2">
                      <button disabled={busyId === r.id || r.bonus_given} onClick={() => giveBonus(r)} data-panitia-bonus
                        title={r.has_account ? '' : 'Peserta ini belum punya akun Talqeeh. Minta login dulu dengan email pendaftarannya.'}
                        className={`w-full rounded-xl border py-2 text-sm font-semibold disabled:opacity-60 ${r.bonus_given ? 'border-violet-400/50 bg-violet-500/15 text-violet-200' : 'border-violet-400/40 text-violet-200 hover:bg-violet-500/10'}`}>
                        {r.bonus_given ? `✓ +${(data.bonusTokens || 30000).toLocaleString('id-ID')} token sudah diberikan` : `+${(data.bonusTokens || 30000).toLocaleString('id-ID')} token${r.has_account ? '' : ' (belum punya akun)'}`}
                      </button>
                    </div>
                  )}
                  <div className="px-4 lg:px-5 pb-3">
                    <button disabled={busyId === r.id} onClick={() => setFree(r, !free)} className={`w-full rounded-xl border py-2 text-sm font-semibold disabled:opacity-50 ${free ? 'border-white/15 text-ink-muted hover:text-ink' : 'border-yellow-300/40 text-yellow-200 hover:bg-yellow-400/10'}`} data-panitia-free>
                      {free ? 'Batalkan kursi gratis' : '★ Jadikan kursi gratis'}
                    </button>
                  </div>
                  <button disabled={busyId === r.id || !data.attendance} onClick={() => toggle(r)} aria-pressed={on} aria-label={on ? `Batalkan hadir ${r.name}` : `Tandai hadir ${r.name}`}
                    className={`block w-full py-4 text-base lg:text-lg font-bold border-t disabled:opacity-50 ${on ? 'bg-emerald-400 text-[#06140d] border-emerald-300' : 'bg-white/[0.05] text-ink border-white/10 hover:bg-white/10'}`}>
                    {on ? '✓ Hadir' : 'Tandai hadir'}
                  </button>
                </div>
              );
            })}
            {!rows.length && <div className="sm:col-span-2 rounded-2xl border border-white/10 px-4 py-6 text-center text-ink-muted">{all.length ? 'Tidak ada nama yang cocok.' : 'Belum ada pendaftar.'}</div>}
          </div>
        </div>
      )}
    </section>
  );
};

const PANDUAN_JAM = [
  ['13.00', 'Panitia tiba. HDMI ke TV, buka talqeeh.id/event-imtihan, tes dari kursi paling belakang'],
  ['13.30', 'Registrasi dan check-in di halaman ini'],
  ['14.00', 'Pembukaan (Daru, 5 menit), lalu Pengantar AI (Fairuz, 10 menit)'],
  ['14.15', 'Sesi 1 (25 menit). Adzan Ashar sekitar 14.37'],
  ['14.40', 'Jeda dan sholat Ashar. Kembali 14.50 tepat'],
  ['14.50', 'Sesi 2 (25 menit)'],
  ['15.15', 'Sesi 3 praktik di laptop (65 menit). Panitia berkeliling'],
  ['16.20', 'Sesi 4 simulasi dan evaluasi, lalu Ranking 1 (16.38) dan penutup (16.44)'],
  ['16.50', 'Selesai. Maghrib sekitar 16.55'],
];
const PANDUAN_TUGAS = [
  ['Meja registrasi', ['Buka halaman ini di HP, masukkan PIN', 'Tandai hadir, kursi gratis, dan sudah gabung grup', 'Peserta Pound yang belum lunas: tagih di tempat']],
  ['Teknis dan ruangan', ['Cek proyektor atau TV, suara, Wi-Fi, dan colokan', 'Pastikan password Wi-Fi tertulis besar di papan', 'Siapkan kursi tambahan kalau yang hadir melebihi kursi']],
  ['Papan skor Liga', ['Tulis 4 tim (Nahwu, Sharaf, Balaghah, Mantiq) dan skor di papan tulis', 'Catat poin saat pemateri menyebut "+1 tim ..."', 'Samakan dengan papan skor di slide sebelum Sesi 4']],
  ['Keliling saat praktik', ['Mulai dari peserta yang kelihatan diam atau bingung', 'Masalah login atau token kosong: pakai akun cadangan dulu, bereskan setelah acara', 'Catat kendala untuk tab Kendala di admin']],
  ['Hitung Ranking 1', ['Berdiri di lorong tengah, hitung yang masih berdiri tiap soal', 'Sebutkan angkanya ke pemateri', 'Catat nama dan tim tiga juara terakhir untuk Leaderboard']],
  ['Dokumentasi', ['Foto suasana, peserta praktik, dan juara', 'Foto bersama di akhir', 'Simpan untuk promosi acara berikutnya']],
];
const PANDUAN_CADANGAN = [
  ['Internet mati', 'Lanjut dengan slide dan game tanpa jaringan (Mitos atau fakta, Ranking 1, Liga). Praktik digeser ke akhir kalau koneksi pulih. Hotspot cadangan dipasang oleh panitia teknis.'],
  ['Waktu molor', 'Potong teori, jangan praktik. Slide yang boleh dilewati: "Lupa itu wajar" dan "Cara bertanya". Jangan memotong doa penutup.'],
  ['Kursi kurang', 'Minta yang datang awal bergeser, cari kursi tambahan, dan jangan menutup lorong tengah.'],
  ['Demo gagal', 'Pakai bab yang sudah diunggah sebelumnya atau tangkapan layar. Jangan menunggu loading di depan peserta.'],
  ['Peserta tertinggal saat praktik', 'Pasangkan dengan teman satu tim, lalu lanjut. Yang cepat selesai diarahkan ke bonus Majelis Waris.'],
];
const PANDUAN_RUANG = ['Kapasitas kursi sebenarnya (kuota 50, di foto sekitar 20–25 kursi)', 'Jumlah colokan dan terminal kabel', 'Kabel HDMI dan adaptor USB-C ke HDMI', 'Spidol untuk papan tulis', 'Tempat sholat dan jalurnya', 'Wi-Fi: password dan kekuatan sinyal', 'Lorong tengah cukup lebar untuk hitung Ranking 1'];

const PanitiaPanduan = () => (
  <section className="mb-10" data-panitia-panduan>
    <div className="flex items-end justify-between gap-3 flex-wrap mb-3">
      <h2 className="font-display text-2xl font-semibold text-ink">Panduan hari H</h2>
      <button onClick={() => window.print()} className="text-xs font-semibold rounded-full px-3 py-1 border border-white/15 text-ink-muted hover:text-ink print:hidden">Cetak halaman ini</button>
    </div>
    <div className="grid lg:grid-cols-2 gap-4">
      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
        <h3 className="font-display text-lg font-semibold text-ink mb-2">Urutan acara</h3>
        <ul className="space-y-1.5">
          {PANDUAN_JAM.map(([t, d]) => (
            <li key={t} className="flex gap-3 text-sm"><span className="num font-semibold text-gold-300 w-12 flex-shrink-0">{t}</span><span className="text-ink-muted">{d}</span></li>
          ))}
        </ul>
      </div>
      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
        <h3 className="font-display text-lg font-semibold text-ink mb-2">Survei ruangan (sebelum 13.30)</h3>
        <ul className="space-y-1.5">
          {PANDUAN_RUANG.map(t => <li key={t} className="flex gap-2 text-sm text-ink-muted"><span aria-hidden="true">▢</span><span>{t}</span></li>)}
        </ul>
      </div>
    </div>
    <h3 className="font-display text-lg font-semibold text-ink mt-5 mb-2">Tugas panitia</h3>
    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
      {PANDUAN_TUGAS.map(([title, items]) => (
        <div key={title} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          <div className="font-semibold text-ink mb-1.5">{title}</div>
          <ul className="space-y-1 list-disc pl-4 text-sm text-ink-muted">{items.map(x => <li key={x}>{x}</li>)}</ul>
        </div>
      ))}
    </div>
    <h3 className="font-display text-lg font-semibold text-ink mt-5 mb-2">Kalau ada masalah</h3>
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] divide-y divide-white/8">
      {PANDUAN_CADANGAN.map(([k, v]) => (
        <div key={k} className="px-4 py-3 text-sm"><b className="text-ink">{k}.</b> <span className="text-ink-muted">{v}</span></div>
      ))}
    </div>
  </section>
);

const PanitiaPage = () => {
  const [pin, setPin] = useState(() => { try { return sessionStorage.getItem(PIN_KEY) || ''; } catch { return ''; } });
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

  if (!pin) return <PanitiaGate onOk={(p) => setPin(p)}/>;

  return (
    <div className="container-x py-8 md:py-12" data-panitia>
      <div className="max-w-7xl mx-auto">
        <div className="text-xs uppercase tracking-[0.22em] text-gold-400 mb-2">Khusus panitia</div>
        <h1 className="font-display text-3xl md:text-4xl font-semibold text-ink mb-2">Panitia workshop</h1>
        <p className="text-ink-muted mb-6 max-w-3xl">Workshop “Menuju Imtihan: Belajar Efektif dengan AI”. Centangan tersimpan di perangkatmu sendiri dan tidak dibagikan ke panitia lain.</p>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2.5 mb-8">
          {PANITIA_FACTS.map(([k, v]) => (
            <div key={k} className="rounded-xl bg-white/[0.04] border border-white/8 px-3.5 py-2.5 min-w-0">
              <div className="text-[11px] uppercase tracking-wider text-ink-soft">{k}</div>
              <div className="text-sm text-ink break-words">{v}</div>
            </div>
          ))}
        </div>

        <PanitiaCheckin pin={pin}/>

        <PanitiaPanduan/>

        <div className="max-w-3xl mx-auto">
        <h2 className="font-display text-2xl font-semibold text-ink mb-2">Daftar periksa</h2>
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
    </div>
  );
};

Object.assign(window, { PanitiaPage });
