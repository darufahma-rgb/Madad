/* Talqeeh — unduh peta konsep sebagai gambar JPG.
   Peta di layar dirender dengan HTML (bisa dilipat, digeser, di-zoom), jadi untuk gambar seluruh peta digambar ulang di canvas:
   semua cabang terbuka, tata letak pohon dari kiri ke kanan, warna cabang sama dengan di layar. Tanpa pustaka tambahan. */
import { MM_COLORS, mmChildren, mmText } from './components/MindMap.jsx';

const W = 360, W_ROOT = 400, PAD = 18, GAP_X = 90, GAP_Y = 16, MARGIN = 60, HEADER = 130;
const FONT_LABEL = '700 22px "DM Sans", system-ui, sans-serif';
const FONT_ROOT = '800 28px "DM Sans", system-ui, sans-serif';
const FONT_AR = '400 25px "Noto Naskh Arabic", "Amiri", serif';
const FONT_NOTE = '400 17px "DM Sans", system-ui, sans-serif';
const LH = { label: 29, root: 36, ar: 40, note: 24 };

// Bungkus teks per kata sampai muat di lebar maksimum.
const wrap = (ctx, text, font, max) => {
  ctx.font = font;
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width <= max || !line) line = test;
    else { lines.push(line); line = w; }
  }
  if (line) lines.push(line);
  return lines;
};

const roundRect = (ctx, x, y, w, h, r) => {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
};

// Ukur satu kotak: baris label, Arab, dan keterangan.
const measure = (ctx, node, isRoot, withNotes) => {
  const t = mmText(node);
  const w = isRoot ? W_ROOT : W;
  const inner = w - PAD * 2;
  const label = t.label ? wrap(ctx, t.label, isRoot ? FONT_ROOT : FONT_LABEL, inner) : [];
  const ar = t.ar ? wrap(ctx, t.ar, FONT_AR, inner) : [];
  const noteText = withNotes ? (node.note || (isRoot ? node.detail : '')) : '';
  const note = noteText ? wrap(ctx, noteText, FONT_NOTE, inner) : [];
  const h = PAD * 2 + label.length * (isRoot ? LH.root : LH.label) + ar.length * LH.ar + note.length * LH.note + (note.length ? 6 : 0);
  return { w, h: Math.max(h, 64), label, ar, note };
};

// Tata letak pohon: tiap anak di kolom berikutnya, induk di tengah anak-anaknya.
const layout = (ctx, root, withNotes) => {
  const items = [];
  let maxDepth = 0;
  const place = (node, depth, top, color, isRoot) => {
    maxDepth = Math.max(maxDepth, depth);
    const m = measure(ctx, node, isRoot, withNotes);
    const kids = mmChildren(node);
    const item = { node, depth, color, isRoot, ...m, kids: [] };
    items.push(item);
    if (!kids.length) { item.y = top; return { item, bottom: top + m.h }; }
    let y = top;
    kids.forEach((c, i) => {
      const r = place(c, depth + 1, y, isRoot ? MM_COLORS[i % MM_COLORS.length] : color, false);
      item.kids.push(r.item);
      y = r.bottom + GAP_Y;
    });
    const span = y - GAP_Y - top;
    const first = item.kids[0], last = item.kids[item.kids.length - 1];
    const mid = (first.y + first.h / 2 + last.y + last.h / 2) / 2;
    item.y = Math.max(top, mid - m.h / 2);
    return { item, bottom: Math.max(top + span, item.y + m.h) };
  };
  const { bottom } = place(root, 0, 0, '#3ecf8e', true);
  const colX = (d) => (d === 0 ? 0 : W_ROOT + GAP_X + (d - 1) * (W + GAP_X));
  items.forEach(it => { it.x = colX(it.depth); });
  return { items, width: colX(maxDepth) + W, height: bottom };
};

const hexA = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

