/* Kartu nilai simulasi yang bisa dibagikan (status WA / IG story). Digambar di browser dengan canvas (1080×1350, tanpa server):
   skor besar, predikat Azhar, nama simulasi, aspek, dan tautan Talqeeh. Kalau pemiliknya mitra aktif, tautannya tautan
   ajakannya (talqeeh.id/ajak/<kode>), jadi yang tertarik dari status tercatat ke mitra itu. */
import React, { useState } from 'react';

const W = 1080, H = 1350;
const colorOf = (s) => (s >= 75 ? '#3ecf8e' : s >= 50 ? '#e8c46a' : '#f87171');

let refCache = null;   // { link } — tautan ajakan pengguna ini (sekali per sesi)
const shareLink = async () => {
  if (refCache) return refCache;
  let link = 'talqeeh.id';
  try {
    const d = await (window.authFetch ? window.authFetch('/api/login?action=affiliate-me', { method: 'POST', body: '{}' }).then(r => r.json()) : null);
    if (d?.ok && d.affiliate?.status === 'approved' && d.affiliate.slug) link = `talqeeh.id/ajak/${d.affiliate.slug}`;
  } catch {}
  refCache = { link };
  return refCache;
};

const wrap = (ctx, text, maxW) => {
  const words = String(text || '').split(/\s+/); const lines = []; let cur = '';
  for (const w of words) { const t = cur ? `${cur} ${w}` : w; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
  if (cur) lines.push(cur);
  return lines;
};

export async function drawScoreCard({ kind, skor, taqdir, title, aspek = [], link = 'talqeeh.id' }) {
  try { await Promise.all(['800 100px "DM Sans"', '700 40px "DM Sans"', '700 80px "Noto Naskh Arabic"'].map(f => document.fonts.load(f))); } catch {}
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  // latar
  x.fillStyle = '#0b0e0c'; x.fillRect(0, 0, W, H);
  let g = x.createRadialGradient(W * 0.85, 80, 10, W * 0.85, 80, 700); g.addColorStop(0, 'rgba(62,207,142,0.28)'); g.addColorStop(1, 'rgba(62,207,142,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  g = x.createRadialGradient(80, H - 60, 10, 80, H - 60, 760); g.addColorStop(0, 'rgba(201,168,106,0.26)'); g.addColorStop(1, 'rgba(201,168,106,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  // logo & merek
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = '/assets/talqeeh-logo.png'; });
    x.drawImage(img, 72, 64, 64, 64);
  } catch {}
  x.fillStyle = '#f3efe6'; x.font = '700 34px "DM Sans"'; x.textAlign = 'left'; x.fillText('Talqeeh', 152, 108);
  x.fillStyle = '#c9a86a'; x.font = '700 22px "DM Sans"';
  x.fillText(kind === 'syafawi' ? 'SIMULASI SYAFAWI' : 'SIMULASI TAHRIRI', 72, 210);
  // judul
  x.fillStyle = '#f3efe6'; x.font = '800 56px "DM Sans"';
  wrap(x, title || 'Latihan imtihan', W - 144).slice(0, 2).forEach((l, i) => x.fillText(l, 72, 284 + i * 66));
  // cincin skor
  const cx = W / 2, cy = 690, r = 220, col = colorOf(skor);
  x.lineWidth = 34; x.strokeStyle = 'rgba(255,255,255,0.08)'; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.stroke();
  x.strokeStyle = col; x.lineCap = 'round'; x.beginPath(); x.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + (Math.max(0, Math.min(100, skor)) / 100) * Math.PI * 2); x.stroke();
  x.textAlign = 'center'; x.fillStyle = '#f3efe6'; x.font = '800 190px "DM Sans"'; x.fillText(String(skor), cx, cy + 40);
  x.fillStyle = '#e8c46a'; x.font = '700 76px "Noto Naskh Arabic"'; x.direction = 'rtl'; x.fillText(taqdir || '', cx, cy + 135); x.direction = 'ltr';
  // aspek (maks 5)
  const rows = aspek.slice(0, 5); const top = 990, colW = (W - 144) / Math.max(1, rows.length);
  rows.forEach(([label, v], i) => {
    const ax = 72 + i * colW + colW / 2;
    x.fillStyle = colorOf((Number(v) || 0) * 10); x.font = '800 48px "DM Sans"'; x.fillText(`${v}`, ax, top);
    x.fillStyle = '#a9a396'; x.font = '600 22px "DM Sans"'; x.fillText(label, ax, top + 38);
  });
  // ajakan
  x.fillStyle = 'rgba(255,255,255,0.08)'; x.fillRect(72, 1110, W - 144, 2);
  x.textAlign = 'left'; x.fillStyle = '#cfc9bd'; x.font = '500 30px "DM Sans"'; x.fillText('Latihan imtihan bareng duktur AI. Coba juga:', 72, 1180);
  x.fillStyle = '#3ecf8e'; x.font = '800 54px "DM Sans"'; x.fillText(link, 72, 1250);
  return new Promise(res => c.toBlob(b => res(b), 'image/png'));
}

/* Tombol "Bagikan nilai": menu bagikan bawaan HP (bisa langsung ke status WA/IG), atau unduh gambar + teks WA. */
export const ShareScoreButton = ({ kind, report, title, aspek }) => {
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState(null);   // { url, file, text }
  const make = async () => {
    setBusy(true);
    try {
      const { link } = await shareLink();
      const blob = await drawScoreCard({ kind, skor: report.skor, taqdir: report.taqdir, title, aspek, link });
      const file = new File([blob], `nilai-${kind}-talqeeh.png`, { type: 'image/png' });
      const text = `Nilai simulasi ${kind === 'syafawi' ? 'syafawi' : 'tahriri'}ku: ${report.skor} (${report.taqdir}) 📚\nLatihan imtihan bareng duktur AI di ${link}`;
      window.logFunnel?.('imtihan', 'score_share');
      if (navigator.canShare?.({ files: [file] })) {
        try { await navigator.share({ files: [file], text }); setBusy(false); return; } catch (e) { if (e?.name === 'AbortError') { setBusy(false); return; } }
      }
      setPreview({ url: URL.createObjectURL(blob), file, text });
    } catch { /* gagal menggambar: diam saja, laporan tetap terbaca */ }
    setBusy(false);
  };
  return (
    <>
      <button onClick={make} disabled={busy} className="btn btn-primary text-sm px-4 py-2.5" data-share-score>{busy ? 'Menyiapkan kartu…' : '📸 Bagikan nilai ke status'}</button>
      {preview && (
        <div className="fixed inset-0 z-[160] bg-black/85 flex items-center justify-center p-4" onClick={() => setPreview(null)} data-share-preview>
          <div className="w-full max-w-sm" onClick={e => e.stopPropagation()}>
            <img src={preview.url} alt="Kartu nilai" className="w-full rounded-2xl border border-white/10"/>
            <div className="grid grid-cols-2 gap-2 mt-3">
              <a href={preview.url} download={preview.file.name} className="btn btn-primary text-sm py-2.5 text-center">Unduh gambar</a>
              <a href={`https://wa.me/?text=${encodeURIComponent(preview.text)}`} target="_blank" rel="noopener noreferrer" className="btn btn-ghost text-sm py-2.5 text-center">Kirim teks ke WA</a>
            </div>
            <p className="text-[11.5px] text-ink-soft text-center mt-2">Unduh gambarnya, lalu pasang di status WA atau story IG.</p>
          </div>
        </div>
      )}
    </>
  );
};
