import React, { useState, useEffect, useCallback } from 'react';
/* Talqeeh — Admin: Keuangan & Pembeli, dan Kendala & Keluhan.
   Data dari api/admin-members.js (api/_lib/admin-reports.js, ai-failures.js, issues.js). Semua definisi angka dijelaskan di layar. */

const adminCall = async (action, extra = {}) => {
  const r = await fetch('/api/admin-members', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-admin-token': sessionStorage.getItem('talqee_admin_token') || '' },
    body: JSON.stringify({ action, ...extra }),
  });
  if (r.status === 401) { sessionStorage.removeItem('talqee_admin_token'); window.location.reload(); throw new Error('Sesi admin habis'); }
  const j = await r.json().catch(() => null);
  if (!j || !j.ok) throw new Error((j && j.error) || `Gagal (status ${r.status})`);
  return j.data;
};
// Memuat satu laporan; dimuat ulang saat deps berubah.
const useReport = (action, extra, deps = []) => {
  const [state, setState] = useState({ data: null, error: '', loading: true });
  const load = useCallback(() => {
    setState(s => ({ ...s, loading: true, error: '' }));
    adminCall(action, extra).then(data => setState({ data, error: '', loading: false })).catch(e => setState({ data: null, error: e.message, loading: false }));
  }, deps);
  useEffect(() => { load(); }, [load]);
  return { ...state, reload: load };
};

const n = (v) => Number(v || 0).toLocaleString('id-ID');
const rp = (v) => `${Number(v) < 0 ? '−' : ''}Rp${n(Math.abs(Number(v) || 0))}`;
const pc = (v) => (v == null ? '—' : `${Math.round(v * 100)}%`);
const dshort = (iso) => (iso ? new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }) : '—');
const PLAN = { imtihan: 'Paket Imtihan', rombongan: 'Paket Rombongan', token: 'Paket Token', library: 'Library', library_ai: 'Library + AI', ai: 'AI Partner', talkhis_1: 'Talkhis 1', talkhis_3: 'Talkhis 3', talkhis_bank: 'Beli talkhis', lainnya: 'Lainnya' };
const KIND = (k) => window.AI_KIND_LABELS?.[k]?.label || k;

const Card = ({ title, hint, children, action, id }) => (
  <section className="card-glass-strong p-4 md:p-5" data-section={id}>
    <div className="flex items-start justify-between gap-3 flex-wrap mb-1">
      <h3 className="font-display text-lg font-semibold text-ink">{title}</h3>
      {action}
    </div>
    {hint && <p className="text-[11px] text-ink-soft mb-3 leading-relaxed">{hint}</p>}
    {children}
  </section>
);
const Kpi = ({ label, value, sub, tone }) => (
  <div className="rounded-xl bg-white/[0.04] border border-white/8 px-3.5 py-3">
    <div className="text-[11px] uppercase tracking-wider text-ink-soft">{label}</div>
    <div className={`font-display text-xl font-semibold num mt-0.5 ${tone || 'text-ink'}`}>{value}</div>
    {sub && <div className="text-[11px] text-ink-soft mt-0.5">{sub}</div>}
  </div>
);
const State = ({ r, children }) => (r.loading && !r.data ? <p className="text-sm text-ink-muted" role="status">Memuat…</p> : r.error ? <p className="text-sm text-rose-300">{r.error}</p> : r.data?.missing ? <p className="text-sm text-amber-300">Data belum tersedia (tabel belum ada).</p> : children);
const Pills = ({ value, options, onChange }) => (
  <div className="inline-flex rounded-xl border border-white/10 overflow-hidden">
    {options.map(([id, label]) => <button key={id} onClick={() => onChange(id)} className={`px-3 py-1.5 text-xs ${value === id ? 'bg-emerald-500/15 text-emerald-200' : 'text-ink-muted hover:text-ink'}`}>{label}</button>)}
  </div>
);

/* ═══ Keuangan & Pembeli ═══ */
const FLAG = {
  belum_dipakai: ['belum dipakai', 'bg-orange-500/15 text-orange-200 border-orange-400/30'], hampir_habis: ['token hampir habis', 'bg-amber-500/15 text-amber-200 border-amber-400/30'],
  minus: ['saldo minus', 'bg-rose-500/15 text-rose-200 border-rose-400/30'], diam: ['diam 7+ hari', 'bg-white/5 text-ink-muted border-white/15'], tidak_puas: ['rating 👎 lebih banyak', 'bg-rose-500/15 text-rose-200 border-rose-400/30'],
};
const saySapa = (b) => `Assalamu'alaikum ${String(b.name || '').split(' ')[0]}, saya dari Talqeeh. Mau tanya jujur: sejak beli Paket Imtihan, fitur apa yang paling kepakai, dan ada yang bikin bingung atau kecewa? Kalau ada, bilang aja, nanti saya bantu.`;

