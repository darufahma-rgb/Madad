/* Sertifikat workshop "Menuju Imtihan: Belajar Efektif dengan AI" (/sertifikat).
   Hanya untuk peserta yang ditandai HADIR oleh panitia (/panitia). Peserta login Google, lalu mengunduh sertifikat
   atas namanya sendiri. Nama dan nomor sertifikat datang dari server (api/login?action=event-certificate), bukan diketik
   pengguna. Gambar digambar di canvas (A4 lanskap) supaya bisa diunduh sebagai PNG atau dicetak/simpan PDF. */
import React, { useState, useEffect, useRef } from 'react';
import { t } from '../i18n.js';
import { CETAK_SEGERA } from '../cetak-segera.js';

const CERT_W = 2480, CERT_H = 1754;   // A4 lanskap ±210 dpi
const GOLD = '#c9a86a', GOLD_SOFT = '#e6cf9c', EMERALD = '#3ecf8e', INK = '#f4f1ea', MUTED = '#b9b4a8';

const loadImg = (src) => new Promise((resolve) => { const i = new Image(); i.onload = () => resolve(i); i.onerror = () => resolve(null); i.src = src; });

// Teks di tengah; ukuran huruf dikecilkan sampai muat di lebar maksimum.
const fitText = (ctx, text, { y, max, size, min = 40, font, color }) => {
  let s = size;
  ctx.font = font(s);
  while (ctx.measureText(text).width > max && s > min) { s -= 4; ctx.font = font(s); }
  ctx.fillStyle = color;
  ctx.fillText(text, CERT_W / 2, y);
  return s;
};