export const drawMindmap = async (root, { title = '', withNotes = true } = {}) => {
  try { await Promise.all([FONT_LABEL, FONT_ROOT, FONT_AR, FONT_NOTE].map(f => document.fonts.load(f))); } catch {}
  const probe = document.createElement('canvas').getContext('2d');
  const { items, width, height } = layout(probe, root, withNotes);
  const cw = width + MARGIN * 2, ch = height + MARGIN * 2 + HEADER;
  // Gambar tajam (2×) selama ukurannya masih aman untuk browser HP.
  const scale = Math.min(2, Math.sqrt(40e6 / (cw * ch)), 14000 / Math.max(cw, ch));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(cw * scale); canvas.height = Math.round(ch * scale);
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);

  ctx.fillStyle = '#0c0f0d'; ctx.fillRect(0, 0, cw, ch);
  const g = ctx.createRadialGradient(cw, 0, 0, cw, 0, Math.max(cw, ch) * 0.6);
  g.addColorStop(0, 'rgba(62,207,142,0.10)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);

  // Judul
  ctx.textBaseline = 'alphabetic'; ctx.direction = 'ltr'; ctx.textAlign = 'left';
  ctx.font = '600 18px "DM Sans", system-ui, sans-serif'; ctx.fillStyle = '#c9a86a';
  ctx.fillText('PETA KONSEP · TALQEEH', MARGIN, MARGIN + 18);
  ctx.font = '800 38px "DM Sans", system-ui, sans-serif'; ctx.fillStyle = '#f4f1ea';
  ctx.fillText(String(title || mmText(root).label || 'Peta konsep').slice(0, 90), MARGIN, MARGIN + 66);

  const ox = MARGIN, oy = MARGIN + HEADER;
  // Garis penghubung dulu, supaya berada di belakang kotak.
  for (const it of items) {
    for (const k of it.kids) {
      const x1 = ox + it.x + it.w, y1 = oy + it.y + it.h / 2, x2 = ox + k.x, y2 = oy + k.y + k.h / 2;
      ctx.strokeStyle = hexA(k.color, 0.7); ctx.lineWidth = it.isRoot ? 3.5 : 2.5;
      ctx.beginPath(); ctx.moveTo(x1, y1);
      ctx.bezierCurveTo(x1 + GAP_X * 0.55, y1, x2 - GAP_X * 0.55, y2, x2, y2); ctx.stroke();
    }
  }
  for (const it of items) {
    const x = ox + it.x, y = oy + it.y;
    roundRect(ctx, x, y, it.w, it.h, 16);
    ctx.fillStyle = it.isRoot ? 'rgba(62,207,142,0.16)' : '#161a18'; ctx.fill();
    ctx.lineWidth = it.isRoot ? 3 : 2; ctx.strokeStyle = hexA(it.color, it.isRoot ? 0.9 : 0.75); ctx.stroke();
    if (!it.isRoot) { ctx.fillStyle = it.color; roundRect(ctx, x, y + 12, 5, it.h - 24, 2.5); ctx.fill(); }
    let ty = y + PAD;
    ctx.direction = 'ltr'; ctx.textAlign = 'left';
    for (const line of it.label) {
      ty += it.isRoot ? LH.root : LH.label;
      ctx.font = it.isRoot ? FONT_ROOT : FONT_LABEL; ctx.fillStyle = '#f4f1ea';
      ctx.fillText(line, x + PAD, ty - 8);
    }
    if (it.ar.length) {
      ctx.direction = 'rtl'; ctx.textAlign = 'right';
      for (const line of it.ar) {
        ty += LH.ar;
        ctx.font = FONT_AR; ctx.fillStyle = '#e8d0a0';
        ctx.fillText(line, x + it.w - PAD, ty - 10);
      }
      ctx.direction = 'ltr'; ctx.textAlign = 'left';
    }
    if (it.note.length) {
      ty += 6;
      for (const line of it.note) {
        ty += LH.note;
        ctx.font = FONT_NOTE; ctx.fillStyle = '#a9a69d';
        ctx.fillText(line, x + PAD, ty - 6);
      }
    }
  }
  ctx.font = '400 15px "DM Sans", system-ui, sans-serif'; ctx.fillStyle = 'rgba(185,180,168,0.7)'; ctx.textAlign = 'right';
  ctx.fillText('talqeeh.id', cw - MARGIN, ch - 24);
  return canvas;
};

const safeName = (s) => String(s || 'Peta konsep').replace(/[\\/:*?"<>|]+/g, ' ').trim().slice(0, 80) || 'Peta konsep';

export const downloadMindmapJpg = async (root, { title = '', withNotes = true } = {}) => {
  const canvas = await drawMindmap(root, { title, withNotes });
  const blob = await new Promise(r => canvas.toBlob(r, 'image/jpeg', 0.92));
  if (!blob) throw new Error('Gagal membuat gambar');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${safeName(`Peta konsep - ${title}`)}.jpg`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
};

if (typeof window !== 'undefined') Object.assign(window, { drawMindmap, downloadMindmapJpg });