/* Belum selesai bayar: yang membuat tagihan tapi tidak membayar apa pun sesudahnya. Tombol WA membuka chat dengan pesan
   "ada kendala waktu bayar?" yang sudah terisi. Tanda "sudah disapa" disimpan di browser ini saja. */
const UNPAID_SEEN_KEY = 'talqeeh_admin_unpaid_sapa';
const readSeen = () => { try { return JSON.parse(localStorage.getItem(UNPAID_SEEN_KEY) || '{}'); } catch { return {}; } };
const sayKendala = (x) => {
  const first = String(x.name || '').trim().split(/\s+/)[0];
  return `Assalamu'alaikum${first ? ` ${first}` : ''}, saya dari Talqeeh. Kami lihat kamu sempat mau ambil ${PLAN[x.last.plan] || 'paket Talqeeh'} (${rp(x.last.amount)}) tapi pembayarannya belum selesai. Ada kendala waktu bayar? Kalau ada yang bisa dibantu, bilang aja ya, nanti saya bantu langsung 🙏`;
};
const ago = (iso) => { const h = Math.max(0, (Date.now() - Date.parse(iso)) / 3600e3); return h < 1 ? 'baru saja' : h < 24 ? `${Math.floor(h)} jam lalu` : `${Math.floor(h / 24)} hari lalu`; };
const UnpaidCard = () => {
  const [days, setDays] = useState(7);
  const r = useReport('report-unpaid', { days }, [days]);
  const [seen, setSeen] = useState(readSeen);
  const [filter, setFilter] = useState('belum');
  const mark = (k, on) => setSeen(s => { const n = { ...s }; if (on) n[k] = Date.now(); else delete n[k]; try { localStorage.setItem(UNPAID_SEEN_KEY, JSON.stringify(n)); } catch {} return n; });
  const all = r.data?.unpaid || [];
  const sk = (x) => `${x.key}|${x.last.id}`;
  const list = all.filter(x => filter === 'semua' || (filter === 'belum' ? !seen[sk(x)] && x.wa : filter === 'sudah' ? seen[sk(x)] : !x.wa));
  return (
    <Card id="belum-bayar" title="Belum selesai bayar" hint="Orang yang sudah membuat tagihan tapi belum membayar apa pun sesudahnya (yang akhirnya bayar otomatis hilang dari sini). Tekan Chat WA: pesan 'ada kendala waktu bayar?' sudah terisi, tinggal kirim. Tanda 'sudah disapa' disimpan di browser ini."
      action={<Pills value={days} onChange={setDays} options={[[3, '3 hari'], [7, '7 hari'], [14, '14 hari'], [30, '30 hari']]}/>}>
      <State r={r}>
        {r.data?.unpaid && (
          <>
            <div className="flex gap-1.5 overflow-x-auto -mx-1 px-1 mb-2">
              {[['belum', `Belum disapa (${all.filter(x => !seen[sk(x)] && x.wa).length})`], ['sudah', `Sudah disapa (${all.filter(x => seen[sk(x)]).length})`], ['tanpa', `Tanpa WA (${all.filter(x => !x.wa).length})`], ['semua', `Semua (${all.length})`]].map(([id, label]) => (
                <button key={id} onClick={() => setFilter(id)} className={`flex-shrink-0 px-2.5 py-1 rounded-lg border text-[11px] whitespace-nowrap ${filter === id ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200' : 'border-white/10 text-ink-muted hover:text-ink'}`}>{label}</button>
              ))}
            </div>
            {!list.length && <p className="text-sm text-ink-muted py-2">Tidak ada.</p>}
            <div className="divide-y divide-white/5 max-h-[32rem] overflow-y-auto">
              {list.map(x => {
                const wa = String(x.wa || '').replace(/\D/g, '').replace(/^0/, '62');
                const done = !!seen[sk(x)];
                return (
                  <div key={x.key} className="py-2.5 text-xs" data-unpaid>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-ink text-sm truncate">{x.name || x.email || x.code}</div>
                        <div className="text-ink-muted mt-0.5">{PLAN[x.last.plan] || x.last.plan} · <b className="text-ink">{rp(x.last.amount)}</b> · {ago(x.last.at)}{x.tries > 1 ? ` · ${x.tries}× coba` : ''}</div>
                        <div className="text-ink-soft truncate mt-0.5">{x.email || x.code}{x.plans.length > 1 ? ` · juga: ${x.plans.filter(p => p !== x.last.plan).map(p => PLAN[p] || p).join(', ')}` : ''}</div>
                      </div>
                      <div className="flex flex-col items-end gap-1 flex-shrink-0">
                        {wa
                          ? <a href={`https://wa.me/${wa}?text=${encodeURIComponent(sayKendala(x))}`} target="_blank" rel="noopener noreferrer" onClick={() => mark(sk(x), true)} className="btn btn-primary text-[11px] px-3 py-1.5" data-unpaid-wa>Chat WA</a>
                          : x.email ? <a href={`mailto:${x.email}?subject=${encodeURIComponent('Pembayaran Talqeeh kamu')}&body=${encodeURIComponent(sayKendala(x))}`} onClick={() => mark(sk(x), true)} className="btn btn-ghost text-[11px] px-3 py-1.5">Email</a>
                          : <span className="text-ink-soft">tanpa kontak</span>}
                        {done && <button onClick={() => mark(sk(x), false)} className="text-[10px] text-emerald-300">✓ sudah disapa</button>}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </State>
    </Card>
  );
};

/* Pelanggan setia: yang membayar 2 kali atau lebih. Tombol "Kasih bonus" menambah token (masuk sebagai pemberitahuan di akun
   penerima). "Belum dapat bonus sejak beli terakhir" = belanja terakhirnya lebih baru dari bonus terakhir. */
const BONUS_PRESETS = [10000, 25000, 50000, 100000];
const newNonce = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
const LoyalRow = ({ x, onDone }) => {
  const [open, setOpen] = useState(false);
  const [tokens, setTokens] = useState(x.count >= 4 ? 50000 : 25000);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [nonce, setNonce] = useState(newNonce);
  const plans = Object.entries(x.plans).map(([p, k]) => `${PLAN[p] || p}${k > 1 ? ` ×${k}` : ''}`).join(', ');
  const give = async () => {
    if (!window.confirm(`Kasih ${n(tokens)} token bonus ke ${x.name || x.email || x.code}?`)) return;
    setBusy(true); setMsg('');
    try {
      const d = await adminCall('loyal-bonus', { code: x.code, tokens, note, nonce });
      setMsg(`Terkirim. Saldo sekarang ${n(d.balance)} token.`); setOpen(false); setNonce(newNonce()); onDone();
    } catch (e) { setMsg(e.message); } finally { setBusy(false); }
  };
  return (
    <div className="py-2.5 text-xs" data-loyal>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-ink text-sm truncate">{x.name || x.email || x.code} <span className="text-ink-soft text-[11px]">· {x.code}</span></div>
          <div className="text-ink-muted mt-0.5"><b className="text-emerald-300">{n(x.count)}× beli</b> · total {rp(x.total)} · terakhir {dshort(x.last)} · {plans}</div>
          <div className="text-ink-soft mt-0.5">
            Saldo {x.balance == null ? '—' : `${n(x.balance)} token`} · {x.bonus.count ? `bonus ${n(x.bonus.count)}× (${n(x.bonus.tokens)} token), terakhir ${dshort(x.bonus.last)}` : 'belum pernah dapat bonus'}
            {x.bonus.count > 0 && x.boughtSinceBonus && <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded-md border bg-amber-500/15 text-amber-200 border-amber-400/30">beli lagi sejak bonus</span>}
          </div>
        </div>
        <button onClick={() => setOpen(o => !o)} className="btn btn-gold text-[11px] px-2.5 py-1 flex-shrink-0" data-loyal-open>{open ? 'Tutup' : 'Kasih bonus'}</button>
      </div>
      {open && (
        <div className="mt-2 rounded-xl border border-white/10 bg-black/20 p-3 space-y-2">
          <div className="flex flex-wrap gap-1.5">
            {BONUS_PRESETS.map(v => <button key={v} onClick={() => setTokens(v)} className={`px-2.5 py-1 rounded-lg border text-[11px] ${tokens === v ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200' : 'border-white/10 text-ink-muted hover:text-ink'}`}>{n(v)} token</button>)}
            <input type="number" min="1000" max="500000" step="1000" value={tokens} onChange={e => setTokens(Math.round(Number(e.target.value) || 0))} className="w-28 rounded-lg bg-white/5 border border-white/10 px-2 py-1 text-ink" aria-label="Jumlah token"/>
          </div>
          <input value={note} onChange={e => setNote(e.target.value)} maxLength={40} placeholder="Catatan (opsional), mis. beli ke-3" className="w-full rounded-lg bg-white/5 border border-white/10 px-2.5 py-1.5 text-ink"/>
          <div className="flex items-center gap-2">
            <button onClick={give} disabled={busy || !(tokens >= 1000 && tokens <= 500000)} className="btn btn-primary text-[11px] px-3 py-1.5" data-loyal-give>{busy ? 'Mengirim…' : `Kirim ${n(tokens)} token`}</button>
            <span className="text-ink-soft">Penerima melihat pemberitahuan "token bonus pelanggan setia" saat membuka Talqeeh.</span>
          </div>
        </div>
      )}
      {msg && <div className="mt-1 text-emerald-300">{msg}</div>}
    </div>
  );
};
const LoyalCard = () => {
  const loyal = useReport('report-loyal', {}, []);
  const [onlyNew, setOnlyNew] = useState(false);
  const list = (loyal.data?.loyal || []).filter(x => !onlyNew || !x.bonus.count || x.boughtSinceBonus);
  return (
    <Card id="setia" title="Pelanggan setia" hint="Akun yang membayar 2 kali atau lebih (semua paket, tagihan lunas; kupon gratis tidak dihitung), urut dari yang paling sering. Kasih bonus token sebagai terima kasih: token langsung masuk dan penerima dapat pemberitahuan di akunnya."
      action={<button onClick={loyal.reload} className="btn btn-ghost text-[11px] px-2.5 py-1">Muat ulang</button>}>
      <State r={loyal}>
        {loyal.data?.loyal && (
          <>
            <div className="flex items-center justify-between gap-3 mb-2 flex-wrap">
              <span className="text-xs text-ink-muted">{n(loyal.data.loyal.length)} pelanggan setia · {n(loyal.data.loyal.filter(x => !x.bonus.count).length)} belum pernah dapat bonus</span>
              <label className="text-xs text-ink-muted inline-flex items-center gap-1.5"><input type="checkbox" checked={onlyNew} onChange={e => setOnlyNew(e.target.checked)} className="accent-emerald-500"/> hanya yang belum dapat bonus sejak beli terakhir</label>
            </div>
            {list.length ? (
              <div className="divide-y divide-white/5 max-h-[32rem] overflow-y-auto">{list.map(x => <LoyalRow key={x.code} x={x} onDone={loyal.reload}/>)}</div>
            ) : <p className="text-sm text-ink-muted">Belum ada.</p>}
          </>
        )}
      </State>
    </Card>
  );
};

const AdminFinance = () => {
  const [days, setDays] = useState(30);
  const fin = useReport('report-finance', { days }, [days]);
  const buyers = useReport('report-buyers', {}, []);
  const cohorts = useReport('report-cohorts', {}, []);
  const channels = useReport('report-channels', {}, []);
  const [onlyFlag, setOnlyFlag] = useState(false);
  const f = fin.data;
  return (
    <div className="space-y-5" data-admin-finance>
      <div className="flex items-end justify-between gap-3 flex-wrap">
        <div>
          <h2 className="font-display text-2xl font-semibold text-ink">Keuangan & Pembeli</h2>
          <p className="text-sm text-ink-muted mt-1">Untung atau tidak, seberapa besar kewajiban token, siapa pembeli Paket Imtihan, dan dari mana pendaftar datang.</p>
        </div>
        <Pills value={days} onChange={setDays} options={[[7, '7 hari'], [30, '30 hari'], [90, '90 hari']]}/>
      </div>

      <Card id="laba" title="Laba kotor" hint="Pemasukan = tagihan lunas di rentang (online dan yang dicatat admin). Biaya AI = biaya nyata per panggilan × kurs. Laba kotor = pemasukan − biaya AI, BELUM dipotong biaya Mayar dan komisi mitra. Pembayaran lama yang belum dicatat tidak ikut.">
        <State r={fin}>
          {f && !f.missing && (
            <>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <Kpi label="Pemasukan" value={rp(f.revenue)} sub={`${n(f.transactions)} transaksi`}/>
                <Kpi label="Biaya AI" value={rp(f.aiIdr)} sub={`$${(f.aiUsd || 0).toFixed(2)}`}/>
                <Kpi label="Laba kotor" value={rp(f.gross)} tone={f.gross < 0 ? 'text-rose-300' : 'text-emerald-300'} sub={f.margin == null ? '' : `margin ${pc(f.margin)}`}/>
                <Kpi label="Biaya AI / pemasukan" value={f.revenue ? pc(f.aiIdr / f.revenue) : '—'} sub="makin kecil makin sehat"/>
              </div>
              {f.byPlan.length > 0 && (
                <div className="mt-4 overflow-x-auto">
                  <div className="text-xs text-ink-soft mb-1.5">Per paket (pembeli di rentang ini dan biaya AI mereka di rentang yang sama; biaya sebelum membeli ikut terhitung, jadi ini perkiraan)</div>
                  <table className="w-full text-xs">
                    <thead><tr className="text-ink-soft text-left"><th className="py-1.5">Paket</th><th>Pembeli</th><th className="text-right">Pemasukan</th><th className="text-right">Biaya AI</th><th className="text-right">Laba kotor</th><th className="text-right">Margin</th></tr></thead>
                    <tbody>{f.byPlan.map(p => (
                      <tr key={p.plan} className="border-t border-white/5"><td className="py-1.5 text-ink">{PLAN[p.plan] || p.plan}</td><td>{n(p.buyers)}</td><td className="text-right num">{rp(p.revenue)}</td><td className="text-right num">{rp(p.aiIdr)}</td>
                        <td className={`text-right num ${p.gross < 0 ? 'text-rose-300' : ''}`}>{rp(p.gross)}</td><td className={`text-right ${p.margin != null && p.margin < 0.3 ? 'text-amber-300' : ''}`}>{pc(p.margin)}</td></tr>
                    ))}</tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </State>
      </Card>

      <Card id="kewajiban" title="Kewajiban token" hint="Token tidak hangus, jadi saldo yang beredar adalah biaya AI yang suatu hari bisa jatuh tempo. 'Nilai terburuk' = seandainya semua saldo dipakai di fitur bertarif terendah. Kenyataannya biasanya lebih kecil karena sebagian saldo tidak pernah dipakai.">
        <State r={fin}>
          {f?.liability && (
            <>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <Kpi label="Token beredar" value={n(f.liability.tokens)} sub={`${n(f.liability.holders)} pemegang`}/>
                <Kpi label="Nilai terburuk" value={rp(f.liability.worstIdr)} tone="text-amber-300" sub="biaya AI bila semua dipakai"/>
                <Kpi label="Anggota berbayar" value={n(f.liability.paid.tokens)} sub={`${n(f.liability.paid.holders)} orang · ${rp(f.liability.paid.worstIdr)}`}/>
                <Kpi label="Token gratis" value={n(f.liability.free.tokens)} sub={`${n(f.liability.free.holders)} orang · ${rp(f.liability.free.worstIdr)}`}/>
              </div>
              <p className="text-[11px] text-ink-soft mt-2">Dari token yang pernah didapat anggota berbayar, {pc(f.liability.utilization)} sudah terpakai.</p>
              {f.liability.top.length > 0 && (
                <div className="mt-3 divide-y divide-white/5">
                  {f.liability.top.map(t => <div key={t.code} className="py-1.5 flex justify-between gap-3 text-xs"><span className="text-ink truncate">{t.name || t.code} <span className="text-ink-soft">· {t.code}{t.tier ? ` · ${t.tier}` : ''}</span></span><span className="num text-ink-muted">{n(t.tokens)} token · {rp(t.worstIdr)}</span></div>)}
                </div>
              )}
            </>
          )}
        </State>
      </Card>

      <Card id="pembeli" title="Pembeli Paket Imtihan" hint="Satu baris per pembeli. Terpakai = token diterima − saldo sekarang. Penanda: belum dipakai (3+ hari sejak beli), token hampir habis (<10%), saldo minus, diam 7+ hari, atau rating 👎 lebih banyak dari 👍. Ini bahan untuk disapa, bukan vonis.">
        <State r={buyers}>
          {buyers.data?.buyers && (
            <>
              <div className="flex items-center justify-between gap-3 mb-2 flex-wrap">
                <span className="text-xs text-ink-muted">{n(buyers.data.buyers.length)} pembeli · {n(buyers.data.buyers.filter(b => b.flags.length).length)} perlu perhatian</span>
                <label className="text-xs text-ink-muted inline-flex items-center gap-1.5"><input type="checkbox" checked={onlyFlag} onChange={e => setOnlyFlag(e.target.checked)} className="accent-emerald-500"/> hanya yang bertanda</label>
              </div>
              <div className="divide-y divide-white/5 max-h-96 overflow-y-auto">
                {buyers.data.buyers.filter(b => !onlyFlag || b.flags.length).map(b => {
                  const wa = String(b.wa || '').replace(/\D/g, '');
                  return (
                    <div key={b.code} className="py-2.5 text-xs" data-buyer>
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-ink text-sm truncate">{b.name || b.email || b.code} <span className="text-ink-soft text-[11px]">· beli {dshort(b.paidAt)} · {rp(b.amount)}</span></div>
                          <div className="text-ink-soft truncate">{b.email || b.code}</div>
                        </div>
                        {wa ? <a href={`https://wa.me/${wa}?text=${encodeURIComponent(saySapa(b))}`} target="_blank" rel="noopener noreferrer" className="btn btn-ghost text-[11px] px-2.5 py-1 flex-shrink-0">Sapa</a> : <span className="text-ink-soft flex-shrink-0">tanpa WA</span>}
                      </div>
                      <div className="text-ink-muted mt-1">
                        Token {b.balance == null ? '—' : n(b.balance)} dari {n(b.granted)} (terpakai {pc(b.usedPct)}) · aktif terakhir {b.lastActive ? `${dshort(b.lastActive)} (${b.idleDays} hari lalu)` : 'belum pernah'} · biaya AI ${b.costUsd.toFixed(2)}
                        {b.topKinds.length > 0 && <> · paling dipakai: {b.topKinds.map(KIND).join(', ')}</>} {(b.up || b.down) ? <> · 👍{b.up} 👎{b.down}</> : null}
                      </div>
                      {b.flags.length > 0 && <div className="flex flex-wrap gap-1.5 mt-1.5">{b.flags.map(fl => <span key={fl} className={`text-[10px] px-1.5 py-0.5 rounded-md border ${FLAG[fl][1]}`}>{FLAG[fl][0]}</span>)}</div>}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </State>
      </Card>

      <UnpaidCard/>

      <LoyalCard/>

      <Card id="kohort" title="Kohort pendaftar per minggu" hint="Orang yang sama diikuti sejak mendaftar. Aktif 7 hari = memakai AI dalam 7 hari. Kembali = memakai AI lagi pada hari setelah hari daftar (sampai hari ke-7). Beli = ada pembayaran dalam 30 hari. Tanda * = kelompok belum 30 hari, angka masih bisa naik; — = kelompok belum 7 hari, belum berarti.">
        <State r={cohorts}>
          {cohorts.data?.cohorts && (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead><tr className="text-ink-soft text-left"><th className="py-1.5">Minggu daftar</th><th>Daftar</th><th>Aktif 7 hari</th><th>Kembali</th><th>Beli 30 hari</th></tr></thead>
                <tbody>{cohorts.data.cohorts.map(c => (
                  <tr key={c.start} className="border-t border-white/5">
                    <td className="py-1.5 text-ink">{dshort(c.start)} – {dshort(c.end)}</td><td className="num">{n(c.size)}</td>
                    <td className="num">{c.active7 == null ? '—' : `${n(c.active7)} (${pc(c.size ? c.active7 / c.size : null)})`}</td>
                    <td className="num">{c.back7 == null ? '—' : `${n(c.back7)} (${pc(c.size ? c.back7 / c.size : null)})`}</td>
                    <td className="num">{c.buy30 == null ? '—' : `${n(c.buy30)} (${pc(c.size ? c.buy30 / c.size : null)})${c.matured30 ? '' : '*'}`}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}
        </State>
      </Card>

      <Card id="kanal" title="Kanal akuisisi (90 hari)" hint="Satu kanal per akun: workshop > mitra > tautan kerja sama/kekeluargaan > kupon Instagram > diberi admin > organik. Untuk mengukur iklan, buat tautan mitra atau kerja sama khusus tiap kampanye; slug-nya muncul di rincian di bawah. Pembeli = akun yang punya pembayaran sejak mendaftar.">
        <State r={channels}>
          {channels.data?.channels && (
            <>
              <table className="w-full text-xs">
                <thead><tr className="text-ink-soft text-left"><th className="py-1.5">Kanal</th><th>Daftar</th><th>Pembeli</th><th>Konversi</th><th className="text-right">Pemasukan</th></tr></thead>
                <tbody>{channels.data.channels.map(c => <tr key={c.channel} className="border-t border-white/5"><td className="py-1.5 text-ink">{c.label}</td><td className="num">{n(c.signups)}</td><td className="num">{n(c.buyers)}</td><td>{pc(c.buyRate)}</td><td className="text-right num">{rp(c.revenue)}</td></tr>)}</tbody>
              </table>
              {channels.data.slugs.length > 0 && (
                <div className="mt-3">
                  <div className="text-xs text-ink-soft mb-1">Rincian tautan</div>
                  {channels.data.slugs.map(s => <div key={s.channel + s.slug} className="flex justify-between gap-3 text-xs py-1 border-t border-white/5"><span className="text-ink">{s.slug} <span className="text-ink-soft">· {s.channel === 'mitra' ? 'mitra' : 'kerja sama'}</span></span><span className="num text-ink-muted">{n(s.signups)} daftar · {n(s.buyers)} beli · {rp(s.revenue)}</span></div>)}
                </div>
              )}
              {channels.data.partial && <p className="text-[11px] text-amber-300 mt-2">Kolom mitra/kerja sama/kupon belum ada di database, jadi semua akun terhitung organik.</p>}
            </>
          )}
        </State>
      </Card>
    </div>
  );
};

/* ═══ Kendala & Keluhan ═══ */
const CATS = { pdf_ocr: 'PDF / OCR / teks berantakan', talkhis: 'Talkhis', token_bayar: 'Token atau pembayaran', kupon_ig: 'Kupon Instagram', tampilan: 'Tampilan / tombol tidak jalan', jawaban_ai: 'Jawaban AI salah / kurang', lainnya: 'Lainnya' };

const IssueForm = ({ onSaved }) => {
  const [f, setF] = useState({ contact: '', category: 'pdf_ocr', note: '' });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const save = async (e) => {
    e.preventDefault(); setBusy(true); setMsg('');
    try { const d = await adminCall('issue-add', f); setMsg(d.member ? `Tercatat untuk ${d.member.name || d.member.code}.` : 'Tercatat (anggotanya tidak ditemukan; kontak disimpan apa adanya).'); setF({ ...f, note: '' }); onSaved(); }
    catch (err) { setMsg(err.message); }
    setBusy(false);
  };
  return (
    <form onSubmit={save} className="rounded-xl bg-white/[0.04] border border-white/8 p-3.5 space-y-2.5 mb-4" data-issue-form>
      <div className="grid md:grid-cols-2 gap-2.5">
        <input value={f.contact} onChange={e => setF({ ...f, contact: e.target.value })} placeholder="Email, kode member, atau nomor WA (opsional)" className="bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-ink outline-none"/>
        <select value={f.category} onChange={e => setF({ ...f, category: e.target.value })} className="bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-ink outline-none">
          {Object.entries(CATS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>
      <textarea value={f.note} onChange={e => setF({ ...f, note: e.target.value })} rows={2} placeholder="Apa keluhannya? (mis. talkhis 30 halaman tidak selesai, token habis)" className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-ink outline-none resize-y"/>
      <div className="flex items-center gap-3"><button disabled={busy || f.note.trim().length < 5} className="btn btn-primary text-xs px-4 py-2 disabled:opacity-50">{busy ? 'Menyimpan…' : 'Catat keluhan'}</button>{msg && <span className="text-xs text-ink-muted">{msg}</span>}</div>
    </form>
  );
};

const AdminIssues = () => {
  const [days, setDays] = useState(14);
  const fails = useReport('report-failures', { days }, [days]);
  const issues = useReport('issue-list', {}, []);
  const [showResolved, setShowResolved] = useState(false);
  const setStatus = async (id, status) => { try { await adminCall('issue-update', { id, status }); issues.reload(); } catch (e) { alert(e.message); } };
  const fd = fails.data;
  const is = issues.data;
  return (
    <div className="space-y-5" data-admin-issues>
      <div className="flex items-end justify-between gap-3 flex-wrap">
        <div>
          <h2 className="font-display text-2xl font-semibold text-ink">Kendala & Keluhan</h2>
          <p className="text-sm text-ink-muted mt-1">Di mana AI gagal sebelum pengguna sempat bilang, dan keluhan yang masuk lewat WhatsApp supaya polanya terlihat.</p>
        </div>
      </div>

      <Card id="gagal" title="Kegagalan AI" hint="Yang tercatat hanya yang gagal di server: waktu habis, model sibuk, hasil ditolak pemeriksaan mutu (harakat/terjemah berubah), OCR tak terbaca atau berulang. Laju = gagal ÷ (gagal + berhasil) per fitur. Kegagalan sebelum pencatatan aktif tidak ada di sini."
        action={<Pills value={days} onChange={setDays} options={[[7, '7 hari'], [14, '14 hari'], [30, '30 hari']]}/>}>
        <State r={fails}>
          {fd && !fd.missing && (
            <>
              {fd.total === 0 && <p className="text-sm text-emerald-300">Tidak ada kegagalan tercatat di rentang ini.</p>}
              {fd.total > 0 && (
                <>
                  <div className="flex flex-wrap gap-2 mb-3">{fd.reasons.map(r => <span key={r.reason} className="text-[11px] px-2 py-1 rounded-lg border border-white/10 text-ink-muted">{r.label}: <b className="text-ink">{n(r.n)}</b></span>)}</div>
                  <table className="w-full text-xs mb-3">
                    <thead><tr className="text-ink-soft text-left"><th className="py-1.5">Fitur</th><th>Gagal</th><th>Berhasil</th><th>Laju gagal</th></tr></thead>
                    <tbody>{fd.kinds.filter(k => k.failures).map(k => <tr key={k.kind} className="border-t border-white/5"><td className="py-1.5 text-ink">{KIND(k.kind)}</td><td className="num">{n(k.failures)}</td><td className="num">{n(k.success)}</td><td className={k.rate > 0.1 ? 'text-rose-300' : k.rate > 0.03 ? 'text-amber-300' : ''}>{pc(k.rate)}</td></tr>)}</tbody>
                  </table>
                  <div className="divide-y divide-white/5 max-h-64 overflow-y-auto">
                    {fd.recent.map((x, i) => <div key={i} className="py-1.5 text-xs flex justify-between gap-3"><span className="text-ink-muted min-w-0 truncate"><b className="text-ink">{KIND(x.kind)}</b>{x.detail ? ` (${x.detail})` : ''} · {x.label}{x.message ? ` · ${x.message}` : ''}</span><span className="text-ink-soft whitespace-nowrap">{x.code || '—'} · {new Date(x.at).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span></div>)}
                  </div>
                </>
              )}
            </>
          )}
          {fd?.missing && <p className="text-sm text-amber-300">Pencatatan belum aktif. Jalankan <code>migrations/admin_reports.sql</code> di Supabase; kegagalan berikutnya baru tercatat.</p>}
        </State>
      </Card>

      <Card id="keluhan" title="Keluhan pengguna" hint="Catat keluhan yang masuk lewat WhatsApp. Kalau anggotanya ketemu (email, kode, atau nomor WA), keluhan terhubung ke akunnya.">
        <IssueForm onSaved={issues.reload}/>
        <State r={issues}>
          {is && !is.missing && (
            <>
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <span className="text-xs text-ink-muted">{n(is.open)} masih terbuka · 30 hari terakhir:</span>
                {is.byCategory.length ? is.byCategory.map(c => <span key={c.category} className="text-[11px] px-2 py-1 rounded-lg border border-white/10 text-ink-muted">{c.label}: <b className="text-ink">{n(c.n)}</b></span>) : <span className="text-xs text-ink-soft">belum ada</span>}
                <label className="ml-auto text-xs text-ink-muted inline-flex items-center gap-1.5"><input type="checkbox" checked={showResolved} onChange={e => setShowResolved(e.target.checked)} className="accent-emerald-500"/> tampilkan yang selesai</label>
              </div>
              <div className="divide-y divide-white/5 max-h-96 overflow-y-auto">
                {is.list.filter(x => showResolved || x.status === 'open').map(x => (
                  <div key={x.id} className="py-2.5 text-xs flex items-start justify-between gap-3" data-issue>
                    <div className="min-w-0">
                      <div className="text-ink"><span className="text-[10px] px-1.5 py-0.5 rounded-md border border-white/12 text-ink-muted mr-1.5">{x.label}</span>{x.name || x.contact || 'tanpa kontak'}{x.code ? <span className="text-ink-soft"> · {x.code}</span> : null}</div>
                      <div className="text-ink-muted mt-0.5 break-words">{x.note}</div>
                      <div className="text-ink-soft mt-0.5">{new Date(x.at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}{x.resolvedAt ? ` · selesai ${dshort(x.resolvedAt)}` : ''}</div>
                    </div>
                    <button onClick={() => setStatus(x.id, x.status === 'open' ? 'resolved' : 'open')} className="btn btn-ghost text-[11px] px-2.5 py-1 flex-shrink-0">{x.status === 'open' ? 'Tandai selesai' : 'Buka lagi'}</button>
                  </div>
                ))}
                {!is.list.filter(x => showResolved || x.status === 'open').length && <p className="text-sm text-ink-muted py-2">Tidak ada keluhan terbuka.</p>}
              </div>
            </>
          )}
          {is?.missing && <p className="text-sm text-amber-300">Tabel keluhan belum ada. Jalankan <code>migrations/admin_reports.sql</code> di Supabase.</p>}
        </State>
      </Card>
    </div>
  );
};

Object.assign(window, { AdminFinance, AdminIssues });