export const drawCertificate = async (canvas, { name, number }) => {
  try { await Promise.all(['800 120px "DM Sans"', '700 80px "DM Sans"', '500 46px "DM Sans"', '400 40px "DM Sans"', '600 120px "Crimson Pro"', 'italic 400 60px "Crimson Pro"'].map(f => document.fonts.load(f))); } catch {}
  const [aigypt, talqeeh] = await Promise.all([loadImg('/assets/aigypt-logo.png'), loadImg('/assets/talqeeh-logo.png')]);
  canvas.width = CERT_W; canvas.height = CERT_H;
  const ctx = canvas.getContext('2d');
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';

  // Latar
  const bg = ctx.createLinearGradient(0, 0, CERT_W, CERT_H);
  bg.addColorStop(0, '#0d1411'); bg.addColorStop(0.55, '#0b0d0c'); bg.addColorStop(1, '#14110b');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, CERT_W, CERT_H);
  const glow = (x, y, r, c) => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, CERT_W, CERT_H); };
  glow(CERT_W, 0, 1100, 'rgba(62,207,142,0.16)');
  glow(0, CERT_H, 1000, 'rgba(201,168,106,0.14)');

  // Bingkai ganda emas
  ctx.strokeStyle = GOLD; ctx.lineWidth = 6; ctx.strokeRect(70, 70, CERT_W - 140, CERT_H - 140);
  ctx.strokeStyle = 'rgba(201,168,106,0.45)'; ctx.lineWidth = 2; ctx.strokeRect(100, 100, CERT_W - 200, CERT_H - 200);
  // Hiasan sudut
  ctx.fillStyle = GOLD;
  for (const [x, y] of [[100, 100], [CERT_W - 100, 100], [100, CERT_H - 100], [CERT_W - 100, CERT_H - 100]]) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI / 4); ctx.fillRect(-14, -14, 28, 28); ctx.restore();
  }

  // Logo penyelenggara
  const logoH = 150;
  const drawLogo = (img, cx) => { if (!img) return; const w = logoH * img.width / img.height; ctx.drawImage(img, cx - w / 2, 190, w, logoH); };
  drawLogo(aigypt, CERT_W / 2 - 150);
  drawLogo(talqeeh, CERT_W / 2 + 150);
  ctx.fillStyle = 'rgba(201,168,106,0.6)'; ctx.fillRect(CERT_W / 2 - 1, 205, 2, 120);

  ctx.font = '700 34px "DM Sans"'; ctx.fillStyle = GOLD;
  ctx.letterSpacing = '10px';
  ctx.fillText('AIGYPT × HPIM MESIR × TALQEEH.ID', CERT_W / 2, 420);
  ctx.letterSpacing = '0px';

  // Judul
  ctx.font = '800 120px "DM Sans"'; ctx.fillStyle = INK;
  ctx.letterSpacing = '18px';
  ctx.fillText('SERTIFIKAT', CERT_W / 2, 580);
  ctx.letterSpacing = '0px';
  ctx.font = '500 46px "DM Sans"'; ctx.fillStyle = EMERALD;
  ctx.letterSpacing = '8px';
  ctx.fillText('KEIKUTSERTAAN', CERT_W / 2, 655);
  ctx.letterSpacing = '0px';
  ctx.font = '400 34px "DM Sans"'; ctx.fillStyle = MUTED;
  ctx.fillText(`No. ${number}`, CERT_W / 2, 720);

  // Penerima
  ctx.font = 'italic 400 58px "Crimson Pro"'; ctx.fillStyle = MUTED;
  ctx.fillText('Diberikan kepada', CERT_W / 2, 840);
  const nameSize = fitText(ctx, String(name || '').trim(), { y: 990, max: CERT_W - 520, size: 150, min: 70, font: (s) => `600 ${s}px "Crimson Pro"`, color: GOLD_SOFT });
  const lineW = Math.min(CERT_W - 520, Math.max(900, ctx.measureText(String(name || '')).width + 160));
  ctx.fillStyle = 'rgba(201,168,106,0.7)'; ctx.fillRect(CERT_W / 2 - lineW / 2, 990 + Math.round(nameSize * 0.28), lineW, 3);

  // Keterangan
  ctx.font = '400 44px "DM Sans"'; ctx.fillStyle = INK;
  ctx.fillText('atas partisipasinya sebagai peserta dalam workshop', CERT_W / 2, 1135);
  ctx.font = '700 66px "DM Sans"'; ctx.fillStyle = EMERALD;
  ctx.fillText('Menuju Imtihan: Belajar Efektif dengan AI', CERT_W / 2, 1225);
  ctx.font = '400 40px "DM Sans"'; ctx.fillStyle = MUTED;
  ctx.fillText('diselenggarakan oleh AIGYPT dan HPIM Mesir bersama Talqeeh.id', CERT_W / 2, 1300);
  ctx.fillText("Senin, 7 Desember 2026 · 302Labs, Kairo, Mesir", CERT_W / 2, 1356);

  // Tanda tangan (nama, tanpa gambar tanda tangan)
  const sx = CERT_W / 2, sy = 1490;
  ctx.font = '400 36px "DM Sans"'; ctx.fillStyle = MUTED;
  ctx.fillText('Kairo, 7 Desember 2026', sx, sy - 70);
  ctx.fillStyle = 'rgba(244,241,234,0.55)'; ctx.fillRect(sx - 330, sy, 660, 2);
  ctx.font = '700 44px "DM Sans"'; ctx.fillStyle = INK;
  ctx.fillText('Daru Fahmaa Muliawan, Lc.', sx, sy + 62);
  ctx.font = '400 34px "DM Sans"'; ctx.fillStyle = MUTED;
  ctx.fillText('Pemateri · Founder AIGYPT dan Talqeeh', sx, sy + 112);

  ctx.font = '400 28px "DM Sans"'; ctx.fillStyle = 'rgba(185,180,168,0.7)';
  ctx.textAlign = 'right';
  ctx.fillText('talqeeh.id/sertifikat', CERT_W - 150, CERT_H - 140);
  ctx.textAlign = 'center';
  return canvas;
};

const certCall = async () => {
  try {
    const res = await window.authFetch('/api/login?action=event-certificate', { method: 'POST', body: '{}' });
    return (await res.json().catch(() => null)) || { ok: false };
  } catch { return { ok: false }; }
};

const safeFile = (name) => `Sertifikat Menuju Imtihan - ${String(name || 'Peserta').replace(/[\\/:*?"<>|]+/g, ' ').trim()}`;

