import React, { useState, useEffect, useRef } from 'react';
/* Talqeeh — Admin: Pemakaian AI. Siapa yang memakai AI dan berapa biayanya, diperbarui otomatis.
   Data: action ai-usage di api/admin-members.js → api/_lib/ai-usage.js (tabel ai_cost_log, satu baris per panggilan model). */

const usageCall = async (range, code) => {
  const r = await fetch('/api/admin-members', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-admin-token': sessionStorage.getItem('talqee_admin_token') || '' },
    body: JSON.stringify({ action: 'ai-usage', range, ...(code ? { code } : {}) }),
  });
  if (r.status === 401) { sessionStorage.removeItem('talqee_admin_token'); window.location.reload(); throw new Error('Sesi admin habis'); }
  let j = null;
  try { j = await r.json(); } catch {}
  if (!j || !j.ok) throw new Error((j && j.error) || `Gagal (status ${r.status})`);
  return j.data;
};

const RANGE_OPTIONS = [['1h', '1 jam'], ['today', 'Hari ini'], ['24h', '24 jam'], ['7d', '7 hari'], ['30d', '30 hari']];
const REFRESH_MS = 15000;

const kindLabel = (k) => window.AI_KIND_LABELS?.[k]?.label || k;
const kindColor = (k) => window.AI_KIND_LABELS?.[k]?.color || '#6b7280';
const usd = (n) => (n >= 1 ? `$${n.toFixed(2)}` : n >= 0.01 ? `$${n.toFixed(3)}` : n > 0 ? `$${n.toFixed(4)}` : '$0');
const shortModel = (m) => String(m || '').split('/').pop().replace(/-preview.*$/, '');
const ago = (iso) => {
  const s = Math.max(0, (Date.now() - Date.parse(iso)) / 1000);
  if (s < 60) return 'baru saja';
  if (s < 3600) return `${Math.floor(s / 60)} mnt lalu`;
  if (s < 86400) return `${Math.floor(s / 3600)} jam lalu`;
  return `${Math.floor(s / 86400)} hari lalu`;
};
const clock = (iso) => new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit' });

const who = (u) => u.code === 'ADMIN' ? 'Admin (tes & evaluasi)' : u.code === 'system' ? 'Sistem' : (u.name || u.email || u.code);
const Badge = ({ u }) => {
  if (u.code === 'ADMIN' || u.code === 'system') return null;
  const [label, cls] = u.imtihan ? ['Paket Imtihan', 'bg-amber-500/15 text-amber-200 border-amber-400/30']
    : u.trial ? ['Trial', 'bg-orange-500/15 text-orange-200 border-orange-400/30']
    : u.ai ? ['AI Partner', 'bg-emerald-500/15 text-emerald-200 border-emerald-400/30']
    : u.tier === 'free' ? ['Gratis', 'bg-white/5 text-ink-muted border-white/10']
    : ['Library', 'bg-sky-500/10 text-sky-200 border-sky-400/25'];
  return (
    <>
      <span className={`text-[10px] px-1.5 py-0.5 rounded-md border whitespace-nowrap ${cls}`}>{label}</span>
      {/* Model token: sisa saldo pemakai ini. */}
      {u.tokens != null && (
        <span className={`text-[10px] px-1.5 py-0.5 rounded-md border whitespace-nowrap ml-1 ${u.tokens > 0 ? 'bg-emerald-500/10 text-emerald-200 border-emerald-400/25' : 'bg-orange-500/10 text-orange-200 border-orange-400/25'}`}>
          🪙 {Number(u.tokens).toLocaleString('id-ID')}
        </span>
      )}
    </>
  );
};

