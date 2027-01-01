/* Talqeeh — talkhisan faraidh (mawaris-talkhis.js) sebagai gambar JPG atau halaman cetak (simpan PDF).
   Digambar di canvas dengan arah kanan-ke-kiri: judul masalah, tabel الورثة | الفروض | السهام, ta'lil, lalu hisab. */

import { CETAK_SEGERA } from './cetak-segera.js';

const W = 1600, M = 80;
const AR = '"Noto Naskh Arabic", "Amiri", serif';
const F = { title: `700 44px ${AR}`, head: `700 30px ${AR}`, cell: `400 32px ${AR}`, body: `400 30px ${AR}`, sub: `700 32px ${AR}` };

const wrapRtl = (ctx, text, font, max) => {
  ctx.font = font;
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = []; let line = '';
  for (const w of words) {
    const t = line ? `${line} ${w}` : w;
    if (ctx.measureText(t).width <= max || !line) line = t; else { lines.push(line); line = w; }
  }
  if (line) lines.push(line);
  return lines;
};

export const drawMawarisTalkhis = async (t, { subtitle = '' } = {}) => {
  try { await Promise.all(Object.values(F).map(f => document.fonts.load(f))); } catch {}
  const probe = document.createElement('canvas').getContext('2d');
  const inner = W - M * 2;
  const titleLines = wrapRtl(probe, t.title, F.title, inner);
  // Lebar kolom tabel: kolom pertama (nama ahli waris) paling lebar.
  const nCols = t.columns.length;
  const colW = nCols <= 3 ? [0.42, 0.28, 0.30] : [0.34, 0.22, 0.22, 0.22];
  const widths = colW.slice(0, nCols).map(x => x * inner);
  const wsum = widths.reduce((a, b) => a + b, 0); widths[widths.length - 1] += inner - wsum;
  const headLines = t.columns.map((c, i) => wrapRtl(probe, c, F.head, widths[i] - 24));
  const headH = Math.max(...headLines.map(l => l.length)) * 40 + 28;
  const rowH = 64;
  const taklil = t.taklil.map(x => wrapRtl(probe, `- ${x}`, F.body, inner - 10));
  const perHead = t.perHead.map(x => wrapRtl(probe, `- ${x}`, F.body, inner - 10));
  const hisab = wrapRtl(probe, t.hisab, F.sub, inner);
  const lh = 50;
  let h = M + 40 + titleLines.length * 60 + (subtitle ? 44 : 0) + 30 + headH + t.rows.length * rowH + 50
    + 56 + taklil.flat().length * lh + (perHead.length ? 20 + perHead.flat().length * lh : 0) + 40 + hisab.length * 54 + M + 40;
  const scale = 1.5;
  const canvas = document.createElement('canvas');
  canvas.width = W * scale; canvas.height = Math.ceil(h * scale);
  const ctx = canvas.getContext('2d'); ctx.scale(scale, scale);
  // Kertas krem seperti lembar talkhisan, mudah dibaca dan dicetak.
  ctx.fillStyle = '#fbf7ee'; ctx.fillRect(0, 0, W, h);
  ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 4; ctx.strokeRect(30, 30, W - 60, h - 60);
  ctx.direction = 'rtl'; ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic';
  const R = W - M;
  let y = M + 40;
  ctx.fillStyle = '#7a5a1e'; ctx.font = `600 24px ${AR}`; ctx.fillText('تلخيص مسألة في الفرائض · Talqeeh', R, y - 10);
  y += 20;
  for (const l of titleLines) { y += 60; ctx.font = F.title; ctx.fillStyle = '#1d1a14'; ctx.fillText(l, R, y); }
  if (subtitle) { y += 44; ctx.font = `400 26px ${AR}`; ctx.fillStyle = '#6b6355'; ctx.fillText(subtitle, R, y); }
  y += 30;
  // Tabel
  const top = y;
  ctx.fillStyle = '#efe3c6'; ctx.fillRect(M, top, inner, headH);
  let x = R;
  headLines.forEach((lines, i) => {
    lines.forEach((l, k) => { ctx.font = F.head; ctx.fillStyle = '#3d2f12'; ctx.textAlign = 'center'; ctx.fillText(l, x - widths[i] / 2, top + 44 + k * 40); });
    x -= widths[i];
  });
  y = top + headH;
  t.rows.forEach((r, idx) => {
    if (idx % 2) { ctx.fillStyle = 'rgba(201,168,106,0.10)'; ctx.fillRect(M, y, inner, rowH); }
    const cells = [r.waris, r.fard, ...r.cells];
    let cx = R;
    cells.forEach((c, i) => {
      ctx.font = i === 0 ? `700 32px ${AR}` : F.cell; ctx.fillStyle = r.mahjub ? '#a14a4a' : '#1d1a14'; ctx.textAlign = 'center';
      ctx.fillText(String(c), cx - widths[i] / 2, y + 43);
      cx -= widths[i];
    });
    y += rowH;
  });
  // Garis tabel
  ctx.strokeStyle = '#b89a5c'; ctx.lineWidth = 2;
  ctx.strokeRect(M, top, inner, y - top);
  let gx = R; widths.slice(0, -1).forEach(w => { gx -= w; ctx.beginPath(); ctx.moveTo(gx, top); ctx.lineTo(gx, y); ctx.stroke(); });
  ctx.beginPath(); ctx.moveTo(M, top + headH); ctx.lineTo(M + inner, top + headH); ctx.stroke();
  for (let k = 1; k < t.rows.length; k++) { ctx.strokeStyle = 'rgba(184,154,92,0.45)'; ctx.beginPath(); ctx.moveTo(M, top + headH + k * rowH); ctx.lineTo(M + inner, top + headH + k * rowH); ctx.stroke(); }
  ctx.textAlign = 'right';
  y += 50;
  ctx.font = F.sub; ctx.fillStyle = '#7a5a1e'; ctx.fillText('التعليل:', R, y + 6); y += 16;
  for (const l of taklil.flat()) { y += lh; ctx.font = F.body; ctx.fillStyle = '#1d1a14'; ctx.fillText(l, R, y); }
  if (perHead.length) { y += 20; for (const l of perHead.flat()) { y += lh; ctx.font = F.body; ctx.fillStyle = '#1d1a14'; ctx.fillText(l, R, y); } }
  y += 40;
  for (const l of hisab) { y += 54; ctx.font = F.sub; ctx.fillStyle = '#2b5e43'; ctx.fillText(l, R, y); }
  ctx.direction = 'ltr'; ctx.textAlign = 'left'; ctx.font = '400 20px "DM Sans", system-ui, sans-serif'; ctx.fillStyle = '#9a9080';
  ctx.fillText('talqeeh.id/mawaris · alat belajar, bukan fatwa', M, h - 50);
  return canvas;
};

const save = (blob, name) => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
};

export const downloadMawarisJpg = async (t, opts = {}) => {
  const canvas = await drawMawarisTalkhis(t, opts);
  const blob = await new Promise(r => canvas.toBlob(r, 'image/jpeg', 0.93));
  if (!blob) throw new Error('Gagal membuat gambar');
  save(blob, 'Talkhisan faraidh - Talqeeh.jpg');
};

// Halaman cetak: gambar yang sama, satu halaman A4, browser menawarkan "Simpan sebagai PDF".
export const printMawaris = async (t, opts = {}) => {
  const w = window.open('', '_blank');
  const canvas = await drawMawarisTalkhis(t, opts);
  const src = canvas.toDataURL('image/jpeg', 0.93);
  if (!w) { const blob = await new Promise(r => canvas.toBlob(r, 'image/jpeg', 0.93)); save(blob, 'Talkhisan faraidh - Talqeeh.jpg'); return; }
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Talkhisan faraidh</title>
    <style>@page{size:A4;margin:10mm}html,body{margin:0}img{width:100%;display:block}</style></head>
    <body><img src="${src}">${CETAK_SEGERA}</body></html>`);
  w.document.close();
};