const SertifikatPage = () => {
  const { authStatus, session } = window.useAuth();
  const signedIn = authStatus === 'member' || authStatus === 'needs_activation' || authStatus === 'inactive' || !!session;
  const [data, setData] = useState(null);
  const [img, setImg] = useState('');
  const canvasRef = useRef(null);

  useEffect(() => {
    const meta = document.createElement('meta'); meta.name = 'robots'; meta.content = 'noindex';
    document.head.appendChild(meta);
    return () => meta.remove();
  }, []);
  useEffect(() => {
    if (!signedIn) return;
    let live = true;
    certCall().then(d => { if (live) setData(d); });
    return () => { live = false; };
  }, [signedIn]);
  useEffect(() => {
    if (!data?.eligible || !canvasRef.current) return;
    drawCertificate(canvasRef.current, data).then(c => setImg(c.toDataURL('image/png')));
  }, [data]);

  const login = () => {
    try { sessionStorage.setItem('talqeeh_return_to', JSON.stringify({ path: '/sertifikat', at: Date.now() })); } catch {}
    window.dispatchEvent(new CustomEvent('talqeeh:open-login', { detail: { keepPlan: false } }));
  };
  const downloadPng = () => {
    canvasRef.current.toBlob((blob) => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = `${safeFile(data.name)}.png`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    }, 'image/png');
  };
  const printPdf = () => {
    const w = window.open('', '_blank');
    if (!w) { downloadPng(); return; }
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${safeFile(data.name)}</title>
      <style>@page{size:A4 landscape;margin:0}html,body{margin:0;background:#0b0d0c}img{width:100vw;height:100vh;object-fit:contain;display:block}</style></head>
      <body><img src="${img}">${CETAK_SEGERA}</body></html>`);
    w.document.close();
  };

  return (
    <div className="container-x py-10 md:py-14" data-sertifikat>
      <div className="max-w-4xl mx-auto">
        <div className="text-xs uppercase tracking-[0.22em] text-gold-400 mb-2">{t("Workshop · AIGYPT × HPIM Mesir")}</div>
        <h1 className="font-display text-3xl md:text-4xl font-semibold text-ink mb-2">{t("Sertifikat peserta")}</h1>
        <p className="text-ink-muted mb-8">{t("Menuju Imtihan: Belajar Efektif dengan AI · Senin, 7 Desember 2026 · 302Labs, Kairo.")}</p>

        {authStatus === 'loading' && <p className="text-ink-muted">{t("Memuat…")}</p>}
        {authStatus !== 'loading' && !signedIn && (
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
            <p className="text-ink mb-4">{t("Masuk dengan akun Google yang kamu pakai saat mendaftar workshop.")}</p>
            <button onClick={login} className="btn btn-primary px-6 py-3 text-sm">{t("Masuk dengan Google")}</button>
          </div>
        )}
        {signedIn && !data && <p className="text-ink-muted">{t("Mengecek data kehadiranmu…")}</p>}
        {data && !data.ok && <p className="text-rose-300">{t("Gagal memuat data. Coba muat ulang halaman ini.")}</p>}
        {data?.ok && !data.eligible && (
          <div className="rounded-2xl border border-amber-400/30 bg-amber-500/10 p-6 text-ink" data-sertifikat-none>
            {data.reason === 'not_registered'
              ? <>{t("Akun ini tidak terdaftar sebagai peserta workshop. Pastikan kamu masuk dengan akun Google yang dipakai saat mendaftar.")}</>
              : <>{t("Kehadiranmu belum tercatat. Sertifikat hanya untuk peserta yang ditandai hadir oleh panitia. Kalau kamu hadir, hubungi panitia supaya kehadiranmu ditandai, lalu buka halaman ini lagi.")}</>}
          </div>
        )}
        {data?.eligible && (
          <div>
            <canvas ref={canvasRef} className="hidden"/>
            {img
              ? <img src={img} alt={t("Sertifikat atas nama {name}", { name: data.name })} className="w-full rounded-xl border border-white/10 shadow-2xl" data-sertifikat-img/>
              : <div className="aspect-[2480/1754] rounded-xl border border-white/10 bg-white/[0.03] flex items-center justify-center text-ink-muted">{t("Menyiapkan sertifikat…")}</div>}
            <div className="flex flex-wrap gap-3 mt-5">
              <button disabled={!img} onClick={downloadPng} className="btn btn-primary px-6 py-3 text-sm disabled:opacity-50" data-sertifikat-png>{t("Unduh gambar (PNG)")}</button>
              <button disabled={!img} onClick={printPdf} className="btn btn-ghost px-6 py-3 text-sm disabled:opacity-50">{t("Cetak / simpan PDF")}</button>
            </div>
            <p className="text-xs text-ink-soft mt-4">{t("Nama mengikuti data pendaftaran. Ada salah ketik? Hubungi panitia untuk dibetulkan.")} {t("No. {n}", { n: data.number })}</p>
          </div>
        )}
      </div>
    </div>
  );
};

Object.assign(window, { SertifikatPage, drawCertificate });