const fmtN = (n) => Number(n || 0).toLocaleString('id-ID');
const rp = (n) => `Rp${fmtN(n)}`;
const SRC = {
  online: ['💳 bayar online', 'bg-emerald-500/15 text-emerald-200 border-emerald-400/30'],
  manual: ['🛒 bayar manual', 'bg-sky-500/15 text-sky-200 border-sky-400/30'],
  admin: ['🎁 diberi admin · tanpa nominal', 'bg-amber-500/15 text-amber-200 border-amber-400/30'],
  legacy: ['❓ pembayaran belum tercatat', 'bg-orange-500/15 text-orange-200 border-orange-400/30'],
  trial: ['trial', 'bg-white/5 text-ink-muted border-white/10'],
  free: ['akun gratis', 'bg-white/5 text-ink-muted border-white/10'],
};
const TOK_LABELS = { buy: 'dibeli', admin_sale: 'penjualan manual', admin_gift: 'hadiah admin', free: 'gratis', gift: 'hadiah Library', workshop: 'workshop', refill: 'isi ulang', convert: 'konversi' };

// Siapa pemakai ini, apa yang dia bayar, dan token yang pernah dia dapat sejak awal sampai sisa sekarang.
const UserDetail = ({ u }) => {
  if (u.code === 'ADMIN' || u.code === 'system') return null;
  const [srcLabel, srcCls] = SRC[u.src] || SRC.legacy;
  const hasTokens = u.granted != null && u.tokens != null;
  const used = hasTokens ? u.granted - u.tokens : null;
  const parts = Object.entries(u.tokSrc || {}).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  return (
    <div className="mt-1.5 space-y-1 text-[11px] leading-relaxed" data-user-detail>
      <div className="text-ink-soft break-all">
        {u.email || '—'} · {u.code}{u.wa ? ` · WA ${u.wa}` : ''}{u.since ? ` · gabung ${new Date(u.since).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}` : ''}
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <span className={`px-1.5 py-0.5 rounded-md border whitespace-nowrap ${srcCls}`}>{srcLabel}</span>
        {u.paid > 0
          ? <span className="text-ink-muted">Sudah bayar <b className="text-ink">{rp(u.paid)}</b>{u.plans?.length ? ` (${u.plans.join(', ')})` : ''}</span>
          : <span className="text-ink-soft">belum ada pembayaran tercatat</span>}
        <span className="text-ink-soft">· biaya AI di rentang ini ≈ <b className="text-ink-muted">{rp(u.costIdr)}</b></span>
      </div>
      {u.paid > 0 && u.costIdr > u.paid && <p className="text-amber-300">Perlu ditinjau: biaya AI pada rentang ini melebihi pembayaran yang tercatat. Ini belum menghitung seluruh pendapatan historis atau biaya operasional.</p>}
      {hasTokens && (
        <div className="text-ink-muted" data-token-detail>
          Token sejak awal <b className="text-ink">{fmtN(u.granted)}</b>
          {parts.length > 0 && <span className="text-ink-soft"> ({parts.map(([k, v]) => `${TOK_LABELS[k] || k} ${fmtN(v)}`).join(' · ')})</span>}
          {' → '}terpakai <b className="text-ink">{fmtN(used)}</b>{' → '}
          sisa <b className={u.tokens < 0 ? 'text-rose-300' : u.tokens === 0 ? 'text-orange-300' : 'text-emerald-300'}>{fmtN(u.tokens)}</b>
          {u.tokens < 0 && <span className="text-rose-300"> (minus: satu panggilan terakhir melebihi saldo)</span>}
        </div>
      )}
    </div>
  );
};

const KindBar = ({ byKind, total }) => (
  <div className="flex h-1.5 rounded-full overflow-hidden bg-white/5 mt-1.5">
    {Object.entries(byKind).sort((a, b) => b[1] - a[1]).map(([k, v]) => (
      <div key={k} title={`${kindLabel(k)}: ${usd(v)}`} style={{ width: `${(v / Math.max(total, 1e-9)) * 100}%`, background: kindColor(k) }}/>
    ))}
  </div>
);

