/* Syahadah Talqeeh Boardgame (`game: 'boardgame'`, src/pages/monopoli.jsx) dan mode duel Arena Imtihan (battle-page.jsx): nama pemain dan gambar PNG 1200x800 yang diunduh.
   Nama orangnya ada di sesi login (session.name); profil belajar tidak menyimpan nama. Dites di scripts/syahadah.test.mjs. */
export const namaPelajar = (session, profile) => String(session?.name || profile?.name || '').replace(/\s+/g, ' ').trim();

// Pasang huruf tebal terbesar (paling besar `besar` px) yang membuat teksnya muat di `maks` px. Mengembalikan lebar teksnya.
export const muatkan = (ctx, teks, maks, besar) => {
  let px = besar;
  const pasang = () => { ctx.font = `bold ${px}px "DM Sans", sans-serif`; return ctx.measureText(teks).width; };
  let lebar = pasang();
  while (lebar > maks && px > 12) { px -= 1; lebar = pasang(); }
  return lebar;
};

export const gambarSyahadah = (canvas, { nama, materi, predikat, game, t }) => {
  const papan = game === 'boardgame';
  canvas.width = 1200;
  canvas.height = 800;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;

  // Background Parchment Gradient
  const bgGrad = ctx.createLinearGradient(0, 0, 1200, 800);
  bgGrad.addColorStop(0, '#0a120d');
  bgGrad.addColorStop(0.5, '#121e17');
  bgGrad.addColorStop(1, '#080d0a');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 1200, 800);

  // Ornate Gold Double Border
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 10;
  ctx.strokeRect(30, 30, 1140, 740);

  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(46, 46, 1108, 708);

  // Corner rosettes
  const drawCorner = (x, y) => {
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(x, y, 10, 0, Math.PI * 2);
    ctx.fill();
  };
  drawCorner(46, 46);
  drawCorner(1154, 46);
  drawCorner(46, 754);
  drawCorner(1154, 754);

  // Basmalah
  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 30px "Amiri", "Noto Naskh Arabic", serif';
  ctx.textAlign = 'center';
  ctx.fillText('بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ', 600, 105);

  // Header Title
  ctx.fillStyle = '#34d399';
  ctx.font = 'bold 34px "DM Sans", sans-serif';
  ctx.fillText(papan ? 'شَهَادَةُ إِتْمَامِ لُعْبَةِ تَلْقِيحٍ' : 'شَهَادَةُ إِتْمَامِ سَاحَةِ الِامْتِحَانِ', 600, 160);
  ctx.font = 'bold 16px "DM Sans", sans-serif';
  ctx.fillStyle = '#9ca3af';
  ctx.fillText(papan ? t('TALQEEH BOARDGAME — SERTIFIKAT LATIHAN') : t('TALQEEH • ARENA IMTIHAN — SERTIFIKAT LATIHAN'), 600, 192);

  // Gold Divider Line
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(350, 218);
  ctx.lineTo(850, 218);
  ctx.stroke();

  // Body text
  ctx.fillStyle = '#e5e7eb';
  ctx.font = '20px "DM Sans", sans-serif';
  ctx.fillText(papan ? t('Berdasarkan hasil Talqeeh Boardgame, Talqeeh mencatat bahwa:') : t('Berdasarkan hasil Arena Imtihan, Talqeeh mencatat bahwa:'), 600, 275);

  // Student Name
  ctx.fillStyle = '#fbbf24';
  muatkan(ctx, nama, 1000, 38);
  ctx.fillText(nama, 600, 335);

  // Subject
  ctx.fillStyle = '#e5e7eb';
  ctx.font = '22px "DM Sans", sans-serif';
  ctx.fillText(t('Telah berhasil menuntaskan dan menguasai materi muqarrar:'), 600, 395);

  ctx.fillStyle = '#6ee7b7';
  muatkan(ctx, materi, 1000, 28);
  ctx.fillText(materi, 600, 440);

  // Predikat / Taqdir Box
  // Kotaknya mengikuti panjang predikat, dan berhenti sebelum stempel di kanan bawah.
  const teksPredikat = `${t('PREDIKAT:')} ${predikat}`;
  const lebar = Math.max(520, muatkan(ctx, teksPredikat, 700, 24) + 60);
  ctx.fillStyle = '#064e3b';
  ctx.fillRect(600 - lebar / 2, 468, lebar, 70);
  ctx.strokeStyle = '#10b981';
  ctx.lineWidth = 2;
  ctx.strokeRect(600 - lebar / 2, 468, lebar, 70);

  ctx.fillStyle = '#fef08a';
  ctx.fillText(teksPredikat, 600, 512);

  // Digital Stamp / Seal (Red/Gold Circle)
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(980, 620, 65, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#ef4444';
  ctx.font = 'bold 15px "DM Sans", sans-serif';
  ctx.fillText('مَرْكَز تَلْقِيح', 980, 605);
  ctx.font = 'bold 13px "DM Sans", sans-serif';
  ctx.fillText('تَدْرِيب', 980, 625);
  ctx.fillText('TALQEEH 2026', 980, 645);

  // Date & Footer
  const today = new Date().toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' });
  ctx.fillStyle = '#9ca3af';
  ctx.font = '16px "DM Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${t('Kairo, Mesir')} • ${today}`, 70, 725);
  ctx.textAlign = 'right';
  ctx.fillText(`${t('Kode Sertifikat:')} TLQ-${Date.now().toString().slice(-6)}`, 1130, 725);

  // Penegasan: ini sertifikat latihan dari game, bukan dokumen resmi Universitas Al-Azhar.
  ctx.textAlign = 'center';
  ctx.font = '14px "DM Sans", sans-serif';
  ctx.fillStyle = '#6b7280';
  ctx.fillText(papan ? t('Sertifikat latihan dari game Talqeeh Boardgame, bukan ijazah atau sertifikat resmi Universitas Al-Azhar.') : t('Sertifikat latihan dari game Arena Imtihan Talqeeh — bukan ijazah atau sertifikat resmi Universitas Al-Azhar.'), 600, 700);
  return true;
};