/* Biaya talkhis per judul dari catatan biaya nyata, sebagai dasar menetapkan harga tetap per judul (Settings → token). */
const TalkhisCostPanel = () => {
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const load = async () => {
    setBusy(true); setError('');
    try {
      const r = await fetch('/api/admin-members', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-admin-token': sessionStorage.getItem('talqee_admin_token') || '' }, body: JSON.stringify({ action: 'talkhis-cost' }) });
      const j = await r.json();
      if (!j.ok) throw new Error(j.error || `Gagal (status ${r.status})`);
      setData(j.data);
    } catch (e) { setError(e.message); }
    setBusy(false);
  };
  const n = (v) => Number(v || 0).toLocaleString('id-ID');
  return (
    <section className="card-glass-strong p-4 md:p-5" data-talkhis-cost>
      <div className="flex items-center justify-between gap-3 flex-wrap mb-1">
        <h3 className="font-display text-lg font-semibold text-ink">Biaya talkhis per judul</h3>
        <button onClick={load} disabled={busy} className="btn btn-ghost text-xs px-3 py-1.5 disabled:opacity-50">{busy ? 'Menghitung…' : data ? 'Hitung ulang' : 'Hitung (60 hari)'}</button>
      </div>
      <p className="text-[11px] text-ink-soft mb-3">Dari catatan biaya nyata per panggilan (tulis, lengkapi, lanjutan, cek). Pemetaan, latihan, dan terjemah tidak ikut dihitung karena tidak termasuk harga per judul. Satuan token memakai tarif talkhis saat ini.</p>
      {error && <div className="text-sm text-rose-300">{error}</div>}
      {data?.missing && <p className="text-sm text-amber-300">Catatan biaya (ai_cost_log) belum ada.</p>}
      {data && !data.missing && (
        <>
          {!data.sample && <p className="text-sm text-ink-muted">Belum ada anggota dengan minimal 3 judul ditulis, jadi belum bisa dijadikan dasar harga. {data.topicsTotal ? `Ada ${n(data.topicsTotal)} judul dari anggota lain.` : ''}</p>}
          {data.sample > 0 && (
            <div className="rounded-xl bg-white/[0.04] border border-white/10 p-3.5 mb-3 text-sm space-y-1" data-talkhis-cost-summary>
              <div className="text-ink-muted">Biaya inti per judul ({data.sample} anggota, {n(data.topicsTotal)} judul): median <b className="text-ink">{n(data.perTopicTokens.p50)}</b> · persentil 90 <b className="text-ink">{n(data.perTopicTokens.p90)}</b> · tertinggi <b className="text-ink">{n(data.perTopicTokens.max)}</b> token</div>
              <div className="text-ink-muted">Harga tetap sekarang <b className="text-ink">{n(data.currentPrice)}</b> token per judul menutup <b className={data.coveredPct >= 90 ? 'text-emerald-300' : 'text-amber-300'}>{data.coveredPct}%</b> anggota.</div>
              <div className="text-ink-muted">Usulan (1,3× persentil 90): <b className="text-gold-300">{n(data.suggestedPrice)}</b> token per judul.</div>
            </div>
          )}
          <div className="divide-y divide-white/5 max-h-72 overflow-y-auto">
            {data.members.slice(0, 20).map(m => (
              <div key={m.code} className="py-2 flex items-center gap-3 text-xs">
                <span className="font-mono text-ink-muted w-28 truncate">{m.code}</span>
                <span className="text-ink-muted flex-1">{m.topics} judul · {m.completes}× lengkapi · {m.checks}× cek{m.estimated ? ` · ${m.estimated} ditaksir` : ''}</span>
                <span className={`num ${m.perTopicTokens > data.currentPrice ? 'text-rose-300' : 'text-ink'}`}>{n(m.perTopicTokens)} token/judul</span>
                <span className="text-ink-soft num w-16 text-right">${m.coreUsd.toFixed(2)}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
};

/* Per hari (hari Kairo): berapa orang memakai AI, biaya total & rata-rata per orang dalam rupiah. Ketuk hari → biaya tiap orang. */
const dayLabel = (d) => new Date(`${d}T12:00:00Z`).toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short' });
const TYPE_LABEL = { berbayar: ['Berbayar', 'bg-amber-500/15 text-amber-200 border-amber-400/30'], gratis: ['Gratis', 'bg-white/5 text-ink-muted border-white/10'], trial: ['Trial', 'bg-orange-500/15 text-orange-200 border-orange-400/30'] };
const COST_STEPS = [['0', 'Semua biaya'], ['1000', '≥ Rp1.000'], ['5000', '≥ Rp5.000'], ['20000', '≥ Rp20.000']];
const Chips = ({ value, options, onChange }) => (
  <div className="flex gap-1.5 overflow-x-auto no-scrollbar -mx-1 px-1">
    {options.map(([id, label]) => (
      <button key={id} onClick={() => onChange(id)} className={`flex-shrink-0 px-2.5 py-1 rounded-lg border text-[11px] whitespace-nowrap ${value === id ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200' : 'border-white/10 text-ink-muted hover:text-ink'}`}>{label}</button>
    ))}
  </div>
);
// Angka hari dihitung ulang dari orang yang lolos filter, supaya ringkasan dan daftar selalu cocok.
const sumDay = (people) => {
  const costs = people.map(p => p.costIdr).sort((a, b) => b - a);
  const total = costs.reduce((a, b) => a + b, 0);
  return { users: people.length, calls: people.reduce((a, p) => a + p.calls, 0), costIdr: total,
    avgIdr: people.length ? Math.round(total / people.length) : 0, medianIdr: costs.length ? costs[Math.floor(costs.length / 2)] : 0, maxIdr: costs[0] || 0 };
};
const DailyUsage = ({ daily, onPick }) => {
  const [open, setOpen] = useState(null);
  const [all, setAll] = useState(false);
  const [q, setQ] = useState('');
  const [type, setType] = useState('all');
  const [minCost, setMinCost] = useState('0');
  const [sort, setSort] = useState('cost');
  if (!daily?.length) return null;
  const needle = q.trim().toLowerCase();
  const keep = (p) => (type === 'all' || p.type === type) && p.costIdr >= Number(minCost)
    && (!needle || `${p.name} ${p.email} ${p.code}`.toLowerCase().includes(needle));
  const order = sort === 'calls' ? (a, b) => b.calls - a.calls || b.costIdr - a.costIdr : (a, b) => b.costIdr - a.costIdr;
  const days = daily.map(d => { const people = d.people.filter(keep).sort(order); return { day: d.day, people, ...sumDay(people) }; });
  const filtered = type !== 'all' || minCost !== '0' || needle;
  const totals = sumDay(days.flatMap(d => d.people));
  return (
    <section className="card-glass-strong p-3.5 md:p-5" data-daily-usage>
      <h3 className="font-display text-lg font-semibold text-ink">Pemakai & biaya per hari</h3>
      <p className="text-[11px] text-ink-soft mt-0.5 mb-3 leading-relaxed">Hari Kairo · biaya AI asli × kurs, dalam rupiah · admin & sistem tidak dihitung. Ketuk hari untuk lihat biaya tiap orang. Pilih 7/30 hari di atas untuk beberapa hari.</p>

      <div className="space-y-2 mb-3" data-daily-filters>
        <input value={q} onChange={e => setQ(e.target.value)} placeholder="Cari nama, email, atau kode…" className="w-full rounded-xl bg-white/5 border border-white/10 px-3 py-2 text-sm text-ink placeholder:text-ink-soft" aria-label="Cari pemakai"/>
        <Chips value={type} onChange={setType} options={[['all', 'Semua'], ['berbayar', 'Berbayar'], ['gratis', 'Gratis'], ['trial', 'Trial']]}/>
        <Chips value={minCost} onChange={setMinCost} options={COST_STEPS}/>
        <Chips value={sort} onChange={setSort} options={[['cost', 'Urut: biaya'], ['calls', 'Urut: pemakaian']]}/>
        {filtered && (
          <div className="flex items-center justify-between gap-2 text-[11px] text-ink-muted">
            <span>Hasil filter: <b className="text-ink">{totals.users}</b> baris orang-hari · {rp(totals.costIdr)}</span>
            <button onClick={() => { setQ(''); setType('all'); setMinCost('0'); }} className="text-emerald-300 flex-shrink-0">Hapus filter</button>
          </div>
        )}
      </div>

      <div className="space-y-1.5">
        {days.map(d => {
          const isOpen = open === d.day;
          const people = isOpen ? (all ? d.people : d.people.slice(0, 20)) : [];
          return (
            <div key={d.day} className={`rounded-xl bg-white/3 ${d.users ? '' : 'opacity-50'}`}>
              <button onClick={() => { setOpen(o => o === d.day ? null : d.day); setAll(false); }} aria-expanded={isOpen} className="w-full text-left px-3 py-2.5 hover:bg-white/6 rounded-xl" data-day={d.day}>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-medium text-ink">{dayLabel(d.day)}</span>
                  <span className="text-base font-semibold text-ink num whitespace-nowrap">{rp(d.costIdr)}</span>
                </div>
                <div className="flex items-baseline justify-between gap-2 mt-0.5 text-xs text-ink-muted num">
                  <span><b className="text-ink">{d.users.toLocaleString('id-ID')}</b> orang · {d.calls.toLocaleString('id-ID')}×</span>
                  <span className="whitespace-nowrap">rata-rata <b className="text-ink">{rp(d.avgIdr)}</b></span>
                </div>
                <div className="text-[11px] text-ink-soft mt-0.5 num">tengah-tengah {rp(d.medianIdr)} · paling besar {rp(d.maxIdr)}</div>
              </button>
              {isOpen && (
                <div className="px-2 pb-2.5 md:px-3 divide-y divide-white/5">
                  {!people.length && <p className="py-2 text-xs text-ink-muted">Tidak ada yang cocok dengan filter.</p>}
                  {people.map((p, i) => (
                    <button key={p.code} onClick={() => onPick(p.code)} className="w-full text-left py-2 flex items-center gap-2.5 hover:text-ink" data-day-person>
                      <span className="text-[11px] text-ink-soft w-5 num text-right flex-shrink-0">{i + 1}</span>
                      <span className="flex-1 min-w-0">
                        <span className="block text-sm text-ink truncate">{p.name || p.email || p.code}</span>
                        <span className="flex items-center gap-1.5 mt-0.5 text-[11px] text-ink-muted">
                          {TYPE_LABEL[p.type] && <span className={`px-1.5 py-px rounded-md border text-[10px] ${TYPE_LABEL[p.type][1]}`}>{TYPE_LABEL[p.type][0]}</span>}
                          <span className="num">{p.calls}× pakai</span>
                        </span>
                      </span>
                      <span className="text-sm font-semibold text-ink num whitespace-nowrap flex-shrink-0">{rp(p.costIdr)}</span>
                    </button>
                  ))}
                  {d.people.length > 20 && <button onClick={() => setAll(v => !v)} className="w-full text-center pt-2 text-xs text-emerald-300">{all ? 'Tampilkan 20 teratas' : `Tampilkan semua ${d.people.length} orang`}</button>}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};

const AdminAiUsage = () => {
  const [range, setRange] = useState('today');
  const [live, setLive] = useState(true);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [focus, setFocus] = useState(null);   // kode member yang aktivitasnya sedang dilihat
  const [showAll, setShowAll] = useState(false);
  const [openPage, setOpenPage] = useState(null); // fitur non-AI yang daftar pemakainya dibuka
  const [openKind, setOpenKind] = useState(null); // fitur yang daftar pemakainya sedang dibuka
  const requestId = useRef(0);
  const seen = useRef(new Set());
  const feedRef = useRef(null);
  const [fresh, setFresh] = useState(new Set());

  const load = async (r = range, f = focus) => {
    const request = ++requestId.current;
    setLoading(true);
    try {
      const d = await usageCall(r, f);
      if (request !== requestId.current) return;
      // Tandai panggilan yang baru muncul sejak pembaruan sebelumnya.
      const ids = new Set(d.feed.map(x => x.id));
      setFresh(seen.current.size ? new Set(d.feed.filter(x => !seen.current.has(x.id)).map(x => x.id)) : new Set());
      seen.current = ids;
      setData(d); setError('');
    } catch (e) { if (request === requestId.current) setError(e.message); }
    if (request === requestId.current) setLoading(false);
  };

  useEffect(() => { seen.current = new Set(); setData(null); load(range, focus); }, [range, focus]);
  useEffect(() => {
    if (!live) return;
    const t = setInterval(() => { if (document.visibilityState === 'visible') load(); }, REFRESH_MS);
    return () => clearInterval(t);
  }, [live, range, focus]);
  const pick = (code) => {
    setFocus(f => f === code ? null : code);
    setTimeout(() => feedRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  };

  const top = data?.top || [];
  const shown = showAll ? top : top.slice(0, 15);
  const feed = data?.feed || [];
  const focusUser = focus && top.find(u => u.code === focus);
  const maxCost = top[0]?.cost || 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-semibold text-ink">Pemakaian AI</h2>
          <p className="text-sm text-ink-muted mt-1">Siapa yang memakai AI dan berapa biayanya. Biaya asli per panggilan dari OpenRouter. Rentang 7/30 hari mengikuti hari kalender UTC, sama dengan Analitik; biaya mencakup catatan pasti dan taksiran saat biaya provider tidak tersedia.</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex rounded-xl border border-white/10 overflow-hidden">
            {RANGE_OPTIONS.map(([id, label]) => (
              <button key={id} onClick={() => setRange(id)}
                className={`px-3 py-1.5 text-xs ${range === id ? 'bg-emerald-500/15 text-emerald-200' : 'text-ink-muted hover:text-ink'}`}>{label}</button>
            ))}
          </div>
          <button onClick={() => setLive(v => !v)} className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs ${live ? 'border-emerald-400/40 text-emerald-200' : 'border-white/10 text-ink-muted'}`}>
            <span className={`w-2 h-2 rounded-full ${live ? 'bg-emerald-400 animate-pulse' : 'bg-white/30'}`}/>
            {live ? 'Live' : 'Jeda'}
          </button>
          <button onClick={() => load()} disabled={loading} className="btn btn-ghost !min-h-0 !py-1.5 !px-3 text-xs disabled:opacity-50">{loading ? 'Memuat…' : 'Muat ulang'}</button>
        </div>
      </div>

      {error && <div className="card-glass p-4 text-sm text-rose-300">{error}</div>}
      {!data && !error && <div className="card-glass p-6 text-sm text-ink-muted" role="status">Memuat pemakaian AI…</div>}

      {data && (
        <>
          <div className="grid grid-cols-3 gap-3">
            {[['Total biaya', usd(data.total)], ['Panggilan AI', data.calls.toLocaleString('id-ID')], ['Pemakai', data.users.toLocaleString('id-ID')]].map(([l, v]) => (
              <div key={l} className="card-glass p-4">
                <div className="text-[11px] uppercase tracking-wider text-ink-muted">{l}</div>
                <div className="font-display text-xl md:text-2xl font-semibold text-ink num mt-1">{v}</div>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-ink-soft -mt-2">
            Diperbarui {clock(data.generatedAt)}{live ? ', otomatis tiap 15 detik' : ''}. {data.capped ? 'Data dipotong di 50.000 panggilan terbaru.' : ''}
          </p>

          <DailyUsage daily={data.daily} onPick={pick}/>

          <section className="card-glass-strong p-4 md:p-5" data-by-feature>
            <div className="flex items-center justify-between mb-3 gap-2 flex-wrap">
              <h3 className="font-display text-lg font-semibold text-ink">Pemakaian per fitur</h3>
              <span className="text-[11px] text-ink-soft">Ketuk fitur untuk lihat siapa saja yang memakainya</span>
            </div>
            {!(data.byFeature || []).length && <p className="text-sm text-ink-muted">Belum ada pemakaian di rentang ini.</p>}
            <div className="space-y-1.5">
              {(data.byFeature || []).map(f => (
                <div key={f.kind} className="rounded-xl bg-white/3">
                  <button onClick={() => setOpenKind(k => k === f.kind ? null : f.kind)} className="w-full text-left px-3 py-2.5 flex items-center gap-3 hover:bg-white/6 rounded-xl" data-feature={f.kind}>
                    <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: kindColor(f.kind) }}/>
                    <span className="text-sm text-ink flex-1 min-w-0 truncate">{kindLabel(f.kind)}</span>
                    <span className="text-xs text-ink-muted num whitespace-nowrap">{f.users} orang · {f.calls.toLocaleString('id-ID')}×</span>
                    <span className="text-sm font-semibold text-ink num w-20 text-right">{usd(f.cost)}</span>
                  </button>
                  {openKind === f.kind && (
                    <div className="px-3 pb-3 pt-1 divide-y divide-white/5" data-feature-users>
                      {f.top.map(u => (
                        <button key={u.code} onClick={() => pick(u.code)} className="w-full text-left py-1.5 flex items-center gap-3 text-xs hover:text-ink">
                          <span className="text-ink truncate flex-1 min-w-0">{who(u)}<span className="text-ink-soft"> · {u.email || u.code}</span></span>
                          <span className="text-ink-muted num whitespace-nowrap">{u.calls}× · aktif {ago(u.lastAt)}</span>
                          <span className="text-ink num w-16 text-right">{usd(u.cost)}</span>
                        </button>
                      ))}
                      {f.users > f.top.length && <div className="pt-1.5 text-[11px] text-ink-soft">dan {f.users - f.top.length} orang lainnya</div>}
                    </div>
                  )}
                </div>
              ))}
            </div>
            <p className="text-[11px] text-ink-soft mt-3">Hanya fitur yang memanggil AI. Fitur lain (Majelis Waris, Bank Soal, Library, dll.) ada di bagian "Fitur tanpa AI" di bawah.</p>
          </section>

          <section className="card-glass-strong p-4 md:p-5" data-by-page>
            <div className="flex items-center justify-between mb-3 gap-2 flex-wrap">
              <h3 className="font-display text-lg font-semibold text-ink">Fitur tanpa AI</h3>
              <span className="text-[11px] text-ink-soft">Dihitung per hari: orang yang membuka atau memakai fiturnya</span>
            </div>
            {data.pages === null && <p className="text-sm text-amber-300">Pencatatan belum aktif. Jalankan migrations/feature_usage.sql di Supabase (SQL Editor), lalu angkanya mulai terkumpul.</p>}
            {data.pages && !data.pages.length && <p className="text-sm text-ink-muted">Belum ada data di rentang ini.</p>}
            <div className="space-y-1.5">
              {(data.pages || []).map(f => (
                <div key={f.feature} className="rounded-xl bg-white/3">
                  <button onClick={() => setOpenPage(k => k === f.feature ? null : f.feature)} className="w-full text-left px-3 py-2.5 flex items-center gap-3 hover:bg-white/6 rounded-xl" data-page={f.feature}>
                    <span className="text-sm text-ink flex-1 min-w-0 truncate">{f.label}</span>
                    <span className="text-xs text-ink-muted num whitespace-nowrap">{f.users} orang · {f.days.toLocaleString('id-ID')} hari-pakai</span>
                  </button>
                  {openPage === f.feature && (
                    <div className="px-3 pb-3 pt-1 divide-y divide-white/5">
                      {f.top.map(u => (
                        <div key={u.code} className="py-1.5 flex items-center gap-3 text-xs">
                          <span className="text-ink truncate flex-1 min-w-0">{who(u)}<span className="text-ink-soft"> · {u.email || u.code}</span></span>
                          <span className="text-ink-muted num whitespace-nowrap">{u.days} hari · terakhir {u.lastDay}</span>
                        </div>
                      ))}
                      {f.users > f.top.length && <div className="pt-1.5 text-[11px] text-ink-soft">dan {f.users - f.top.length} orang lainnya</div>}
                    </div>
                  )}
                </div>
              ))}
            </div>
            <p className="text-[11px] text-ink-soft mt-3">"Hari-pakai" = jumlah hari seseorang membuka fitur itu. Baris "Majelis Waris: hitungan" = yang benar-benar menghitung (memotong token), bukan sekadar membuka halaman.</p>
          </section>

          <section className="card-glass-strong p-4 md:p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display text-lg font-semibold text-ink">Pemakai terbesar</h3>
              <span className="text-[11px] text-ink-soft">Ketuk untuk lihat aktivitasnya</span>
            </div>
            {!top.length && <p className="text-sm text-ink-muted">Belum ada pemakaian AI di rentang ini.</p>}
            <div className="space-y-1.5">
              {shown.map((u, i) => (
                <button key={u.code} onClick={() => pick(u.code)}
                  className={`w-full text-left rounded-xl px-3 py-2.5 border transition ${focus === u.code ? 'border-emerald-400/40 bg-emerald-500/10' : 'border-transparent bg-white/3 hover:bg-white/6'}`}>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-ink-soft w-5 text-right num">{i + 1}</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-sm text-ink truncate">{who(u)}</span>
                        <Badge u={u}/>
                      </div>
                      <div className="text-[11px] text-ink-soft">{u.calls} panggilan · aktif {ago(u.lastAt)}</div>
                      <UserDetail u={u}/>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-semibold text-ink num">{usd(u.cost)}</div>
                      <div className="text-[10px] text-ink-soft num">{data.total ? Math.round((u.cost / data.total) * 100) : 0}%</div>
                    </div>
                  </div>
                  <div className="pl-8">
                    <div style={{ width: `${Math.max(4, (u.cost / Math.max(maxCost, 1e-9)) * 100)}%` }}><KindBar byKind={u.byKind} total={u.cost}/></div>
                    <div className="flex flex-wrap gap-x-3 gap-y-0.5 mt-1">
                      {Object.entries(u.byKind).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => (
                        <span key={k} className="text-[10px] text-ink-muted flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full" style={{ background: kindColor(k) }}/>{kindLabel(k)} {usd(v)}
                        </span>
                      ))}
                    </div>
                  </div>
                </button>
              ))}
            </div>
            {top.length > 15 && (
              <button onClick={() => setShowAll(v => !v)} className="text-xs text-emerald-300 mt-3">{showAll ? 'Tampilkan 15 teratas' : `Tampilkan semua (${top.length})`}</button>
            )}
          </section>

          <TalkhisCostPanel/>

          <section ref={feedRef} className="card-glass-strong p-4 md:p-5 scroll-mt-24">
            <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
              <h3 className="font-display text-lg font-semibold text-ink">
                Aktivitas terbaru{focusUser ? `: ${who(focusUser)}` : ''}
              </h3>
              {focus && <button onClick={() => setFocus(null)} className="text-xs text-emerald-300">Tampilkan semua orang</button>}
            </div>
            {!feed.length && <p className="text-sm text-ink-muted">Belum ada aktivitas.</p>}
            <div className="divide-y divide-white/5">
              {feed.slice(0, 120).map(x => (
                <div key={x.id} className={`flex items-start gap-3 py-2 text-sm ${fresh.has(x.id) ? 'bg-emerald-500/10 -mx-2 px-2 rounded-lg' : ''}`}>
                  <span className="w-2 h-2 rounded-full mt-1.5 flex-shrink-0" style={{ background: kindColor(x.kind) }}/>
                  <div className="min-w-0 flex-1">
                    <div className="text-ink truncate">
                      {!focus && <><span className="font-medium">{x.code === 'ADMIN' ? 'Admin' : x.name || x.code}</span> · </>}
                      {kindLabel(x.kind)}{x.detail ? <span className="text-ink-muted"> ({x.detail})</span> : ''}
                    </div>
                    <div className="text-[11px] text-ink-soft truncate">
                      {clock(x.at)} · {shortModel(x.model)} · {(x.tokens_in || 0).toLocaleString('id-ID')} masuk / {(x.tokens_out || 0).toLocaleString('id-ID')} keluar{x.estimated ? ' · biaya ditaksir' : ''}
                    </div>
                  </div>
                  <span className="text-sm text-ink num flex-shrink-0">{usd(x.cost)}</span>
                </div>
              ))}
            </div>
            {feed.length > 120 && <p className="text-[11px] text-ink-soft mt-2">Menampilkan 120 panggilan terbaru.</p>}
          </section>
        </>
      )}
    </div>
  );
};

Object.assign(window, { AdminAiUsage });
