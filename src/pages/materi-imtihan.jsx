import React, { useState, useEffect, useRef, useCallback } from 'react';
/* Talqeeh — Materi workshop "Menuju Imtihan: Belajar Efektif dengan AI" (7 Des 2026), mode slide.
   Route publik: /materi-imtihan. Satu layar satu slide; pindah dengan panah keyboard, ketuk sisi layar, atau geser.
   Tombol: C = catatan pemateri, F = layar penuh, G = daftar slide. Slide terakhir dibuka diingat per perangkat.
   Desain mengikuti landing page Talqeeh (gelap, zamrud, emas, kartu kaca).
   Nama peneliti dan tahun pada slide riset ditulis dari ingatan penyusun; cek ke sumbernya sebelum dikutip resmi. */

// Pemateri kedua (pengantar cara kerja AI). Ganti dengan nama lengkap dan gelarnya kalau mau.
const SPEAKER2 = 'Fairuz';
const MI_KEY = 'talqeeh_materi_imtihan_slide';
/* Bahasa visual mengikuti landing page Talqeeh: latar hampir hitam, DM Sans tebal, aksen zamrud dan emas, kartu kaca
   bergaris tipis, pola bintang delapan di latar. */
const C = { bg: '#0c0c0c', emerald: '#3ecf8e', emeraldSoft: '#86efac', gold: '#C9A86A', goldSoft: '#E8D0A0', ink: '#ededed', muted: '#a3a3a3', soft: '#737373',
  line: 'rgba(255,255,255,0.10)', glass: 'rgba(255,255,255,0.04)', glassStrong: 'rgba(255,255,255,0.07)' };
const fs = (min, vw, max) => ({ fontSize: `clamp(${min}px, ${vw}vw, ${max}px)` });
const HL = ({ children, gold }) => <span style={{ color: gold ? C.goldSoft : C.emerald }}>{children}</span>;

/* ── Potongan tata letak ── */
// Label kecil di atas judul: pil zamrud + keterangan emas, seperti label bagian di landing.
const Eyebrow = ({ children }) => {
  const [pill, ...rest] = String(children).split(' · ');
  return (
    <div className="flex flex-wrap items-center gap-2 mb-3 md:mb-5" style={fs(11, 1.05, 17)}>
      <span className="rounded-full px-3 py-1 font-semibold" style={{ border: '1px solid rgba(62,207,142,0.32)', background: 'rgba(62,207,142,0.10)', color: '#bbf7d0' }}>{pill}</span>
      {rest.length > 0 && <span style={{ color: C.goldSoft }}>{rest.join(' · ')}</span>}
    </div>
  );
};
const Title = ({ children }) => (
  <h2 style={{ ...fs(26, 4, 64), color: C.ink, lineHeight: 1.1, letterSpacing: '-0.02em' }} className="font-display font-extrabold mb-5 md:mb-8">{children}</h2>
);
const Lead = ({ children, className = '' }) => (
  <p style={{ ...fs(16, 1.95, 32), color: C.muted, lineHeight: 1.5 }} className={className}>{children}</p>
);
const Statement = ({ children }) => (
  <p style={{ ...fs(30, 5.2, 88), color: C.ink, lineHeight: 1.08, letterSpacing: '-0.03em' }} className="font-display font-extrabold">{children}</p>
);
const Chip = ({ children }) => (
  <span className="rounded-lg inline-flex items-center justify-center flex-shrink-0 font-semibold" style={{ ...fs(11, 1.1, 18), color: C.goldSoft, border: '1px solid rgba(232,208,160,0.25)', minWidth: 'clamp(30px, 3.2vw, 52px)', height: 'clamp(30px, 3.2vw, 52px)', padding: '0 6px' }}>{children}</span>
);
const Cards = ({ items }) => (
  <div className="grid md:grid-cols-3 gap-3 md:gap-5">
    {items.map(([num, title, body, cite], i) => (
      <div key={title} className="mi-rise rounded-2xl p-4 md:p-7" style={{ background: C.glass, border: `1px solid ${C.line}`, animationDelay: `${i * 110}ms` }}>
        {num && <div className="mb-3 md:mb-4"><Chip>{num}</Chip></div>}
        <h3 style={{ ...fs(18, 2, 34), color: C.ink, lineHeight: 1.15, letterSpacing: '-0.01em' }} className="font-display font-bold">{title}</h3>
        <p style={{ ...fs(14, 1.5, 25), color: C.muted, lineHeight: 1.5 }} className="mt-2 md:mt-3">{body}</p>
        {cite && <p style={{ ...fs(12, 1.15, 19), color: C.emerald }} className="mt-2 md:mt-4 font-semibold">{cite}</p>}
      </div>
    ))}
  </div>
);
const Rows = ({ items, wide, tight }) => (
  <div>
    {items.map(([when, title, body], i) => (
      <div key={title} className={`mi-rise md:flex md:items-baseline gap-4 md:gap-10 ${tight ? 'py-1.5 md:py-2.5' : 'py-2.5 md:py-4'}`} style={{ borderTop: `1px solid ${C.line}`, animationDelay: `${i * 110}ms` }}>
        {when && <div style={{ ...fs(12, 1.3, 23), color: C.emerald, width: wide ? undefined : 'clamp(96px, 13vw, 230px)' }} className="font-semibold flex-shrink-0">{when}</div>}
        <h3 style={{ ...fs(18, 2.1, 36), color: C.ink, lineHeight: 1.15, width: 'clamp(160px, 28vw, 520px)', letterSpacing: '-0.01em' }} className="font-display font-bold flex-shrink-0">{title}</h3>
        <p style={{ ...fs(14, 1.55, 26), color: C.muted, lineHeight: 1.45 }} className="flex-1 mt-0.5 md:mt-0">{body}</p>
      </div>
    ))}
  </div>
);
const Punch = ({ children }) => (
  <p style={{ ...fs(16, 1.8, 32), color: C.ink }} className="mt-4 md:mt-8 font-display font-bold">{children}</p>
);

// Satu putaran praktik: langkah di kiri, hasil yang diharapkan di kanan.
const Practice = ({ minutes, steps, goal, tip }) => (
  <div className="grid md:grid-cols-[1.35fr_1fr] gap-3 md:gap-6">
    <div className="rounded-2xl p-4 md:p-7" style={{ background: C.glass, border: `1px solid ${C.line}` }}>
      <div style={{ ...fs(11, 1.05, 17), color: C.goldSoft }} className="font-semibold uppercase tracking-widest mb-2 md:mb-4">Yang kamu lakukan</div>
      {steps.map((t, i) => (
        <div key={t} className="mi-rise flex items-start gap-3 md:gap-5 py-2 md:py-3" style={{ borderTop: i ? `1px solid ${C.line}` : 'none', animationDelay: `${i * 110}ms` }}>
          <Chip>{i + 1}</Chip>
          <p style={{ ...fs(15, 1.7, 29), color: C.ink, lineHeight: 1.4 }}>{t}</p>
        </div>
      ))}
    </div>
    <div className="flex flex-col gap-3 md:gap-5">
      <div className="mi-rise rounded-2xl p-4 md:p-7" style={{ background: 'linear-gradient(135deg, rgba(62,207,142,0.16), rgba(62,207,142,0.04))', border: '1px solid rgba(62,207,142,0.35)', animationDelay: '200ms' }}>
        <div className="flex items-center justify-between gap-3 mb-2 md:mb-3">
          <span style={{ ...fs(11, 1.05, 17), color: C.emerald }} className="font-semibold uppercase tracking-widest">Hasilnya</span>
          <span className="rounded-full px-3 py-1 font-bold" style={{ ...fs(12, 1.2, 20), background: C.emerald, color: '#0c0c0c' }}>{minutes} menit</span>
        </div>
        <p style={{ ...fs(15, 1.7, 29), color: C.ink, lineHeight: 1.4 }}>{goal}</p>
      </div>
      {tip && <p className="mi-rise" style={{ ...fs(13, 1.4, 23), color: C.muted, lineHeight: 1.5, animationDelay: '320ms' }}><b style={{ color: C.goldSoft }}>Ingat:</b> {tip}</p>}
    </div>
  </div>
);
// Prompt yang bisa disalin peserta dari HP masing-masing.
const PromptList = ({ items }) => {
  const [copied, setCopied] = useState(null);
  const copy = async (text, i) => { try { await navigator.clipboard.writeText(text); setCopied(i); setTimeout(() => setCopied(null), 1500); } catch {} };
  return (
    <div>
      {items.map(([use, text], i) => (
        <div key={use} className="mi-rise flex items-start gap-2.5 md:gap-6 py-1.5 md:py-3" style={{ borderTop: `1px solid ${C.line}`, animationDelay: `${i * 90}ms` }}>
          <div style={{ ...fs(11, 1.25, 22), color: C.emerald, width: 'clamp(62px, 11vw, 190px)' }} className="font-semibold flex-shrink-0 pt-0.5">{use}</div>
          <p style={{ ...fs(12, 1.42, 25), color: C.ink, lineHeight: 1.38 }} className="flex-1">{text}</p>
          <button onClick={() => copy(text, i)} className="rounded-full px-3 py-1 flex-shrink-0 font-semibold" style={{ ...fs(11, 1, 16), color: copied === i ? '#0c0c0c' : '#d4d4d4', background: copied === i ? C.emerald : C.glassStrong, border: `1px solid ${C.line}` }} data-copy>{copied === i ? 'Tersalin' : 'Salin'}</button>
        </div>
      ))}
    </div>
  );
};
// Slide cadangan tanya jawab: pertanyaan besar, lalu poin jawaban.
const Answer = ({ points }) => (
  <div>
    {points.map(([head, text], i) => (
      <div key={head} className="mi-rise md:flex md:items-baseline gap-4 md:gap-10 py-2.5 md:py-4" style={{ borderTop: `1px solid ${C.line}`, animationDelay: `${i * 110}ms` }}>
        <h3 style={{ ...fs(17, 1.9, 32), color: C.ink, width: 'clamp(160px, 26vw, 470px)', letterSpacing: '-0.01em', lineHeight: 1.2 }} className="font-display font-bold flex-shrink-0">{head}</h3>
        <p style={{ ...fs(14, 1.55, 26), color: C.muted, lineHeight: 1.45 }} className="flex-1 mt-0.5 md:mt-0">{text}</p>
      </div>
    ))}
  </div>
);


// Dua kolom: kapan AI dipakai dan kapan ditutup dulu.
const DoDont = ({ yesTitle, yes, noTitle, no }) => (
  <div className="grid md:grid-cols-2 gap-3 md:gap-8">
    {[[yesTitle, yes, true], [noTitle, no, false]].map(([title, items, ok], k) => (
      <div key={title} className="mi-rise rounded-2xl p-4 md:p-8" style={{ animationDelay: `${k * 130}ms`, background: ok ? 'linear-gradient(135deg, rgba(62,207,142,0.16), rgba(62,207,142,0.04))' : C.glass, border: ok ? '1px solid rgba(62,207,142,0.35)' : `1px solid ${C.line}` }}>
        <h3 style={{ ...fs(19, 2.2, 38), color: ok ? C.emerald : C.goldSoft, letterSpacing: '-0.01em' }} className="font-display font-bold mb-2 md:mb-4">{ok ? '✓ ' : '✕ '}{title}</h3>
        {items.map(t => (
          <p key={t} style={{ ...fs(14, 1.6, 27), color: C.ink, lineHeight: 1.45, borderTop: `1px solid ${C.line}` }} className="py-2 md:py-3">{t}</p>
        ))}
      </div>
    ))}
  </div>
);

// Mitos atau fakta: peserta menjawab dengan angkat tangan (tangan kiri = mitos, kanan = fakta), lalu pemateri mengetuk kartu untuk membuka jawabannya.
const MythFact = ({ items }) => {
  const [open, setOpen] = useState({});
  const toggle = (i) => setOpen(o => ({ ...o, [i]: !o[i] }));
  return (
    <div>
      <div className="flex items-center gap-3 flex-wrap -mt-2 md:-mt-4 mb-2 md:mb-3">
        <button onClick={() => setOpen(items.reduce((o, _, i) => ({ ...o, [i]: true }), {}))} className="rounded-full px-4 py-1 font-semibold" style={{ ...fs(12, 1.2, 20), background: C.glassStrong, border: `1px solid ${C.line}`, color: '#d4d4d4' }} data-mf-all>Buka semua</button>
        <span style={{ ...fs(12, 1.2, 20), color: C.muted }}>Tangan kiri untuk mitos, tangan kanan untuk fakta.</span>
      </div>
      <div className="grid md:grid-cols-2 gap-2 md:gap-3">
        {items.map(([text, fact, why], i) => {
          const on = !!open[i];
          return (
            <button key={text} onClick={() => toggle(i)} aria-expanded={on} data-mf-card className="mi-rise text-left rounded-2xl p-3 md:p-3.5"
              style={{ animationDelay: `${i * 90}ms`, background: on ? (fact ? 'linear-gradient(135deg, rgba(62,207,142,0.16), rgba(62,207,142,0.04))' : 'linear-gradient(135deg, rgba(248,113,113,0.14), rgba(248,113,113,0.03))') : C.glass, border: on ? `1px solid ${fact ? 'rgba(62,207,142,0.4)' : 'rgba(248,113,113,0.4)'}` : `1px solid ${C.line}`, color: C.ink }}>
              <div style={{ ...fs(14, 1.45, 24), lineHeight: 1.3 }} className="font-semibold">{text}</div>
              {on ? (
                <div className="mt-1.5 flex items-start gap-2">
                  <span className="rounded-full px-2.5 py-0.5 font-bold flex-shrink-0" style={{ ...fs(11, 1.1, 18), background: fact ? C.emerald : '#f87171', color: '#0c0c0c' }}>{fact ? 'FAKTA' : 'MITOS'}</span>
                  <p style={{ ...fs(12, 1.25, 20), color: C.muted, lineHeight: 1.35 }}>{why}</p>
                </div>
              ) : (
                <div style={{ ...fs(11, 1.1, 18), color: C.goldSoft }} className="mt-2 font-semibold">Mitos atau fakta? Ketuk untuk membuka</div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
// Perbandingan permintaan yang kurang baik dan yang baik, per keperluan. hideGood: kolom ✓ dikaburkan sampai diketuk, supaya peserta menebak bedanya dulu.
const BeforeAfter = ({ items, hideGood }) => {
  const [shown, setShown] = useState({});
  return (
  <div>
    {hideGood && <p style={{ ...fs(12, 1.25, 21), color: C.goldSoft }} className="mb-1 font-semibold">Tebak dulu bedanya, lalu ketuk barisnya untuk membuka versi yang baik.</p>}
    {items.map(([use, bad, good], i) => (
      <div key={use} onClick={() => hideGood && setShown(x => ({ ...x, [i]: true }))} data-ba-row className={`mi-rise py-2 md:py-4 ${hideGood && !shown[i] ? 'cursor-pointer' : ''}`} style={{ borderTop: `1px solid ${C.line}`, animationDelay: `${i * 130}ms` }}>
        <div style={{ ...fs(11, 1.15, 19), color: C.emerald }} className="font-semibold uppercase tracking-widest mb-1.5 md:mb-2">{use}</div>
        <div className="grid md:grid-cols-[0.8fr_1.6fr] gap-2 md:gap-6">
          <p style={{ ...fs(13, 1.45, 25), color: C.muted, lineHeight: 1.4 }}><b style={{ color: '#fca5a5' }}>✕ </b>{bad}</p>
          <p style={{ ...fs(13, 1.45, 25), color: C.ink, lineHeight: 1.4, filter: hideGood && !shown[i] ? 'blur(7px)' : 'none', transition: 'filter .3s', userSelect: hideGood && !shown[i] ? 'none' : 'auto' }}><b style={{ color: C.emerald }}>✓ </b>{good}</p>
        </div>
      </div>
    ))}
  </div>
  );
};
// Penghitung mundur sederhana untuk kegiatan singkat di kelas. Tombol dipakai dengan mouse atau ketuk.
const TimerBtn = ({ seconds, label }) => {
  const [left, setLeft] = useState(null);
  useEffect(() => {
    if (left == null || left <= 0) return undefined;
    const t = setTimeout(() => setLeft(x => x - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);
  const mm = (n) => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;
  const done = left === 0;
  return (
    <button onClick={() => setLeft(seconds)} data-mi-timer className="rounded-full font-bold"
      style={{ ...fs(15, 1.7, 30), padding: 'clamp(10px,1.2vw,20px) clamp(22px,2.6vw,44px)', background: done ? C.gold : left ? C.glassStrong : C.emerald, color: left && !done ? C.ink : '#0c0c0c', border: `1px solid ${C.line}` }}>
      {left == null ? `${label} · ${mm(seconds)}` : done ? 'Waktu habis. Berhenti dan angkat tangan' : mm(left)}
    </button>
  );
};
// Percobaan 60 detik: lihat daftar, tutup, tulis dari ingatan. Merasakan sendiri beda "kelihatan gampang" dan "bisa mengingat".
const RECALL_WORDS = [['قَلَمٌ', 'pena'], ['بَابٌ', 'pintu'], ['شَمْسٌ', 'matahari'], ['كِتَابٌ', 'buku'], ['مَاءٌ', 'air'], ['بَيْتٌ', 'rumah'], ['قَمَرٌ', 'bulan'], ['عِلْمٌ', 'ilmu']];
const RecallTest = () => {
  const [phase, setPhase] = useState('idle');   // idle | show | write | reveal
  const [left, setLeft] = useState(0);
  useEffect(() => {
    if (phase !== 'show' && phase !== 'write') return undefined;
    if (left <= 0) { setPhase(phase === 'show' ? 'write' : 'reveal'); setLeft(phase === 'show' ? 40 : 0); return undefined; }
    const t = setTimeout(() => setLeft(x => x - 1), 1000);
    return () => clearTimeout(t);
  }, [phase, left]);
  const start = () => { setPhase('show'); setLeft(20); };
  const list = (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-4">
      {RECALL_WORDS.map(([ar, id]) => (
        <div key={ar} className="rounded-2xl text-center py-3 md:py-6" style={{ background: C.glass, border: `1px solid ${C.line}` }}>
          <div dir="rtl" lang="ar" style={{ fontFamily: '"Aref Ruqaa", "Amiri", serif', ...fs(26, 3.2, 58), color: C.goldSoft, lineHeight: 1.3 }}>{ar}</div>
          <div style={{ ...fs(12, 1.2, 21), color: C.muted }}>{id}</div>
        </div>
      ))}
    </div>
  );
  return (
    <div data-mi-recall={phase}>
      {phase === 'idle' && (
        <div>
          <p style={{ ...fs(16, 2, 34), color: C.muted, lineHeight: 1.5 }} className="mb-5 md:mb-8">Delapan kata akan muncul selama 20 detik. Lalu layar ditutup dan kamu menulis sebanyak yang kamu ingat, di kertas atau HP.</p>
          <button onClick={start} className="rounded-full font-bold" data-mi-start style={{ ...fs(15, 1.7, 30), padding: 'clamp(10px,1.2vw,20px) clamp(22px,2.6vw,44px)', background: C.emerald, color: '#0c0c0c' }}>Mulai</button>
        </div>
      )}
      {phase === 'show' && (<div><div style={{ ...fs(14, 1.6, 28), color: C.emerald }} className="font-bold mb-3 md:mb-5">Hafalkan. Sisa {left} detik</div>{list}</div>)}
      {phase === 'write' && (
        <div className="text-center py-8 md:py-16">
          <div style={{ ...fs(20, 3, 52), color: C.ink }} className="font-display font-extrabold">Tutup layar. Tulis semuanya dari ingatan.</div>
          <div style={{ ...fs(40, 8, 120), color: C.emerald }} className="font-display font-extrabold mt-3 md:mt-6" data-mi-left>{left}</div>
        </div>
      )}
      {phase === 'reveal' && (<div><div style={{ ...fs(14, 1.6, 28), color: C.goldSoft }} className="font-bold mb-3 md:mb-5">Cocokkan. Berapa yang kamu ingat?</div>{list}
        <p style={{ ...fs(15, 1.7, 30), color: C.ink, lineHeight: 1.4 }} className="mt-4 md:mt-8 font-display font-bold">Saat dilihat, semuanya terasa mudah. Baru saat <HL>ditutup</HL> ketahuan yang benar-benar menempel.</p></div>)}
    </div>
  );
};

/* Naskah ucapan per slide: kalimat yang bisa dibaca pemateri apa adanya, atau dipakai sebagai kerangka. Dibaca di panel Naskah (tombol C) dan di halaman /event-imtihan/naskah. */
const NASKAH = {
  'cover': "Assalamu'alaikum warahmatullahi wabarakatuh. Saya Daru dari Talqeeh dan AIGYPT, bersama Fairuz, dan HPIM Mesir sebagai penyelenggara. Janji kami: malam ini setiap orang pulang membawa cara belajar yang bisa langsung dipakai.",
  'resah': "Muqarrar ratusan halaman, imtihan tinggal beberapa pekan. Angkat tangan: siapa yang sudah membaca satu bab berkali-kali tetapi tetap tidak menempel? (jeda sebentar) Tenang, itu bukan karena kalian kurang pintar.",
  'masalah': "Enam hal yang sering menyulitkan: muqarrar terlalu tebal, dosen terlalu cepat, kalimat Arab ruwet, tidak ada yang menguji, waktu mepet, dan cepat lupa. Angkat tangan untuk yang paling kalian rasakan. (hitung kasar) Simpan angkanya; jawabannya kita lihat di sesi praktik.",
  'liga': "Supaya suasananya hidup, kita main game sepanjang acara: Liga Imtihan. Bagi barisan tempat duduk jadi empat tim; panitia akan membantu. Tiap tim boleh memilih nama. Poin didapat dari menjawab mitos atau fakta, menebak prompt, menulis prompt terlengkap, dan skor kuis serta Arena tertinggi. Papan skor selalu bisa dilihat, dan juaranya diumumkan di akhir Sesi 4.",
  'agenda': "Gambaran acara kita: pengantar cara kerja AI dari Fairuz, dua sesi teori, jeda sholat Ashar sepuluh menit, praktik lebih dari satu jam, simulasi, lalu penutupan sebelum Maghrib. Siapkan satu bab yang akan diujikan. Sekarang saya persilakan Fairuz.",
  'ai-apa': "Sebelum kita bicara cara belajar, saya mau mengenalkan dulu bagaimana AI sebenarnya bekerja, karena itu menentukan cara kita memakainya. Kesalahpahaman pertama: banyak yang mengira AI seperti mesin pencari atau orang yang paham. Bukan. AI bahasa itu penyusun kata. Ia menebak kata berikutnya yang paling masuk akal, berdasarkan pola dari teks yang sangat banyak.",
  'ai-cara': "Secara sederhana ada tiga langkah. Pertama, ia belajar dari teks yang sangat banyak dan mengenali pola bahasa; ia tidak menghafal kitab halaman per halaman. Kedua, ia dilatih agar membantu, supaya jawabannya sopan, runtut, dan sesuai permintaan. Ketiga, saat kita bertanya, ia menyusun jawaban sepotong demi sepotong, memilih kata yang paling mungkin. Itu saja gambaran besarnya; tidak perlu lebih teknis dari ini.",
  'ai-salah': "Karena cara kerjanya begitu, ada tiga hal yang perlu kalian tahu. Satu, ia menyusun, bukan memeriksa: yang ia kejar adalah jawaban yang masuk akal, bukan yang sudah diverifikasi. Dua, ia bisa mengarang: nama kitab, nomor hadits, atau kutipan bisa terdengar nyata padahal tidak ada; istilahnya halusinasi. Tiga, pengetahuannya terbatas pada data latihannya, jadi materi khusus kuliah kalian bisa tidak ia kenal. Inilah sebabnya nanti kita punya kebiasaan mengecek.",
  'ai-token': "Satu istilah lagi yang akan kalian dengar sepanjang acara: token. AI membaca bukan per huruf atau per kata, tetapi per potongan yang disebut token. Dalam satu percakapan ia hanya memegang sejumlah teks, jadi yang terlalu panjang bisa terlewat. Dan pemakaian dihitung: makin panjang teks dan jawabannya, makin banyak token terpakai. Di Talqeeh, saldo token dipotong sesuai pemakaian, dan peserta hari ini sudah punya 10.000 token latihan.",
  'ai-materi': "Terakhir, ada dua cara memakai AI. Pertama, tanpa materi: ia menjawab dari ingatan data latihannya, jadi lebih mudah salah atau mengarang. Kedua, diberi materi kalian: jawabannya bersandar pada isi bab yang diunggah, dan mudah dicek karena bagian materinya bisa ditunjuk. Begitulah cara AI Partner di Talqeeh bekerja. Jadi pegang tiga hal: beri materi, beri aturan main, lalu cek ke kitab. Sekarang saya kembalikan ke Daru untuk masuk ke bagaimana belajar efektif dengan AI.",
  'kenal': "Ini kalimat kunci sesi pertama: yang kalian rasakan saat membaca ulang itu bukan paham, itu kenal. Materi jadi terasa akrab, dan otak mengira akrab sama dengan hafal. Baru ketahuan bedanya saat kitab ditutup dan kalian diminta menjelaskan. Kita buktikan langsung sebentar lagi.",
  'tes': "Kita coba satu percobaan kecil. Delapan kata akan muncul 20 detik. Hafalkan sebisanya. Setelah itu layar ditutup dan kalian menulis semua yang diingat. Jangan menoleh ke teman. (setelah kata terbuka) Siapa yang ingat delapan? Enam? Empat? Perhatikan: saat kata-kata itu terlihat, semuanya terasa gampang. Baru saat layar ditutup ketahuan yang benar-benar menempel. Inilah yang akan kita latih sore ini: menguji diri, bukan sekadar melihat.",
  'riset': "Para peneliti sudah lama menguji teknik belajar. Dunlosky dan kawan-kawan meninjau sepuluh teknik, dan stabilo serta baca ulang masuk kelompok manfaat rendah, padahal itu yang paling sering dipakai. Roediger dan Karpicke menemukan kelompok yang menguji diri mengingat lebih baik sepekan kemudian, padahal yang membaca ulang merasa lebih yakin. Dan mengulang dengan jarak membuat ingatan lebih awet. Intinya: dua cara paling populer ternyata paling lemah, dan dua yang paling ampuh jarang dipakai. Jangan dibacakan satu per satu.",
  'lupa': "Lupa itu bukan musuh. Ingat pengalaman menghafal Al-Qur'an: ayat yang sempat lupa lalu kita ulang biasanya justru paling kuat. Ada istilah dari Robert Bjork: kesulitan yang diinginkan. Belajar yang terasa berat itu yang menempel. Kalau terasa lancar terus, bisa jadi otak kita sedang tidak bekerja.",
  'turats': "Sebagian kalian mungkin khawatir soal berkah. Sebenarnya yang ditemukan sains sekarang sudah lama dipraktikkan ulama kita. Muraja'ah itu pengulangan berjarak. Mudzakarah itu menguji diri dan saling menyimak. Menulis talkhis sendiri itu menghasilkan dengan kata sendiri, bukan menyalin. Ada syair yang dinisbatkan kepada Imam Syafi'i: ilmu itu buruan dan tulisan adalah pengikatnya. AI hanya membuat mudzakarah bisa dilakukan jam dua pagi tanpa membangunkan teman sekamar.",
  'peran': "Lalu AI itu cocoknya untuk apa? Ada tiga peran yang sehat. Pertama pembuka jalan: menerjemahkan, menjelaskan kalimat yang ruwet, mengi'rab, jadi hambatan teknis hilang. Kedua penguji: membuat soal dari materi kalian dan menilai jawaban tahriri. Ketiga lawan diskusi: bertanya balik dan menunjukkan bagian yang belum kalian pahami. Perhatikan, ketiganya membuat kalian lebih banyak berpikir, bukan lebih sedikit.",
  'rusak': "Sekarang yang perlu dihindari. Saya sampaikan tanpa menghakimi karena hampir semua orang pernah melakukan ketiganya. Satu, minta jawaban jadi lalu dihafal: otak tidak bekerja, jadi tidak ada yang menempel. Dua, percaya tanpa mengecek: AI bisa salah dan bisa mengarang rujukan, dan kalau tidak dicek, salahnya ikut terhafal. Tiga, tidak pernah mencoba dulu: lima menit berpikir sendiri sebelum bertanya lebih berharga daripada satu jam dijelaskan.",
  'tutor': "Ini temuan terpenting hari ini. Ada penelitian pada siswa yang belajar matematika di Turki oleh Bastani dan kawan-kawan. Kelompok yang memakai AI yang memberi jawaban mengerjakan latihan dengan lebih bagus, tetapi saat ujian tanpa AI hasilnya lebih buruk daripada yang tidak memakai AI. Pada kelompok yang memakai AI model tutor, yang memberi petunjuk bukan jawaban, efek buruknya sebagian besar hilang. Jadi jangan minta jawaban, minta diuji. Nanti di sesi praktik kalian akan merasakan mode guru di Talqeeh yang bekerja seperti itu.",
  'mitos': "Kita main sebentar. Saya bacakan satu pernyataan, kalian jawab dengan angkat tangan: tangan kiri untuk mitos, tangan kanan untuk fakta. Pertama: makin sering dibaca ulang, makin hafal. (angkat tangan, lalu ketuk kartu) Mitos: membaca ulang membuat materi terasa akrab, bukan hafal. Kedua: lupa berarti belajarmu gagal. Mitos juga, lupa itu bagian dari proses. Ketiga: AI yang terdengar yakin pasti benar. Mitos, ia menyusun jawaban yang masuk akal, bukan yang diverifikasi. Keempat: menguji diri lebih berguna daripada menambah bacaan. Fakta. Kelima: AI yang memberi petunjuk lebih baik untuk belajar daripada yang langsung memberi jawaban. Fakta. Keenam: begadang semalam lebih efektif daripada satu jam sehari selama sepuluh hari. Mitos. Kalau waktu mepet, cukup empat atau lima kartu, atau tekan Buka semua. Tim yang kompak menjawab benar dapat satu poin: tekan angka tim.",
  'kapan': "Aturan praktisnya mudah diingat: AI dipakai setelah kalian berusaha sendiri, bukan sebelum. Pakai AI saat ada kalimat yang ruwet dan sudah dicoba sendiri, saat butuh diuji, saat butuh penilaian jawaban tahriri, saat ingin tahu bagian mana yang lemah, dan menjelang imtihan saat butuh bacaan inti untuk dihafal, yaitu Talkhis muqarrar di Talqeeh. Tutup AI saat pertama kali membaca bab, saat menghafal matan atau ta'rif, dan tentu saat ujian. Untuk talkhis: tulis dulu dari ingatan kalian sendiri, itu latihan mengingatnya. Setelah itu bandingkan dengan Talkhis Talqeeh, dan pakai hasilnya sebagai bacaan inti untuk dihafal.",
  'cek': "Karena AI bisa salah, kita perlu kebiasaan mengecek, dan caranya cepat. Pertama, minta AI menunjuk bagian materi yang jadi dasar jawabannya, lalu buka bagian itu. Kedua, cocokkan istilah, ta'rif, dan hukum dengan muqarrar; kalau tidak ketemu, anggap belum benar. Ketiga, kalau berbeda dengan penjelasan duktur atau kitab, yang dipegang kitab dan duktur; tanyakan ke beliau.",
  'batas': "Satu kalimat yang saya mau kalian bawa pulang: AI itu khadim, bukan syaikh. Ia membantu sampai ke kitab dan ke duktur, bukan menggantikan keduanya. Kitab dan duktur tetap hakimnya.",
  'alur': "Ini yang paling penting dibawa pulang, silakan difoto. Satu bab, lima langkah. Satu, baca sendiri dulu dan tandai yang tidak paham; AI belum dipakai. Dua, pahami: tanyakan hanya bagian yang ditandai; AI sebagai penjelas. Tiga, rangkum sendiri dengan kata sendiri, baru bandingkan dengan Ringkasan atau Talkhis Talqeeh; AI hanya sebagai pembanding. Empat, uji diri dengan kuis, flashcard, atau soal tahriri, kitab ditutup; AI sebagai penguji. Lima, ulang berjarak: yang salah diulang besok, lalu tiga hari lagi, dan flashcard Talqeeh menjadwalkannya untuk kalian.",
  'alat': "Lima langkah tadi punya alatnya di Talqeeh, dan tidak semuanya wajib dipakai. Langkah satu, baca sendiri: kalau muqarrar tebal, Ilmi Index memetakan isi dan halamannya; kalau dosen berbicara cepat, Live Caption membuat transkrip Arab dengan terjemahnya. Langkah dua, pahami: Tutor mode guru dan latihan i'rab. Langkah tiga, rangkum: tulis sendiri dulu, lalu bandingkan dengan Ringkasan atau Talkhis muqarrar, yaitu talkhis Arab siap hafal yang dicek kelengkapannya. Langkah empat, uji diri: flashcard, kuis, tahriri yang dinilai AI, dan Arena Imtihan. Langkah lima, ulang: flashcard muncul lagi hari ke-1, 3, 7, dan 14, dan Kurasah menyimpan catatan serta soal yang salah. Satu hal jujur: Talkhis, Live Caption, dan Ilmi Index memakai token, sedangkan Kurasah gratis.",
  'contoh': "Saya ceritakan satu malam sebagai contoh. Bab mubtada' dan khabar. Baca sendiri 20 menit; ada satu bagian yang tidak paham, yaitu kapan khabar wajib didahulukan. Tandai hanya itu. Lalu tanya bagian itu saja, satu syarat demi satu syarat dengan contoh. Kemudian tulis talkhis lima baris dengan kata sendiri, baru dibandingkan dengan Ringkasan atau Talkhis Talqeeh: ternyata satu syarat terlewat. Lalu kuis lima soal tanpa catatan: benar tiga, salah dua. Dua soal yang salah dicatat untuk diulang besok pagi dan tiga hari lagi. Total sekitar satu jam, dan dua soal yang salah itulah hasil terpenting malam itu. Babnya boleh diganti dengan bab kalian.",
  'tanya': "Cara bertanya menentukan kualitas jawaban. Tiga prinsip: beri konteks, yaitu maddah, tingkat, dan kitabnya; minta bertahap, satu bagian dulu, jangan seluruh bab; dan minta ditanya balik supaya kalian yang berpikir. Lihat contoh di bawah, lalu bandingkan dengan sekadar mengetik 'jelaskan bab ini'.",
  'rumus': "Supaya mudah, ini empat bagian prompt yang baik. Konteks: tingkat, fakultas, maddah, bab. Tugas: satu hal yang jelas. Aturan main: misalnya jangan jelaskan dulu, satu per satu, tunggu jawabanku. Format: poin, tabel, atau kuis. Lihat contohnya, tiap bagian diwarnai berbeda. Bagian yang paling sering dilupakan dan paling menentukan adalah aturan main.",
  'sebelum': "Lihat bedanya untuk tiga keperluan, tapi tebak dulu. Saya bacakan kolom kiri, kalian tebak bedanya akan seperti apa, lalu saya ketuk untuk membuka versi yang baik. Memahami: bukan 'jelaskan bab ini', tetapi satu syarat dengan satu contoh, lalu cek apakah sudah paham. Menghafal: bukan 'bantu aku hafal', tetapi aku menjawab dari ingatan dan kamu mengoreksi kata kuncinya. Latihan ujian: bukan 'buatkan soal', tetapi lima soal tahriri, jangan beri jawabannya, tunggu jawabanku satu per satu. Permintaannya mirip, hasilnya sangat berbeda. Tim yang paling tepat menebak bedanya dapat satu poin.",
  'coba': "Sekarang giliran kalian, dua menit. Pilih satu bab yang kalian bawa, tulis satu prompt dengan empat bagian tadi, lalu tukar dengan teman sebelah dan periksa apakah keempat bagiannya ada. Mulai timer. (setelah waktu habis) Dua orang boleh membacakan promptnya, dan kita lihat bersama apakah sudah lengkap. Tim dengan prompt paling lengkap dapat dua poin.",
  'prompt': "Supaya tidak mulai dari nol, ini lima prompt siap salin untuk lima keperluan: memahami, diuji, tahriri, i'rab, dan merangkum. Buka talqeeh.id/event-imtihan di HP, pilih Sesi 2, tekan Salin, lalu ganti bagian dalam kurung siku dengan maddah dan bab kalian. Tempel di Tutor Talqeeh atau AI pilihan kalian. Untuk prompt yang lebih lengkap per maddah, ada di Library Talqeeh. Perhatikan bahwa hampir semuanya memuat aturan 'jangan beri jawabannya dulu'.",
  'jadwal': "Soal waktu: cicil, jangan borong. H-30 sampai H-15 garap bab baru, satu bab sehari dengan alur lima langkah. H-14 sampai H-4 latihan soal, ulang yang salah, kerjakan soal tahun lalu dengan waktu. H-3 sampai H-1 berhenti menambah materi, ulang ringkasan sendiri, dan tidur cukup, karena begadang merugikan dua kali. Satu jam sehari selama sepuluh hari mengalahkan sepuluh jam dalam semalam. Angkanya bisa disesuaikan dengan jadwal imtihan masing-masing.",
  'jawab': "Ingat enam masalah tadi? Yang paling banyak angkat tangan adalah nomor tadi, jadi saya mulai dari sana. Muqarrar tebal: Ilmi Index memetakan isi dan halaman pembahasannya. Dosen terlalu cepat: Live Caption membuat transkrip Arab dengan terjemahnya, dan bagian yang ditekankan ditandai. Kalimat Arab ruwet: di Materi dan I'rab kalian bisa memblok kalimat dan melihat terjemah serta i'rab dengan mode latihan; itu putaran dua. Tidak ada yang menguji: kuis, tahriri yang dinilai AI, dan Arena Imtihan dari bab kalian sendiri; itu putaran empat. Waktu mepet: Talkhis muqarrar, ringkasan Arab per judul yang dicek kelengkapannya dan siap dicetak. Cepat lupa: flashcard muncul lagi hari ke-1, 3, 7, dan 14, dan Kurasah menyimpan catatan di satu tempat. Satu hal jujur: Talkhis, Live Caption, dan Ilmi Index memakai token, Kurasah gratis. Peserta hari ini sudah punya 10.000 token latihan.",
  'siap': "Sekarang praktik. Dua menit untuk tiga hal. Pertama, masuk ke talqeeh.id dengan akun Google yang dipakai mendaftar workshop. Kedua, siapkan satu bab: PDF, foto halaman kitab, atau catatan, dan pilih yang memang akan diujikan. Ketiga, token latihan sudah ada: peserta workshop mendapat 10.000 token hari ini; kalau belum masuk, buka talqeeh.id/event sekali. Kalau tersangkut login atau koneksi, angkat tangan, panitia akan datang.",
  'praktik': "Ini peta praktik 65 menit, lima putaran. Sepuluh menit unggah materi. Lima belas menit pahami: ringkasan dan peta konsep, lalu blok satu kalimat Arab untuk terjemah dan i'rab. Lima belas menit tutor mode guru. Dua puluh menit hafalkan dan uji diri: flashcard, kuis, satu soal tahriri, lalu Arena Imtihan. Majelis Waris jalan paralel untuk yang belajar faraidh. Saya peragakan di layar dulu tiap putaran, baru kalian mengikuti.",
  'p1': "Putaran satu, unggah materi. Buka menu AI Partner, buat materi baru, unggah PDF atau foto halaman kitab atau tempel teksnya, beri judul sesuai nama bab, lalu simpan. Cukup satu bab. Kalau memotret kitab, potret tegak dan terang. Kalau hasil PDF jadi simbol acak, centang pilihan baca dari gambar halaman, atau pakai foto halamannya. Perhatikan sendiri: setelah materinya tersimpan, Ringkasan dan Peta Konsep sudah ada, dan kalian belum menulis satu prompt pun.",
  'p2': "Putaran dua, pahami. Tulis dulu lima baris ringkasan kalian sendiri, lalu buka langkah Pahami dan bandingkan dengan tab Ringkasan dan Peta Konsep; tandai yang terlewat. Lalu di tab Materi dan I'rab, blok satu kalimat Arab yang paling ruwet dan lihat terjemah harfiyah serta terjemah bebasnya. Nyalakan Mode latihan pada i'rab: tebak kedudukan tiap kata dulu, baru buka jawabannya. Ingat, Ringkasan dan Talkhis Talqeeh itu melengkapi, bukan menggantikan latihan kalian menulis sendiri.",
  'p3': "Putaran tiga, tutor mode guru. Buka langkah Tanya, tab Tutor dan Syafawi, dan pastikan tombolnya 'Mode guru: aktif'. Tanyakan satu hal yang tadi kalian tandai tidak paham. AI akan memberi petunjuk dan 'Giliranmu', bukan jawaban jadi. Coba jawab dua kali sebelum menekan 'Sudah coba, kasih jawabannya'. Kalau ada yang kesal karena tidak langsung dijawab, itu tandanya berhasil. Perhatikan: ia menuntun kalian, bukan menggantikan kalian berpikir.",
  'p4': "Putaran empat, hafalkan dan uji diri, putaran terpanjang. Di langkah Hafalkan, tab Flashcard: jawab dalam hati dulu baru balik kartunya. Di langkah Uji Diri, tab Kuis: kerjakan tanpa melihat catatan, catat soal yang salah. Lalu tab Latihan Tahriri: tulis jawaban dan minta dinilai AI, lihat bagian mana yang kurang seperti mushahhih menilainya. Kalau masih ada waktu, masuk Arena Imtihan. Jangan mengejar nilai sempurna; yang dicari justru soal yang salah. Skor Arena atau kuis tertinggi di tiap tim, tim dengan skor terbaik dapat tiga poin.",
  'p5': "Bonus untuk yang sedang belajar faraidh: Majelis Waris. Pilih satu kasus di Level 1 atau 2, tekan Hitung, lihat bagian tiap ahli waris, lalu coba mode Tebak dulu. Ini alat belajar, bukan fatwa. Untuk pembagian waris yang sebenarnya, rujuk ulama. Yang tidak belajar faraidh boleh melanjutkan putaran empat.",
  'simulasi': "Sekarang simulasi. Sepuluh menit kerjakan kuis dari bab yang tadi diunggah, tanpa melihat catatan. Ada tantangan tim: tim mana yang skor kuisnya tertinggi, mereka dapat tiga poin. Dua menit evaluasi: lihat mana yang salah, itulah yang belum menempel. Empat menit komitmen: tulis tiga hal, yaitu bab pekan ini, jam belajarnya, dan kapan mengulang. Terakhir dua menit untuk mengumumkan juara Liga Imtihan.",
  'juara': "Waktunya kita umumkan juara Liga Imtihan. Saya buka dari peringkat tiga. (klik) Lalu peringkat dua. (klik) Dan juara kita adalah… (klik, konfeti) Tepuk tangan untuk semua tim. Tapi ingat, hasil terpenting hari ini bukan siapa yang menang, melainkan daftar soal yang salah, karena itulah bahan belajar kalian malam ini.",
  'ranking1': "Sebelum kita tutup, satu permainan: Ranking 1 Imtihan, seperti kuis di TV dulu. Semua berdiri. Soal muncul acak dari materi hari ini dan soal-soal Azhari. Jawab dengan mengacungkan jari: satu jari untuk A, dua untuk B, tiga untuk C, empat untuk D. Yang salah atau tidak menjawab duduk. Panitia membantu menghitung yang masih berdiri. Yang tersisa terakhir adalah juara satu. Siap? Kita mulai.",
  'leaderboard': "Inilah papan peringkat hari ini. Di kiri, Liga tim: tim dengan skor tertinggi di paling atas. Di kanan, tiga juara Ranking 1 Imtihan: tolong sebutkan nama tiga orang yang terakhir berdiri. (ketik nama dan pilih tim) Tepuk tangan untuk mereka semua, dan untuk semua yang sudah berani menjawab.",
  'nasehat': "Delapan nasihat untuk dibawa pulang. Satu, tutup kitabnya, baru tahu kamu hafal atau belum. Dua, coba dulu baru tanya. Tiga, jangan minta jawaban, minta diuji. Empat, yang salah itu harta karun. Lima, cicil, jangan borong. Enam, AI itu khadim, bukan syaikh. Tujuh, jaga adab: niat, doa, dan hormat kepada guru. Delapan, mulai malam ini, satu bab. Bacakan pelan dan beri jeda.",
  'pulang': "Tiga hal untuk malam ini: alur lima langkah, lima prompt, dan daftar soal yang salah dari simulasi tadi. Semua slide ini bisa dibuka lagi di talqeeh.id/event-imtihan, dan kalau mau melanjutkan, ada Program 30 Hari di talqeeh.id/program-30-hari. Silakan difoto atau disimpan alamatnya.",
  'penutup': "AI tidak membuat kalian pintar. Otak kalian yang dipaksa bekerja, itulah yang membuat pintar. AI hanya membuat latihannya lebih banyak dan lebih cepat. Terima kasih kepada HPIM Mesir, panitia, dan semua yang hadir. Kita tutup dengan doa. Pertanyaan lanjutan silakan di grup WhatsApp peserta. Mulai malam ini, satu bab.",
  'faq-berkah': "Kekhawatiran yang wajar dan berangkat dari niat menjaga ilmu. Alat bantu ilmu selalu ada: kertas, percetakan, mu'jam, syarah, dan hasyiyah dulu juga hal baru, semuanya memudahkan dan ilmu tetap terjaga. Berkah datang dari niat, adab, kesungguhan, dan mengamalkan ilmu, dan itu tetap harus kalian bawa sendiri. Yang perlu dijaga: jangan sampai alat menggantikan mujahadah. Kalau AI membuat kita berhenti berpikir, di situ masalahnya, bukan di alatnya.",
  'faq-salah': "AI memang bisa salah. Ia bisa keliru menjelaskan dan mengarang rujukan, misalnya nama kitab atau nomor hadits. Anggap ia teman belajar yang pintar tetapi tidak maksum. Kalau berbeda dengan muqarrar, yang dipegang muqarrar; tanyakan ke duktur atau senior kalau ragu. Dan mengecek ke kitab itu bagian dari belajar, justru membuat materinya lebih menempel.",
  'faq-biaya': "Jawab apa adanya, jangan menjadi sesi jualan. Akun gratis: masuk dengan Google sudah bisa mencoba sebagian Library dan token coba untuk AI Partner. AI memakai token, bukan langganan: token dipotong sesuai pemakaian, tidak hangus, habis baru isi lagi. Peserta hari ini sudah mendapat 10.000 token. Harga paket terbaru ada di halaman Paket di talqeeh.id.",
};


/* ── Liga Imtihan: game tim sepanjang acara ──
   Empat tim, poin ditambah pemateri dengan menekan angka 1–4 (atau tombol di papan skor, tombol S). Skor tersimpan di browser
   perangkat pemateri (localStorage) supaya terbawa saat pindah antarsesi. Tidak ada server: semua jawaban peserta lewat angkat tangan. */
const LEAGUE_KEY = 'talqeeh_liga_v1';
const LEAGUE_COLORS = ['#3ecf8e', '#E8D0A0', '#7dd3fc', '#fda4af'];
const freshLeague = () => ({ names: ['Tim Nahwu', 'Tim Sharaf', 'Tim Balaghah', 'Tim Mantiq'], scores: [0, 0, 0, 0], mute: false, winners: [{ name: '', team: -1 }, { name: '', team: -1 }, { name: '', team: -1 }], bonus: false });
const readLeague = () => {
  try { const v = JSON.parse(localStorage.getItem(LEAGUE_KEY) || 'null'); if (v && Array.isArray(v.scores) && v.scores.length === 4 && Array.isArray(v.names)) return { ...freshLeague(), ...v }; } catch {}
  return freshLeague();
};
const saveLeague = (l) => { try { localStorage.setItem(LEAGUE_KEY, JSON.stringify(l)); } catch {} };
let beepCtx = null;
const beep = (freq = 880) => {
  try {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    beepCtx = beepCtx || new AC();
    const o = beepCtx.createOscillator(), g = beepCtx.createGain();
    o.type = 'triangle'; o.frequency.value = freq; g.gain.value = 0.06;
    o.connect(g); g.connect(beepCtx.destination); o.start(); o.stop(beepCtx.currentTime + 0.14);
  } catch {}
};
const leagueOrder = (l) => l.scores.map((sc, i) => ({ i, sc })).sort((a, b) => b.sc - a.sc || a.i - b.i);

// Papan skor: lapisan di atas slide. Nama tim bisa diganti, poin ditambah atau dikurangi.
const LeagueBoard = ({ league, award, rename, reset, toggleMute, onClose }) => {
  const order = leagueOrder(league);
  const top = order[0].sc;
  return (
    <div className="absolute inset-0 z-20 overflow-y-auto p-4 md:p-10" style={{ background: 'rgba(8,14,11,0.96)' }} onClick={onClose} data-mi-board>
      <div className="max-w-2xl mx-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <div className="text-lg font-bold" style={{ color: C.gold }}>🏆 Liga Imtihan</div>
          <button onClick={onClose} className="px-3 h-8 rounded-lg text-xs font-semibold border border-white/20 text-white">Tutup</button>
        </div>
        <div className="space-y-2.5">
          {league.names.map((name, i) => (
            <div key={i} className="flex items-center gap-2 md:gap-3 rounded-2xl px-3 md:px-4 py-3" style={{ background: C.glass, border: `1px solid ${top > 0 && league.scores[i] === top ? LEAGUE_COLORS[i] : C.line}` }} data-mi-team>
              <span className="w-3 h-8 rounded-full flex-shrink-0" style={{ background: LEAGUE_COLORS[i] }}/>
              <span className="font-bold w-5 text-sm" style={{ color: C.muted }}>{i + 1}</span>
              <input value={name} onChange={(e) => rename(i, e.target.value)} aria-label={`Nama tim ${i + 1}`} className="flex-1 min-w-0 bg-transparent outline-none font-display font-bold text-lg md:text-2xl" style={{ color: C.ink }}/>
              {top > 0 && league.scores[i] === top && <span aria-label="Terdepan">👑</span>}
              <span className="font-display font-extrabold tabular-nums text-3xl md:text-5xl w-14 md:w-20 text-right" style={{ color: LEAGUE_COLORS[i] }} data-mi-score>{league.scores[i]}</span>
              <div className="flex gap-1.5">
                <button onClick={() => award(i, -1)} className="w-9 h-9 rounded-full font-bold border border-white/20 text-white" aria-label={`Kurangi poin ${name}`}>−</button>
                <button onClick={() => award(i, 1)} className="w-9 h-9 rounded-full font-bold" style={{ background: LEAGUE_COLORS[i], color: '#0c0c0c' }} aria-label={`Tambah poin ${name}`}>+</button>
                <button onClick={() => award(i, 2)} className="px-2.5 h-9 rounded-full font-bold text-sm border" style={{ borderColor: LEAGUE_COLORS[i], color: LEAGUE_COLORS[i] }} aria-label={`Tambah dua poin ${name}`}>+2</button>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button onClick={toggleMute} className="px-3 h-8 rounded-full text-xs font-semibold border border-white/15 text-[#d4d4d4]">{league.mute ? '🔇 Suara mati' : '🔔 Suara nyala'}</button>
          <button onClick={() => { if (window.confirm('Atur ulang semua skor ke nol?')) reset(); }} className="px-3 h-8 rounded-full text-xs font-semibold border border-white/15 text-[#d4d4d4]">Atur ulang skor</button>
        </div>
        <p className="mt-4 text-xs" style={{ color: C.muted }}>Tekan angka 1 sampai 4 di slide mana pun untuk menambah satu poin ke tim itu. Tekan S untuk membuka atau menutup papan ini.</p>
      </div>
    </div>
  );
};

// Tiap soal: [pertanyaan, pilihan, indeks jawaban benar, penjelasan, kategori: materi | azhari]
const RANKING_QUESTIONS = [["Menurut ulasan Dunlosky dkk., dua teknik belajar yang paling populer tetapi manfaatnya rendah adalah…", ["Menguji diri dan latihan soal", "Stabilo dan baca ulang", "Mencicil dan mengulang berjarak", "Peta konsep dan flashcard"], 1, "Stabilo dan baca ulang masuk kelompok manfaat rendah.", "materi"], ["AI bahasa bekerja dengan cara…", ["Mencari jawaban di internet lalu menyalinnya", "Memeriksa kebenaran fakta sebelum menjawab", "Menebak kata berikutnya dari pola teks yang sangat banyak", "Membuka kitab halaman per halaman"], 2, "Ia menyusun jawaban yang masuk akal, bukan memeriksa.", "materi"], ["Istilah untuk AI yang mengarang rujukan padahal tidak ada adalah…", ["Token", "Halusinasi", "Konteks", "Prompt"], 1, "Nama kitab atau nomor hadits bisa terdengar nyata padahal tidak ada.", "materi"], ["Token adalah…", ["Kata sandi akun", "Potongan teks yang dibaca dan dihitung AI", "Jenis soal imtihan", "Nama model AI"], 1, "AI membaca per potongan yang disebut token.", "materi"], ["Di langkah pertama alur lima langkah, apa yang dilakukan?", ["Minta AI meringkas bab", "Baca sendiri dulu dan tandai yang tidak paham", "Tulis talkhis dengan AI", "Kerjakan soal tahriri"], 1, "AI belum dipakai di langkah pertama.", "materi"], ["Fitur Talqeeh untuk memetakan isi muqarrar tebal beserta halamannya adalah…", ["Live Caption", "Kurasah", "Ilmi Index", "Arena Imtihan"], 2, "Ilmi Index menyusun peta isi dan nomor halaman pembahasan.", "materi"], ["Fitur Talqeeh yang membuat transkrip Arab dengan terjemah dari kuliah adalah…", ["Live Caption", "Majelis Waris", "Mufradat", "Kurasah"], 0, "Live Caption: transkrip Arab dengan terjemah.", "materi"], ["Flashcard Talqeeh memunculkan kartu yang sudah hafal lagi pada hari ke…", ["1, 2, 3, 4", "1, 3, 7, 14", "5, 10, 15, 20", "7, 14, 30, 60"], 1, "Pengulangan berjarak: hari ke-1, 3, 7, dan 14.", "materi"], ["AI menyebut nama kitab yang tidak kamu kenal. Langkah terbaik?", ["Langsung dihafal", "Cek ke kitab atau duktur", "Percaya karena jawabannya terdengar yakin", "Minta AI mengulang dengan lebih yakin"], 1, "Kitab dan duktur hakimnya.", "materi"], ["Bagian “aturan main” dalam prompt yang baik, contohnya…", ["Aku tingkat 1 Ushuluddin", "Jangan jelaskan dulu, uji aku satu per satu", "Jawab dalam bentuk tabel", "Bab mubtada’ dan khabar"], 1, "Konteks, tugas, aturan main, dan format adalah empat bagian prompt.", "materi"], ["Menurut penelitian Bastani dkk., AI model tutor…", ["Membuat nilai ujian turun lebih jauh", "Menghilangkan sebagian besar efek buruk AI yang memberi jawaban", "Tidak ada bedanya", "Hanya cocok untuk menghafal"], 1, "Memberi petunjuk, bukan jawaban.", "materi"], ["Mana yang BUKAN peran AI yang sehat?", ["Pembuka jalan", "Penguji", "Lawan diskusi", "Pengganti syaikh"], 3, "AI itu khadim, bukan syaikh.", "materi"], ["Menurut slide jadwal, satu jam sehari selama sepuluh hari…", ["Kalah dari sepuluh jam semalam", "Mengalahkan sepuluh jam dalam semalam", "Sama saja", "Hanya cukup untuk menghafal"], 1, "Cicil, jangan borong.", "materi"], ["Mode di Tutor Talqeeh yang memberi petunjuk dulu, bukan jawaban, adalah…", ["Mode latihan", "Mode guru", "Mode cepat", "Mode hafalan"], 1, "Mode guru: petunjuk dan “Giliranmu”.", "materi"], ["Apa yang dianjurkan pada H-3 sampai H-1 sebelum imtihan?", ["Menambah materi baru sebanyak mungkin", "Berhenti menambah materi, ulang ringkasan sendiri, tidur cukup", "Begadang setiap malam", "Mengganti semua catatan"], 1, "Begadang merugikan dua kali.", "materi"], ["Majelis Waris di Talqeeh adalah…", ["Fatwa pembagian waris resmi", "Alat belajar faraidh, bukan fatwa", "Kalkulator zakat", "Layanan tanya ulama"], 1, "Untuk pembagian waris sebenarnya, rujuk ulama.", "materi"], ["Menurut delapan nasihat, apa yang disebut “harta karun”?", ["Soal yang salah", "Nilai sempurna", "Jawaban dari AI", "Catatan yang rapi"], 0, "Yang salah itu bahan belajarmu.", "materi"], ["AI Partner Talqeeh menjawab dengan bersandar pada…", ["Ingatan AI saja", "Materi yang kamu unggah", "Hasil pencarian Google", "Pendapat pemakai lain"], 1, "Karena itu jawabannya mudah dicek ke materi.", "materi"], ["Berapa token latihan yang didapat peserta workshop hari ini?", ["1.000", "5.000", "10.000", "100.000"], 2, "Token tidak hangus.", "materi"], ["Menurut nasihat penutup, AI itu…", ["Syaikh", "Khadim, bukan syaikh", "Hakim", "Pengganti kitab"], 1, "Kitab dan duktur tetap hakimnya.", "materi"], ["Universitas Al-Azhar pertama kali didirikan di Kairo pada masa Dinasti…", ["Fatimiyah", "Abbasiyah", "Utsmaniyah", "Umayyah"], 0, "Dibangun pada abad ke-10 Masehi pada masa Fatimiyah.", "azhari"], ["Nama “Al-Azhar” umumnya dinisbatkan kepada…", ["Fatimah Az-Zahra", "Aisyah", "Khadijah", "Maryam"], 0, "Dinisbatkan kepada Fatimah Az-Zahra.", "azhari"], ["Alfiyah Ibnu Malik adalah nazham tentang ilmu…", ["Nahwu dan sharaf", "Faraidh", "Mantiq", "Tajwid"], 0, "Sekitar seribu bait; “alfiyah” berarti seribuan.", "azhari"], ["Matan As-Sullam Al-Munawraq karya Al-Akhdhari adalah matan ilmu…", ["Mantiq", "Balaghah", "Tajwid", "Hadits"], 0, "Matan ringkas ilmu mantiq.", "azhari"], ["Kitab Riyadhus Shalihin disusun oleh…", ["Imam An-Nawawi", "Imam Al-Ghazali", "Imam Asy-Syafi'i", "Imam As-Suyuthi"], 0, "Imam An-Nawawi.", "azhari"], ["Kitab Al-Arba'in An-Nawawiyyah memuat berapa hadits?", ["40", "42", "45", "50"], 1, "Namanya “arba'in” (empat puluh), tetapi memuat 42 hadits.", "azhari"], ["Tafsir Al-Jalalain ditulis oleh…", ["Al-Mahalli dan As-Suyuthi", "Ath-Thabari dan Ibnu Katsir", "Ar-Razi dan Al-Qurthubi", "Az-Zamakhsyari dan Al-Baidhawi"], 0, "Jalaluddin Al-Mahalli dan Jalaluddin As-Suyuthi.", "azhari"], ["Matan Al-Jazariyyah karya Ibnul Jazari adalah pegangan ilmu…", ["Tajwid", "Nahwu", "Faraidh", "Ushul fiqh"], 0, "Matan tentang tajwid.", "azhari"], ["Matan Al-Waraqat karya Imam Al-Haramain Al-Juwaini adalah ilmu…", ["Ushul fiqh", "Mustholah hadits", "Balaghah", "Tasawuf"], 0, "Matan ringkas ushul fiqh.", "azhari"], ["Imtihan syafawi adalah ujian yang dikerjakan secara…", ["Lisan", "Tulis", "Praktik lapangan", "Daring"], 0, "Syafawi berarti lisan; tahriri berarti tulis.", "azhari"], ["Istilah “duktur” yang akrab di Azhar berarti…", ["Dosen", "Petugas administrasi", "Teman sekamar", "Penjaga perpustakaan"], 0, "Duktur: dosen (doktor).", "azhari"], ["Mata uang Mesir adalah…", ["Pound Mesir", "Dinar", "Riyal", "Rupee"], 0, "Dalam bahasa Arab disebut junaih.", "azhari"], ["Surah terpanjang dalam Al-Qur'an adalah…", ["Al-Baqarah", "Ali Imran", "An-Nisa'", "Al-Kahfi"], 0, "Al-Baqarah, 286 ayat.", "azhari"], ["Jumlah surah dalam Al-Qur'an adalah…", ["99", "110", "114", "120"], 2, "114 surah.", "azhari"], ["Bagian suami jika istri yang wafat tidak meninggalkan anak atau cucu adalah…", ["1/2", "1/4", "1/3", "1/6"], 0, "Setengah jika tidak ada keturunan, seperempat jika ada.", "azhari"], ["Dalam kalimat كَتَبَ الطَّالِبُ الدَّرْسَ, kata الدَّرْسَ berkedudukan sebagai…", ["Maf'ul bih manshub", "Fa'il marfu'", "Mubtada' marfu'", "Khabar marfu'"], 0, "Objek yang dikenai pekerjaan, berharakat fathah.", "azhari"], ["Tiga cabang ilmu balaghah adalah…", ["Ma'ani, Bayan, Badi'", "Nahwu, Sharaf, Imla'", "Lughah, Adab, Naqd", "Arudh, Qafiyah, Insya'"], 0, "Ma'ani, Bayan, dan Badi'.", "azhari"], ["Madzhab fiqh Ahlussunnah yang dikenal diajarkan di Al-Azhar berjumlah…", ["Dua", "Tiga", "Empat", "Lima"], 2, "Hanafi, Maliki, Syafi'i, dan Hanbali.", "azhari"], ["Talaqqi berarti…", ["Belajar langsung berhadapan dengan guru", "Membaca sendiri di perpustakaan", "Menghafal lewat rekaman", "Belajar lewat ujian"], 0, "Belajar langsung dari syaikh atau duktur.", "azhari"], ["Matan Al-Ajurrumiyyah adalah pengantar ilmu…", ["Nahwu", "Mantiq", "Faraidh", "Balaghah"], 0, "Matan ringkas nahwu karya Ibnu Ajurrum.", "azhari"]];

// Ranking 1 Imtihan: soal pilihan ganda acak. Semua peserta berdiri; menjawab A sampai D dengan mengacungkan 1 sampai 4 jari; yang salah duduk;
// tersisa satu orang = juara 1. Pemateri mengetuk soal berikutnya, panitia menghitung yang masih berdiri.
const shuffledOf = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const poolFor = (mode) => RANKING_QUESTIONS.map((_, i) => i).filter(i => mode === 'semua' || RANKING_QUESTIONS[i][4] === mode);
const RankingGame = ({ league }) => {
  const [mode, setMode] = useState('semua');   // semua | materi | azhari
  const [order, setOrder] = useState(() => shuffledOf(poolFor('semua')));
  const [pos, setPos] = useState(-1);           // -1 = belum ada soal
  const [phase, setPhase] = useState('idle');   // idle | q | reveal
  const [secs, setSecs] = useState(15);
  const [left, setLeft] = useState(15);
  const [alive, setAlive] = useState(50);
  const [round, setRound] = useState(0);
  const cur = pos >= 0 ? RANKING_QUESTIONS[order[pos]] : null;
  const muted = !!league?.mute;
  useEffect(() => {
    if (phase !== 'q') return undefined;
    if (left <= 0) { setPhase('reveal'); if (!muted) beep(660); return undefined; }
    if (left <= 3 && !muted) beep(1000);
    const t = setTimeout(() => setLeft(x => x - 1), 1000);
    return () => clearTimeout(t);
  }, [phase, left, muted]);
  const next = () => {
    let o = order, p = pos + 1;
    if (p >= o.length) { o = shuffledOf(poolFor(mode)); setOrder(o); p = 0; }
    setPos(p); setRound(r => r + 1); setLeft(secs); setPhase('q');
  };
  const clamp = (v) => Math.max(0, Math.min(999, Number(v) || 0));
  const won = alive === 1 && round > 0 && phase !== 'q';
  const allOut = alive === 0 && round > 0;
  const finalists = alive > 0 && alive <= 3 && round > 0;
  const letters = ['A', 'B', 'C', 'D'];
  return (
    <div data-ranking1 data-r1-phase={phase}>
      <div className="flex items-end justify-between gap-3 flex-wrap mb-3 md:mb-5">
        <div>
          <Eyebrow>Ranking 1 · Soal acak</Eyebrow>
          <h2 style={{ ...fs(26, 4, 64), color: C.ink, lineHeight: 1.05, letterSpacing: '-0.02em' }} className="font-display font-extrabold">Ranking 1 <HL gold>Imtihan</HL></h2>
        </div>
        <div className="text-right">
          <div style={{ ...fs(11, 1.1, 18), color: C.muted }} className="uppercase tracking-widest font-semibold">Masih berdiri</div>
          <div className="font-display font-extrabold tabular-nums" style={{ ...fs(34, 5.2, 84), color: won ? C.gold : C.emerald, lineHeight: 1 }} data-r1-alive>{won ? '👑 1' : alive}</div>
        </div>
      </div>

      {phase === 'idle' && round === 0 && (
        <div className="rounded-2xl p-4 md:p-7" style={{ background: C.glass, border: `1px solid ${C.line}` }}>
          <ol style={{ ...fs(14, 1.6, 28), color: C.ink, lineHeight: 1.55 }} className="space-y-1.5 list-decimal pl-5">
            <li>Semua <b style={{ color: C.emerald }}>berdiri</b>.</li>
            <li>Soal muncul. Jawab dengan <b style={{ color: C.emerald }}>mengacungkan jari</b>: 1 jari = A, 2 = B, 3 = C, 4 = D.</li>
            <li>Yang <b style={{ color: '#fca5a5' }}>salah atau tidak menjawab duduk</b>. Panitia menghitung yang masih berdiri.</li>
            <li>Tersisa satu orang: <b style={{ color: C.goldSoft }}>juara 1</b>.</li>
          </ol>
          <div className="mt-4 flex items-center gap-3 flex-wrap">
            <span style={{ ...fs(13, 1.4, 24), color: C.muted }}>Waktu menjawab:</span>
            {[10, 15, 20].map(v => <button key={v} onClick={() => { setSecs(v); setLeft(v); }} className="rounded-full px-3.5 py-1 font-semibold" style={{ ...fs(12, 1.3, 22), background: secs === v ? C.emerald : C.glassStrong, color: secs === v ? '#0c0c0c' : '#d4d4d4', border: `1px solid ${C.line}` }}>{v} detik</button>)}
            <span style={{ ...fs(13, 1.4, 24), color: C.muted }} className="ml-2">Soal:</span>
            {[['semua', 'Semua'], ['materi', 'Materi hari ini'], ['azhari', 'Azhari']].map(([id, label]) => <button key={id} onClick={() => { setMode(id); setOrder(shuffledOf(poolFor(id))); }} data-r1-mode={id} className="rounded-full px-3.5 py-1 font-semibold" style={{ ...fs(12, 1.3, 22), background: mode === id ? C.gold : C.glassStrong, color: mode === id ? '#1a1a1a' : '#d4d4d4', border: `1px solid ${C.line}` }}>{label} ({poolFor(id).length})</button>)}
            <span style={{ ...fs(13, 1.4, 24), color: C.muted }} className="ml-2">Jumlah pemain:</span>
            <input type="number" min="0" value={alive} onChange={(e) => setAlive(clamp(e.target.value))} aria-label="Jumlah pemain awal" className="w-20 rounded-xl px-3 py-1 text-center font-bold outline-none" style={{ background: C.glassStrong, border: `1px solid ${C.line}`, color: C.ink }} data-r1-count/>
          </div>
        </div>
      )}

      {cur && (
        <div>
          <div className="relative h-2 rounded-full overflow-hidden mb-3 md:mb-4" style={{ background: 'rgba(255,255,255,0.10)' }} aria-hidden="true">
            <div className="h-full" style={{ width: phase === 'q' ? `${(left / secs) * 100}%` : '0%', background: left <= 3 ? '#f87171' : C.emerald, transition: 'width 1s linear, background .3s' }}/>
          </div>
          <div className="flex items-baseline justify-between gap-3 mb-1.5" style={{ display: won ? 'none' : undefined }}>
            <span style={{ ...fs(12, 1.2, 20), color: C.goldSoft }} className="font-semibold uppercase tracking-widest">Soal {round}<span className="ml-2 rounded-full px-2 py-0.5 normal-case tracking-normal" style={{ background: cur[4] === 'azhari' ? C.gold : C.emerald, color: '#0c0c0c' }} data-r1-cat>{cur[4] === 'azhari' ? 'Azhari 🕌' : 'Materi'}</span></span>
            <span className="font-display font-extrabold tabular-nums" style={{ ...fs(20, 3, 48), color: left <= 3 && phase === 'q' ? '#f87171' : C.ink }} data-r1-left>{phase === 'q' ? left : phase === 'reveal' ? 'Waktu habis' : ''}</span>
          </div>
          <p style={{ ...fs(17, 2.5, 44), color: C.ink, lineHeight: 1.25 }} className="font-display font-bold mb-3 md:mb-5" data-r1-question>{cur[0]}</p>
          <div className="grid md:grid-cols-2 gap-2 md:gap-3">
            {cur[1].map((opt, i) => {
              const right = phase === 'reveal' && i === cur[2];
              const dim = phase === 'reveal' && i !== cur[2];
              return (
                <div key={opt} className="rounded-2xl px-3.5 md:px-5 py-2.5 md:py-4 flex items-center gap-3" data-r1-option={right ? 'benar' : 'x'}
                  style={{ background: right ? 'linear-gradient(135deg, rgba(62,207,142,0.28), rgba(62,207,142,0.08))' : C.glass, border: right ? '2px solid rgba(62,207,142,0.8)' : `1px solid ${C.line}`, opacity: dim ? 0.38 : 1, transition: 'opacity .3s' }}>
                  <span className="rounded-full flex-shrink-0 flex items-center justify-center font-extrabold" style={{ width: 'clamp(28px, 3.2vw, 52px)', height: 'clamp(28px, 3.2vw, 52px)', background: right ? C.emerald : C.glassStrong, color: right ? '#0c0c0c' : C.goldSoft, ...fs(14, 1.7, 28) }}>{letters[i]}</span>
                  <span style={{ ...fs(14, 1.7, 30), color: C.ink, lineHeight: 1.3 }}>{opt}</span>
                </div>
              );
            })}
          </div>
          {phase === 'reveal' && !won && <p style={{ ...fs(13, 1.45, 25), color: C.muted }} className="mt-2 md:mt-3">Jawaban: <b style={{ color: C.emerald }}>{letters[cur[2]]}</b>. {cur[3]}</p>}
        </div>
      )}

      {won && <p className="mt-3 font-display font-extrabold" style={{ ...fs(18, 2.6, 44), color: C.goldSoft }} data-r1-champion>Juara 1 Ranking 1 Imtihan! Tepuk tangan 👏</p>}
      {allOut && <p className="mt-3" style={{ ...fs(15, 1.8, 30), color: '#fca5a5' }}>Semua gugur. Jawab soal tambahan, siapa yang paling cepat benar menjadi juara.</p>}
      {finalists && !won && <p className="mt-3 font-bold" style={{ ...fs(14, 1.7, 30), color: C.goldSoft }}>Babak final: tersisa {alive} orang!</p>}

      <div className="mt-3 md:mt-5 flex flex-wrap items-center gap-2 md:gap-3">
        {phase === 'q'
          ? <button onClick={() => { setLeft(0); }} className="rounded-full font-bold" data-r1-reveal style={{ ...fs(14, 1.6, 26), padding: 'clamp(8px,1vw,14px) clamp(18px,2.2vw,36px)', background: C.gold, color: '#1a1a1a' }}>Tampilkan jawaban</button>
          : <button onClick={next} disabled={won} className="rounded-full font-bold" data-r1-next style={{ ...fs(14, 1.6, 26), padding: 'clamp(8px,1vw,14px) clamp(18px,2.2vw,36px)', background: C.emerald, color: '#0c0c0c', opacity: won ? 0.4 : 1 }}>{round === 0 ? 'Mulai: soal acak' : 'Soal acak berikutnya'}</button>}
        {round > 0 && phase !== 'q' && (
          <div className="flex items-center gap-1.5">
            <span style={{ ...fs(12, 1.3, 22), color: C.muted }}>Sisa berdiri:</span>
            {[-10, -5, -1].map(d => <button key={d} onClick={() => setAlive(a => clamp(a + d))} className="rounded-full px-3 py-1 font-semibold" style={{ ...fs(12, 1.3, 22), background: C.glassStrong, border: `1px solid ${C.line}`, color: '#d4d4d4' }}>{d}</button>)}
            <input type="number" min="0" value={alive} onChange={(e) => setAlive(clamp(e.target.value))} aria-label="Sisa pemain" className="w-16 rounded-xl px-2 py-1 text-center font-bold outline-none" style={{ background: C.glassStrong, border: `1px solid ${C.line}`, color: C.ink }} data-r1-count/>
            <button onClick={() => setAlive(a => clamp(a + 1))} className="rounded-full px-3 py-1 font-semibold" style={{ ...fs(12, 1.3, 22), background: C.glassStrong, border: `1px solid ${C.line}`, color: '#d4d4d4' }}>+1</button>
          </div>
        )}
        {round > 0 && <button onClick={() => { setPos(-1); setPhase('idle'); setRound(0); setLeft(secs); setOrder(shuffledOf(poolFor(mode))); }} className="ml-auto rounded-full px-3 py-1 font-semibold" style={{ ...fs(12, 1.3, 22), border: `1px solid ${C.line}`, color: C.muted }}>Mulai ulang</button>}
      </div>
    </div>
  );
};


// Papan peringkat: tim (otomatis dari skor) dan tiga juara Ranking 1 (nama diketik panitia atau pemateri).
const LeaderboardSlide = ({ league, award, updateLeague }) => {
  const order = leagueOrder(league);
  const max = Math.max(1, order[0].sc);
  const medal = ['🥇', '🥈', '🥉'];
  const setWinner = (k, patch) => updateLeague(l => ({ ...l, winners: l.winners.map((w, i) => (i === k ? { ...w, ...patch } : w)) }));
  const champ = league.winners[0];
  const canBonus = champ && champ.name.trim() && champ.team >= 0 && !league.bonus;
  return (
    <>
      <Eyebrow>Sesi 4 · Papan peringkat</Eyebrow>
      <Title>Leaderboard <HL gold>hari ini</HL></Title>
      <div className="grid md:grid-cols-2 gap-3 md:gap-6" data-leaderboard>
        <div className="rounded-2xl p-4 md:p-6" style={{ background: C.glass, border: `1px solid ${C.line}` }}>
          <div style={{ ...fs(12, 1.2, 20), color: C.goldSoft }} className="font-semibold uppercase tracking-widest mb-2 md:mb-3">Liga tim</div>
          {order.map(({ i, sc }, rank) => (
            <div key={i} className="mb-2 md:mb-3" data-lb-team>
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-display font-bold" style={{ ...fs(15, 1.9, 34), color: LEAGUE_COLORS[i] }}>{rank + 1}. {league.names[i]}{rank === 0 && sc > 0 ? ' 👑' : ''}</span>
                <span className="font-display font-extrabold tabular-nums" style={{ ...fs(18, 2.4, 42), color: C.ink }}>{sc}</span>
              </div>
              <div className="h-2 rounded-full mt-1 overflow-hidden" style={{ background: 'rgba(255,255,255,0.10)' }}><div className="h-full rounded-full" style={{ width: `${(sc / max) * 100}%`, background: LEAGUE_COLORS[i], transition: 'width .5s' }}/></div>
            </div>
          ))}
        </div>
        <div className="rounded-2xl p-4 md:p-6" style={{ background: C.glass, border: `1px solid ${C.line}` }}>
          <div style={{ ...fs(12, 1.2, 20), color: C.goldSoft }} className="font-semibold uppercase tracking-widest mb-2 md:mb-3">Juara Ranking 1 Imtihan</div>
          {league.winners.map((w, k) => (
            <div key={k} className="flex items-center gap-2 mb-2" data-lb-winner>
              <span style={{ ...fs(20, 2.4, 40) }}>{medal[k]}</span>
              <input value={w.name} onChange={(e) => setWinner(k, { name: e.target.value })} placeholder={`Nama juara ${k + 1}`} aria-label={`Nama juara ${k + 1}`} className="flex-1 min-w-0 rounded-xl px-3 py-1.5 outline-none font-display font-bold" style={{ ...fs(14, 1.7, 30), background: C.glassStrong, border: `1px solid ${C.line}`, color: C.ink }}/>
              <select value={w.team} onChange={(e) => setWinner(k, { team: Number(e.target.value) })} aria-label={`Tim juara ${k + 1}`} className="rounded-xl px-2 py-1.5 outline-none" style={{ ...fs(12, 1.3, 22), background: C.glassStrong, border: `1px solid ${C.line}`, color: w.team >= 0 ? LEAGUE_COLORS[w.team] : C.muted }}>
                <option value={-1}>Tim</option>
                {league.names.map((n, i) => <option key={i} value={i}>{n}</option>)}
              </select>
            </div>
          ))}
          <div className="mt-2 flex items-center gap-2 flex-wrap">
            <button disabled={!canBonus} onClick={() => { award(champ.team, 3); updateLeague(l => ({ ...l, bonus: true })); }} className="rounded-full px-4 py-1.5 font-bold" data-lb-bonus style={{ ...fs(12, 1.3, 22), background: canBonus ? C.emerald : C.glassStrong, color: canBonus ? '#0c0c0c' : C.muted, opacity: canBonus ? 1 : 0.6 }}>{league.bonus ? 'Bonus +3 sudah diberikan' : '+3 poin untuk tim juara 1'}</button>
            <span style={{ ...fs(11, 1.1, 18), color: C.muted }}>Opsional: isi nama dan tim juara 1 dulu.</span>
          </div>
        </div>
      </div>
    </>
  );
};

// Pengumuman juara bertahap: peringkat 3, lalu 2, lalu 1, dengan konfeti.
const JuaraSlide = ({ league }) => {
  const [stage, setStage] = useState(0);
  const order = leagueOrder(league);
  const any = order[0].sc > 0;
  const podium = [order[1], order[0], order[2]];      // kiri, tengah, kanan
  const rank = { [order[0].i]: 1, [order[1].i]: 2, [order[2].i]: 3 };
  const shown = (r) => (r === 3 ? stage >= 1 : r === 2 ? stage >= 2 : stage >= 3);
  const medal = { 1: '🥇', 2: '🥈', 3: '🥉' };
  const heights = { 1: 'clamp(150px, 26vh, 260px)', 2: 'clamp(110px, 19vh, 190px)', 3: 'clamp(80px, 14vh, 140px)' };
  const champs = order.filter(x => x.sc === order[0].sc);
  return (
    <>
      <Eyebrow>Sesi 4 · Hasil liga</Eyebrow>
      <Title>Juara <HL gold>Liga Imtihan</HL></Title>
      {!any ? (
        <Lead>Belum ada poin yang tercatat. Tekan angka 1 sampai 4 selama acara untuk menambah poin tim.</Lead>
      ) : (
        <div className="relative">
          <div className="flex items-end justify-center gap-2 md:gap-6" data-mi-podium>
            {podium.map((t) => {
              const r = rank[t.i];
              return (
                <div key={t.i} className="flex flex-col items-center" style={{ width: 'clamp(90px, 22vw, 300px)', opacity: shown(r) ? 1 : 0, transform: shown(r) ? 'none' : 'translateY(24px)', transition: 'opacity .5s, transform .5s' }} data-mi-place={r}>
                  <div style={{ ...fs(26, 3.4, 60) }}>{medal[r]}</div>
                  <div className="font-display font-extrabold text-center" style={{ ...fs(14, 2, 36), color: LEAGUE_COLORS[t.i], lineHeight: 1.1 }}>{league.names[t.i]}</div>
                  <div className="rounded-t-2xl w-full flex items-start justify-center pt-2 font-display font-extrabold tabular-nums" style={{ height: heights[r], marginTop: 8, background: `linear-gradient(180deg, ${LEAGUE_COLORS[t.i]}55, ${LEAGUE_COLORS[t.i]}12)`, border: `1px solid ${LEAGUE_COLORS[t.i]}66`, color: C.ink, ...fs(22, 3, 52) }}>{t.sc}</div>
                </div>
              );
            })}
          </div>
          <div className="mt-4 md:mt-6 flex items-center justify-center gap-4 flex-wrap">
            {stage < 3
              ? <button onClick={() => setStage(x => x + 1)} className="rounded-full font-bold" data-mi-reveal style={{ ...fs(14, 1.6, 28), padding: 'clamp(8px,1vw,16px) clamp(20px,2.4vw,40px)', background: C.emerald, color: '#0c0c0c' }}>{stage === 0 ? 'Buka peringkat 3' : stage === 1 ? 'Buka peringkat 2' : 'Buka juara!'}</button>
              : <p className="font-display font-extrabold text-center" style={{ ...fs(18, 2.6, 46), color: C.goldSoft }} data-mi-champion>{champs.length > 1 ? `Seri: ${champs.map(c => league.names[c.i]).join(' dan ')}` : `Selamat, ${league.names[champs[0].i]}!`}</p>}
          </div>
          {stage >= 3 && (
            <div className="pointer-events-none absolute inset-x-0 -top-6 h-0 overflow-visible" aria-hidden="true" data-mi-confetti>
              {Array.from({ length: 36 }, (_, k) => (
                <span key={k} className="mi-confetti" style={{ left: `${(k * 29) % 100}%`, background: LEAGUE_COLORS[k % 4], animationDelay: `${(k % 9) * 0.12}s`, animationDuration: `${2.2 + (k % 5) * 0.35}s` }}/>
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
};

/* ── Isi slide ── tone: 'emerald' | 'gold' | 'plain' (warna cahaya latar). notes = catatan pemateri. */
const SLIDES = [
  { id: 'cover', label: 'Sampul', tone: 'emerald', notes: 'Salam, perkenalan singkat. Sebut AIGYPT dan Talqeeh satu kalimat saja. Janji sesi ini: tiga jam, dan setiap orang pulang membawa cara belajar yang bisa langsung dipakai malam ini.',
    body: () => (
      <div className="flex flex-col justify-between h-full">
        <div>
          <Eyebrow>Workshop · AIGYPT × HPIM Mesir</Eyebrow>
          <h1 style={{ ...fs(44, 8.4, 136), color: C.ink, lineHeight: 0.98, letterSpacing: '-0.04em' }} className="font-display font-extrabold">Menuju <HL>Imtihan</HL></h1>
          <p style={{ ...fs(20, 3.2, 52), color: C.goldSoft, lineHeight: 1.15, letterSpacing: '-0.02em' }} className="font-display font-bold mt-3 md:mt-5">Belajar efektif dengan AI</p>
        </div>
        <div className="mt-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p style={{ ...fs(16, 1.8, 30), color: C.ink }} className="font-display font-bold">Daru Fahmaa Muliawan, Lc.</p>
            <p style={{ ...fs(13, 1.4, 24), color: C.muted }} className="mt-1">Founder Talqeeh & AIGYPT</p>
            <p style={{ ...fs(14, 1.5, 26), color: C.ink }} className="font-display font-bold mt-3 md:mt-4">{SPEAKER2}</p>
            <p style={{ ...fs(13, 1.4, 24), color: C.muted }} className="mt-1">Pengantar cara kerja AI</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {['Senin, 7 Desember 2026', '14.00–17.00', '302Labs, Kairo'].map(t => (
              <span key={t} className="rounded-full px-3.5 py-1.5" style={{ ...fs(12, 1.2, 20), color: C.ink, background: C.glassStrong, border: `1px solid ${C.line}` }}>{t}</span>
            ))}
          </div>
        </div>
      </div>
    ) },
  { id: 'resah', label: 'Keresahan', tone: 'plain', notes: 'Minta angkat tangan. Biarkan mereka tertawa mengakui. Jangan langsung memberi solusi; tahan dulu sampai slide berikutnya.',
    body: () => (<>
      <Eyebrow>Sebelum mulai</Eyebrow>
      <Statement>Muqarrar ratusan halaman. <HL>Imtihan tinggal beberapa pekan.</HL></Statement>
      <Lead className="mt-6 md:mt-12">Siapa yang sudah membaca berkali-kali, tetapi tetap tidak menempel?</Lead>
    </>) },
  { id: 'masalah', label: 'Apa yang menyulitkanmu', tone: 'gold', notes: 'Waktu sekitar 2 menit. Bacakan satu per satu dan minta angkat tangan; catat kasar mana yang paling banyak. Jangan dijawab dulu. Jawabannya muncul di slide “Enam masalah tadi” dan di sesi praktik. Dengan begitu peserta merasa dibicarakan, dan demo terasa menjawab, bukan menjual.',
    body: () => (<>
      <Eyebrow>Sebelum mulai</Eyebrow>
      <Title>Mana yang <HL gold>paling kamu rasakan?</HL></Title>
      <Cards items={[
        ['', 'Muqarrar terlalu tebal', 'Ratusan halaman, dan bingung mulai dari mana.'],
        ['', 'Dosen terlalu cepat', 'Bahasa Arab yang cepat atau ‘ammiyah, catatan ketinggalan.'],
        ['', 'Kalimat Arab ruwet', 'I’rabnya tidak ketemu, terjemahnya meragukan.'],
        ['', 'Tidak ada yang menguji', 'Tidak tahu sudah siap atau belum.'],
        ['', 'Waktu mepet', 'Imtihan dekat, ringkasan belum ada.'],
        ['', 'Cepat lupa', 'Catatan berserakan, yang kemarin sudah hilang.'],
      ]}/>
    </>) },
  { id: 'liga', label: 'Liga Imtihan', tone: 'gold', notes: 'Waktu sekitar 1 menit. Bagi peserta jadi empat tim per barisan tempat duduk (panitia membantu), lalu tunjuk satu orang tiap tim untuk menyebut nama timnya kalau mau diganti. Poin diberikan dengan menekan angka 1 sampai 4 di keyboard; papan skor dibuka dengan tombol S. Rencana poin: Mitos atau fakta +1 per kartu bagi tim yang kompak benar; Sebelum-sesudah +1 bagi tim yang menebak tepat; Giliranmu menulis prompt +2 bagi prompt terlengkap; Arena atau kuis putaran 4 +3 bagi skor tertinggi; kuis simulasi +3 bagi skor tertinggi.',
    body: () => (<>
      <Eyebrow>Sebelum mulai · Game</Eyebrow>
      <Title>Liga <HL gold>Imtihan</HL></Title>
      <Rows tight items={[
        ['Empat tim', 'Per barisan', 'Bagi barisan tempat duduk jadi empat tim. Tiap tim punya nama.'],
        ['Cari poin', 'Sepanjang acara', 'Mitos atau fakta, tebak prompt, tulis prompt, skor kuis dan Arena.'],
        ['Juara', 'Akhir Sesi 4', 'Diumumkan dengan tepuk tangan. Papan skor selalu bisa dilihat.'],
      ]}/>
    </>) },
  { id: 'agenda', label: 'Susunan acara', tone: 'gold', notes: 'Tekankan bahwa bagian terpanjang adalah praktik. Minta peserta menyiapkan satu bab muqarrar masing-masing dari sekarang.',
    body: () => (<>
      <Eyebrow>Tiga jam ini</Eyebrow>
      <Title>Sedikit teori, <HL>banyak praktik</HL></Title>
      <Rows tight items={[
        ['14.05–14.15', 'Cara kerja AI', 'Pengantar oleh '+SPEAKER2+'.'],
        ['14.15–14.40', 'AI untuk persiapan imtihan', 'Coba 60 detik dan kapan AI dipakai.'],
        ['14.40–14.50', 'Jeda dan sholat Ashar', ''],
        ['14.50–15.15', 'Strategi belajar efektif', 'Alur lima langkah dan prompt.'],
        ['15.15–16.20', 'Praktik langsung Talqeeh', 'Lima putaran dengan bab kalian sendiri.'],
        ['16.20–16.40', 'Simulasi dan evaluasi', 'Uji diri tanpa catatan, lalu susun komitmen.'],
        ['16.40–16.50', 'Tanya jawab dan penutup', ''],
      ]}/>
    </>) },
  { id: 'ai-apa', label: 'AI itu apa', tone: 'emerald', notes: 'Pemateri: ' + SPEAKER2 + '. Sekitar 2 menit. Tujuannya satu: peserta berhenti menganggap AI sebagai orang yang paham atau mesin pencari. Ia menyusun jawaban dari pola bahasa.',
    body: () => (<>
      <Eyebrow>{`Pengantar · ${SPEAKER2}`}</Eyebrow>
      <Statement>AI bahasa itu bukan mesin pencari. <HL>Ia penyusun kata.</HL></Statement>
      <Lead className="mt-6 md:mt-12">Ia menebak kata berikutnya yang paling masuk akal, berdasarkan pola dari teks yang sangat banyak.</Lead>
    </>) },
  { id: 'ai-cara', label: 'Cara kerjanya', tone: 'plain', notes: 'Pemateri: ' + SPEAKER2 + '. Sekitar 2 menit. Ini penyederhanaan. Jangan masuk ke rincian teknis; cukup tiga gagasan ini.',
    body: () => (<>
      <Eyebrow>{`Pengantar · ${SPEAKER2}`}</Eyebrow>
      <Title>Tiga langkah, <HL>secara sederhana</HL></Title>
      <Cards items={[
        ['01', 'Belajar dari teks yang sangat banyak', 'Ia mengenali pola bahasa dari teks dalam jumlah besar. Ia tidak menghafal kitab halaman per halaman.'],
        ['02', 'Dilatih agar membantu', 'Setelah itu ia dilatih supaya jawabannya sopan, runtut, dan sesuai permintaan.'],
        ['03', 'Menjawab sepotong demi sepotong', 'Saat kamu bertanya, ia menyusun jawaban kata demi kata, memilih yang paling mungkin.'],
      ]}/>
    </>) },
  { id: 'ai-salah', label: 'Kenapa AI bisa salah', tone: 'gold', notes: 'Pemateri: ' + SPEAKER2 + '. Sekitar 2 menit. Ini dasar untuk slide “Tiga cek cepat” nanti. Sebut istilah halusinasi satu kali saja.',
    body: () => (<>
      <Eyebrow>{`Pengantar · ${SPEAKER2}`}</Eyebrow>
      <Title>Kenapa AI bisa salah, <HL gold>dan tetap terdengar yakin</HL></Title>
      <Rows wide items={[
        ['', 'Ia menyusun, bukan memeriksa', 'Yang ia kejar adalah jawaban yang masuk akal, bukan jawaban yang sudah diverifikasi.'],
        ['', 'Ia bisa mengarang', 'Nama kitab, nomor hadits, atau kutipan bisa terdengar nyata padahal tidak ada. Istilahnya halusinasi.'],
        ['', 'Pengetahuannya terbatas', 'Ia hanya tahu yang ada pada data latihannya. Materi khusus kuliahmu bisa tidak ia kenal.'],
      ]}/>
    </>) },
  { id: 'ai-token', label: 'Token dan batas bacaan', tone: 'plain', notes: 'Pemateri: ' + SPEAKER2 + '. Sekitar 2 menit. Hubungkan ke Talqeeh: saldo token dipotong sesuai pemakaian, dan peserta hari ini punya 10.000 token latihan.',
    body: () => (<>
      <Eyebrow>{`Pengantar · ${SPEAKER2}`}</Eyebrow>
      <Title>Token dan <HL>batas bacaan</HL></Title>
      <Cards items={[
        ['01', 'Token adalah potongan kata', 'AI membaca bukan per huruf atau per kata, tetapi per potongan yang disebut token.'],
        ['02', 'Ada batas ingatan', 'Dalam satu percakapan ia hanya memegang sejumlah teks. Yang terlalu panjang bisa terlewat.'],
        ['03', 'Pemakaian dihitung', 'Makin panjang teks dan jawabannya, makin banyak token terpakai. Di Talqeeh, saldo token dipotong sesuai pemakaian.'],
      ]}/>
    </>) },
  { id: 'ai-materi', label: 'Diberi materi atau menebak', tone: 'emerald', notes: 'Pemateri: ' + SPEAKER2 + '. Sekitar 2 menit, lalu serahkan kembali ke Daru. Ini jembatan: AI yang diberi materimu lebih mudah dicek daripada AI yang menebak.',
    body: () => (<>
      <Eyebrow>{`Pengantar · ${SPEAKER2}`}</Eyebrow>
      <Title>AI yang <HL>membaca materimu</HL></Title>
      <DoDont yesTitle="Diberi materimu" noTitle="Tanpa materi"
        yes={['Jawabannya bersandar pada isi bab yang kamu unggah.', 'Mudah dicek: bagian materinya bisa ditunjuk.', 'Begitulah cara AI Partner Talqeeh bekerja.']}
        no={['Ia menjawab dari ingatan data latihannya.', 'Lebih mudah salah atau mengarang rujukan.', 'Cocok hanya untuk penjelasan umum.']}/>
      <Punch>Beri materi, beri aturan main, lalu cek ke kitab.</Punch>
    </>) },
  { id: 'kenal', label: 'Bukan paham, kenal', tone: 'emerald', notes: 'Ini kalimat kunci sesi 1. Ucapkan pelan. Jelaskan: membaca ulang membuat materi terasa akrab, dan otak mengira akrab itu sama dengan hafal.',
    body: () => (<>
      <Eyebrow>Sesi 1 · AI untuk persiapan imtihan</Eyebrow>
      <Statement>Yang kamu rasakan saat membaca ulang itu bukan paham. <HL>Itu kenal.</HL></Statement>
      <p style={{ ...fs(16, 1.95, 32), color: C.muted, lineHeight: 1.5 }} className="mt-6 md:mt-12">Rasa “sudah paham” sering menipu. Baru ketahuan saat kitabnya ditutup.</p>
    </>) },
  { id: 'tes', label: 'Coba 60 detik', tone: 'gold', notes: 'Waktu sekitar 3 menit. Klik Mulai dengan mouse atau ketuk, jangan tekan spasi. Biarkan hening saat peserta menulis. Setelah kata terbuka, minta angkat tangan: siapa yang ingat 8, 6, 4 kata? Pesannya: rasa mudah saat melihat tidak sama dengan bisa mengingat. Inilah menguji diri, dan inilah yang akan kita lakukan dengan bantuan AI.',
    body: () => (<>
      <Eyebrow>Sesi 1 · Coba sendiri</Eyebrow>
      <Title>Delapan kata, <HL gold>enam puluh detik</HL></Title>
      <RecallTest/>
    </>) },
  { id: 'riset', label: 'Kata riset', tone: 'plain', notes: 'Jangan dibacakan satu per satu. Intinya: dua cara paling populer ternyata paling lemah, dan dua yang paling ampuh jarang dipakai. Nama peneliti dan tahun: cek ulang ke sumbernya sebelum dikutip resmi.',
    body: () => (<>
      <Eyebrow>Sesi 1 · Kata penelitian</Eyebrow>
      <Title>Cara belajar paling populer <HL gold>justru paling lemah</HL></Title>
      <Cards items={[
        ['', 'Stabilo dan baca ulang', 'Dari sepuluh teknik belajar yang ditinjau, keduanya masuk kelompok manfaat rendah.', 'Dunlosky dkk., 2013'],
        ['', 'Menguji diri', 'Kelompok yang menguji diri mengingat lebih baik sepekan kemudian daripada yang membaca ulang, padahal yang membaca ulang merasa lebih yakin.', 'Roediger & Karpicke, 2006'],
        ['', 'Dicicil berjarak', 'Tanpa diulang, ingatan turun cepat di hari-hari pertama. Mengulang saat hampir lupa membuatnya lebih awet.', 'Ebbinghaus, 1885; Cepeda dkk., 2006'],
      ]}/>
    </>) },
  { id: 'lupa', label: 'Lupa itu wajar', tone: 'gold', notes: 'Boleh dilewati kalau waktu mepet (diganti slide Mitos atau fakta). Kaitkan dengan pengalaman menghafal Al-Qur’an: ayat yang sempat lupa lalu diulang biasanya paling kuat. Sebut istilah “kesulitan yang diinginkan” dari Robert Bjork kalau perlu.',
    body: () => (<>
      <Eyebrow>Sesi 1 · Cara kerja ingatan</Eyebrow>
      <Statement>Lupa bukan musuh. <HL gold>Lupa adalah bagian dari cara menghafal.</HL></Statement>
      <Lead className="mt-6 md:mt-12">Belajar yang terasa berat justru yang menempel. Kalau terasa lancar terus, bisa jadi otakmu sedang tidak bekerja.</Lead>
    </>) },
  { id: 'turats', label: 'Tradisi kita', tone: 'plain', notes: 'Ini jawaban untuk yang khawatir soal berkah: sains baru menemukan apa yang halaqah kita sudah praktikkan. AI hanya membuat mudzakarah bisa dilakukan jam dua pagi tanpa membangunkan teman sekamar. Syair ini dinisbatkan kepada Imam Syafi’i.',
    body: () => (<>
      <Eyebrow>Sesi 1 · Bukan hal baru</Eyebrow>
      <Title>Ulama kita sudah melakukannya <HL gold>berabad-abad</HL></Title>
      <Rows wide items={[
        ['', 'Muraja’ah', 'Pengulangan berjarak.'],
        ['', 'Mudzakarah', 'Menguji diri dan saling menyimak.'],
        ['', 'Menulis talkhis sendiri', 'Menghasilkan dengan kata sendiri, bukan menyalin.'],
      ]}/>
      <p dir="rtl" lang="ar" style={{ fontFamily: '"Aref Ruqaa", "Amiri", "Noto Naskh Arabic", serif', ...fs(24, 3.6, 64), color: C.goldSoft, lineHeight: 1.7 }} className="text-center mt-4 md:mt-8">العِلمُ صَيدٌ وَالكِتابَةُ قَيدُهُ</p>
      <p style={{ ...fs(12, 1.3, 23), color: C.muted }} className="text-center">“Ilmu itu buruan, dan tulisan adalah pengikatnya.” Dinisbatkan kepada Imam Syafi’i.</p>
    </>) },
  { id: 'peran', label: 'Peran AI yang sehat', tone: 'emerald', notes: 'Beri satu contoh nyata tiap peran. Pembuka jalan: kalimat Arab yang ruwet. Penguji: soal dari bab sendiri. Lawan diskusi: AI bertanya balik.',
    body: () => (<>
      <Eyebrow>Sesi 1 · Untuk apa AI dipakai</Eyebrow>
      <Title>Tiga peran AI <HL>yang sehat</HL></Title>
      <Cards items={[
        ['01', 'Pembuka jalan', 'Menerjemahkan, menjelaskan kalimat yang ruwet, mengi’rab. Menghilangkan hambatan teknis.'],
        ['02', 'Penguji', 'Membuat soal dari materimu sendiri dan menilai jawaban tahriri-mu.'],
        ['03', 'Lawan diskusi', 'Bertanya balik dan menunjukkan bagian yang belum kamu pahami.'],
      ]}/>
    </>) },
  { id: 'rusak', label: 'Cara pakai yang merusak', tone: 'plain', notes: 'Sampaikan tanpa menghakimi. Hampir semua orang pernah melakukan ketiganya.',
    body: () => (<>
      <Eyebrow>Sesi 1 · Yang perlu dihindari</Eyebrow>
      <Title>Tiga cara pakai <HL gold>yang merusak</HL></Title>
      <Cards items={[
        ['01', 'Minta jawaban jadi', 'Lalu dihafal. Otak tidak pernah bekerja, jadi tidak ada yang menempel.'],
        ['02', 'Percaya tanpa mengecek', 'AI bisa salah dan bisa mengarang rujukan. Tanpa dicek ke kitab, salahnya ikut terhafal.'],
        ['03', 'Tidak pernah mencoba dulu', 'Lima menit berpikir sendiri sebelum bertanya lebih berharga daripada satu jam dijelaskan.'],
      ]}/>
    </>) },
  { id: 'tutor', label: 'AI biasa dan AI tutor', tone: 'emerald', notes: 'Insight terpenting hari ini. Penelitian pada siswa yang belajar matematika di Turki (Bastani dkk., 2024). Hubungkan langsung ke mode guru di Talqeeh yang nanti dipraktikkan. Cek ulang rincian penelitiannya sebelum dikutip resmi.',
    body: () => (<>
      <Eyebrow>Sesi 1 · Satu temuan penting</Eyebrow>
      <Title>Nilai latihan bisa naik, <HL gold>nilai ujian bisa turun</HL></Title>
      <div className="grid md:grid-cols-2 gap-3 md:gap-8">
        <div className="mi-rise rounded-2xl p-4 md:p-9" style={{ background: C.glass, border: `1px solid ${C.line}` }}>
          <h3 style={{ ...fs(19, 2.2, 38), color: C.ink, letterSpacing: '-0.01em' }} className="font-display font-bold">AI yang memberi jawaban</h3>
          <p style={{ ...fs(14, 1.55, 27), color: C.muted, lineHeight: 1.5 }} className="mt-2 md:mt-4">Latihan dikerjakan lebih bagus. Tetapi saat ujian tanpa AI, hasilnya lebih buruk daripada yang tidak memakai AI sama sekali.</p>
        </div>
        <div className="mi-rise rounded-2xl p-4 md:p-9" style={{ background: 'linear-gradient(135deg, rgba(62,207,142,0.16), rgba(62,207,142,0.04))', border: '1px solid rgba(62,207,142,0.35)', animationDelay: '120ms' }}>
          <h3 style={{ ...fs(19, 2.2, 38), color: C.emerald, letterSpacing: '-0.01em' }} className="font-display font-bold">AI yang memberi petunjuk</h3>
          <p style={{ ...fs(14, 1.55, 27), color: C.ink, lineHeight: 1.5 }} className="mt-2 md:mt-4">Model tutor: memberi petunjuk, bukan jawaban. Efek buruknya sebagian besar hilang.</p>
        </div>
      </div>
      <p style={{ ...fs(12, 1.25, 22), color: C.muted }} className="mt-3 md:mt-6">Bastani dkk., 2024, pada siswa yang belajar matematika.</p>
      <p style={{ ...fs(16, 1.8, 32), color: C.ink }} className="mt-3 md:mt-6 font-display font-bold">Jangan minta jawaban. <HL>Minta diuji.</HL></p>
    </>) },
  { id: 'mitos', label: 'Mitos atau fakta', tone: 'gold', notes: 'Waktu sekitar 3 menit. Bacakan satu pernyataan, minta peserta mengangkat tangan: kiri untuk mitos, kanan untuk fakta. Lalu ketuk kartu untuk membuka jawabannya. Beri +1 poin ke tim yang kompak benar (tekan angka timnya). Cukup 4 atau 5 kartu kalau waktu mepet; tombol “Buka semua” untuk mengejar waktu. Slide “Lupa itu wajar” boleh dilewati untuk menggantikan waktu ini.',
    body: () => (<>
      <Eyebrow>Sesi 1 · Tebak bersama</Eyebrow>
      <Title>Mitos atau <HL gold>fakta?</HL></Title>
      <MythFact items={[
        ['Makin sering dibaca ulang, makin hafal.', false, 'Membaca ulang membuat materi akrab, bukan hafal.'],
        ['Lupa berarti belajarmu gagal.', false, 'Lupa bagian dari proses; mengulang saat hampir lupa menguatkan.'],
        ['AI yang terdengar yakin pasti benar.', false, 'AI menyusun jawaban masuk akal, bukan yang diverifikasi.'],
        ['Menguji diri lebih berguna daripada menambah bacaan.', true, 'Menguji diri membuat ingatan lebih baik sepekan kemudian.'],
        ['AI yang memberi petunjuk lebih baik untuk belajar daripada yang langsung memberi jawaban.', true, 'Model tutor menghilangkan sebagian besar efek buruknya.'],
        ['Begadang semalam lebih efektif daripada satu jam sehari selama sepuluh hari.', false, 'Mencicil mengalahkan memborong; begadang mengurangi waktu menyimpan.'],
      ]}/>
    </>) },
  { id: 'kapan', label: 'Kapan AI dipakai', tone: 'emerald', notes: 'Waktu sekitar 2 menit. Ini aturan praktis yang paling mudah diingat: AI dipakai setelah kamu berusaha sendiri, bukan sebelum. Contoh kolom kanan: menulis talkhis latihan. Kalau AI yang menulis lebih dulu, kamu kehilangan latihan mengingatnya. Setelah kamu menulis sendiri, Talkhis muqarrar Talqeeh adalah pembanding dan bacaan inti yang bagus untuk dihafal menjelang imtihan.',
    body: () => (<>
      <Eyebrow>Sesi 1 · Aturan praktis</Eyebrow>
      <Title>Kapan AI dipakai, <HL>kapan ditutup dulu</HL></Title>
      <DoDont yesTitle="Pakai AI saat" noTitle="Tutup AI saat"
        yes={['Ada kalimat atau istilah yang ruwet dan kamu sudah mencoba sendiri.', 'Kamu butuh diuji: soal, kuis, flashcard dari bab sendiri.', 'Kamu butuh penilaian atas jawaban tahriri-mu.', 'Kamu ingin tahu bagian mana yang masih lemah.', 'Menjelang imtihan kamu butuh bacaan inti untuk dihafal: Talkhis muqarrar Talqeeh.']}
        no={['Pertama kali membaca bab. Coba dulu sendiri.', 'Menulis talkhis latihanmu. Tulis dulu dari ingatan, baru bandingkan dengan Talkhis Talqeeh.', 'Menghafal matan atau ta’rif. Hafal dari ingatan.', 'Ujian sungguhan. Kamu sendirian di sana.']}/>
    </>) },
  { id: 'cek', label: 'Cek jawaban AI', tone: 'plain', notes: 'Waktu sekitar 2 menit. Tunjukkan bahwa mengecek itu cepat kalau AI diminta menunjuk bagian materi. Kebiasaan ini yang mencegah salah ikut terhafal.',
    body: () => (<>
      <Eyebrow>Sesi 1 · Menjaga ketepatan</Eyebrow>
      <Title>Tiga cek cepat <HL gold>sebelum percaya</HL></Title>
      <Cards items={[
        ['01', 'Minta tunjukkan sumbernya', 'Tambahkan: “sebutkan bagian materi yang jadi dasar jawabanmu.” Lalu buka bagian itu.'],
        ['02', 'Cocokkan dengan kitab', 'Istilah, ta’rif, dan hukum dicek ke muqarrar. Kalau tidak ketemu, anggap belum benar.'],
        ['03', 'Bedakan, kitab yang menang', 'Kalau berbeda dengan penjelasan duktur atau kitab, yang dipegang kitab dan duktur. Tanyakan.'],
      ]}/>
    </>) },
  { id: 'batas', label: 'Batas AI', tone: 'gold', notes: 'Kalau AI dan kitab berbeda, kitab yang menang. Mengecek ke kitab bukan beban tambahan; itu bagian dari belajar.',
    body: () => (<>
      <Eyebrow>Sesi 1 · Batasnya</Eyebrow>
      <Statement>AI itu khadim, <HL gold>bukan syaikh.</HL></Statement>
      <Lead className="mt-6 md:mt-12">Ia membantumu sampai ke kitab dan ke duktur, bukan menggantikan keduanya. Kitab dan duktur tetap hakimnya.</Lead>
    </>) },
  { id: 'alur', label: 'Alur lima langkah', tone: 'plain', notes: 'Ini yang dibawa pulang. Minta peserta memotret slide ini. Tekankan langkah 1 dan 3: AI belum dipakai di langkah 1, dan di langkah 3 Ringkasan atau Talkhis Talqeeh hanya sebagai pembanding setelah kamu menulis sendiri. Flashcard Talqeeh mengulang kartu pada hari ke-1, 3, 7, dan 14.',
    body: () => (<>
      <Eyebrow>Sesi 2 · Strategi belajar</Eyebrow>
      <Title>Satu bab, <HL>lima langkah</HL></Title>
      <div>
        {[['1', 'Baca dulu sendiri', 'Baca sekali, tandai yang tidak paham.', 'Belum dipakai'],
          ['2', 'Pahami', 'Tanyakan hanya bagian yang ditandai.', 'Penjelas'],
          ['3', 'Rangkum sendiri', 'Tulis talkhis dengan kata sendiri, baru bandingkan dengan Ringkasan atau Talkhis Talqeeh.', 'Pembanding'],
          ['4', 'Uji diri', 'Kuis, flashcard, soal tahriri. Kitab ditutup.', 'Penguji'],
          ['5', 'Ulang berjarak', 'Ulang yang salah besok, lalu tiga hari lagi. Flashcard Talqeeh menjadwalkannya untukmu.', 'Pengingat']].map(([n, t, d, ai], i) => (
          <div key={n} className="mi-rise flex items-center gap-3 md:gap-8 py-2 md:py-3" style={{ borderTop: `1px solid ${C.line}`, animationDelay: `${i * 110}ms` }}>
            <Chip>{'0' + n}</Chip>
            <div className="flex-1 md:flex md:items-baseline md:gap-8">
              <h3 style={{ ...fs(18, 2.1, 36), color: C.ink, width: 'clamp(150px, 24vw, 430px)', letterSpacing: '-0.01em' }} className="font-display font-bold flex-shrink-0">{t}</h3>
              <p style={{ ...fs(14, 1.45, 25), color: C.muted, lineHeight: 1.4 }} className="flex-1">{d}</p>
            </div>
            <div style={{ ...fs(11, 1.15, 19), color: '#bbf7d0', background: 'rgba(62,207,142,0.10)', border: '1px solid rgba(62,207,142,0.32)' }} className="px-2.5 md:px-4 py-1 rounded-full font-semibold flex-shrink-0 whitespace-nowrap">{ai}</div>
          </div>
        ))}
      </div>
      <p style={{ ...fs(12, 1.25, 22), color: C.muted }} className="mt-3 md:mt-5">Label di kanan: peran AI di tiap langkah.</p>
    </>) },
  { id: 'alat', label: 'Alat Talqeeh tiap langkah', tone: 'emerald', notes: 'Waktu sekitar 3 menit. Petakan lima langkah tadi ke fitur Talqeeh. Sebut jujur: Talkhis muqarrar, Live Caption, dan Ilmi Index memakai token; Kurasah gratis. Tidak perlu semuanya dipakai; pilih yang sesuai kebutuhan.',
    body: () => (<>
      <Eyebrow>Sesi 2 · Alatnya di Talqeeh</Eyebrow>
      <Title>Tiap langkah, <HL>ada alatnya</HL></Title>
      <Rows tight items={[
        ['1 · Baca sendiri', 'Ilmi Index, Live Caption', 'Peta isi muqarrar tebal; transkrip kuliah Arab dengan terjemah.'],
        ['2 · Pahami', 'Tutor mode guru', 'Terjemah, i’rab tebak dulu, dan petunjuk “Giliranmu”.'],
        ['3 · Rangkum', 'Ringkasan, Talkhis', 'Tulis sendiri dulu, lalu bandingkan dengan talkhis Arab siap hafal.'],
        ['4 · Uji diri', 'Flashcard, kuis, tahriri', 'Soal dari bab sendiri, tahriri dinilai AI, lalu Arena Imtihan.'],
        ['5 · Ulang', 'Flashcard berjarak, Kurasah', 'Kartu muncul lagi hari ke-1, 3, 7, 14; simpan catatan di Kurasah.'],
      ]}/>
    </>) },
  { id: 'contoh', label: 'Contoh satu bab', tone: 'gold', notes: 'Ceritakan seperti kejadian nyata, pelan-pelan. Tekankan langkah 4: dua soal yang salah itu justru hasil terpenting malam itu. Babnya boleh diganti dengan bab yang sedang dipelajari peserta.',
    body: () => (<>
      <Eyebrow>Sesi 2 · Contoh nyata</Eyebrow>
      <Title>Satu malam: <HL gold>mubtada’ dan khabar</HL></Title>
      <Rows tight items={[
        ['Langkah 1', 'Baca sendiri 20 menit', 'Ada satu bagian yang tidak paham: kapan khabar wajib didahulukan. Tandai bagian itu saja.'],
        ['Langkah 2', 'Tanya bagian itu saja', 'Minta dijelaskan satu syarat demi satu syarat, masing-masing dengan satu contoh.'],
        ['Langkah 3', 'Tulis talkhis lima baris', 'Dengan kata sendiri, kitab ditutup. Baru bandingkan dengan Ringkasan atau Talkhis Talqeeh: ternyata satu syarat terlewat.'],
        ['Langkah 4', 'Kuis lima soal', 'Tanpa melihat catatan. Benar tiga, salah dua.'],
        ['Langkah 5', 'Catat dua yang salah', 'Ulang besok pagi, lalu tiga hari lagi.'],
      ]}/>
      <p style={{ ...fs(14, 1.6, 28), color: C.ink }} className="mt-2 md:mt-5 font-display font-bold">Sekitar satu jam. Dua soal yang salah itulah <HL>hasil terpenting malam itu.</HL></p>
    </>) },
  { id: 'tanya', label: 'Cara bertanya', tone: 'emerald', notes: 'Boleh dilewati kalau waktu Sesi 2 mepet: isinya sudah tercakup di slide “Empat bagian prompt”. Tunjukkan beda hasil antara “jelaskan bab ini” dan permintaan yang lengkap. Kalau sempat, peragakan langsung.',
    body: () => (<>
      <Eyebrow>Sesi 2 · Cara bertanya</Eyebrow>
      <Title>Pertanyaan yang baik, <HL>jawaban yang berguna</HL></Title>
      <Cards items={[
        ['01', 'Beri konteks', 'Sebut maddah, tingkat, dan kitabnya.'],
        ['02', 'Minta bertahap', 'Satu bagian dulu, jangan seluruh bab sekaligus.'],
        ['03', 'Minta ditanya balik', 'Supaya kamu yang berpikir, bukan hanya membaca.'],
      ]}/>
      <div className="mt-3 md:mt-6 rounded-2xl p-4 md:p-6" style={{ background: 'rgba(0,0,0,0.35)', border: `1px solid ${C.line}`, borderLeft: `4px solid ${C.emerald}` }}>
        <p style={{ ...fs(13, 1.45, 26), color: C.ink, lineHeight: 1.5 }}>“Aku mahasiswa tingkat dua Ushuluddin, sedang belajar bab hal dalam nahwu. Jelaskan syarat-syaratnya satu per satu, lalu uji aku dengan tiga soal sebelum lanjut.”</p>
      </div>
    </>) },
  { id: 'rumus', label: 'Empat bagian prompt', tone: 'emerald', notes: 'Waktu sekitar 3 menit. Tulis contoh di papan atau tunjukkan di layar, lalu tunjuk keempat bagiannya satu per satu. Pesan: prompt yang baik pendek tetapi lengkap. Aturan main adalah bagian yang paling sering dilupakan dan paling menentukan.',
    body: () => (<>
      <Eyebrow>Sesi 2 · Cara bertanya</Eyebrow>
      <Title>Empat bagian <HL>prompt yang baik</HL></Title>
      <Rows tight items={[
        ['1', 'Konteks', 'Tingkat, fakultas, maddah, kitab, dan bab yang sedang kamu pelajari.'],
        ['2', 'Tugas', 'Satu hal yang jelas. Bukan “jelaskan bab ini”, tetapi satu syarat atau satu bagian.'],
        ['3', 'Aturan main', 'Mis. jangan jelaskan dulu, satu per satu, tunggu jawabanku, jangan menulis ulang jawabanku.'],
        ['4', 'Format', 'Poin, tabel, atau kuis, dan seberapa panjang.'],
      ]}/>
      <div className="mt-3 md:mt-6 rounded-2xl p-4 md:p-6" style={{ background: 'rgba(0,0,0,0.35)', border: `1px solid ${C.line}`, borderLeft: `4px solid ${C.emerald}` }}>
        <p style={{ ...fs(13, 1.45, 26), color: C.ink, lineHeight: 1.5 }}>“<HL>Aku tingkat 1 Ushuluddin, belajar bab mubtada’ dan khabar.</HL> <HL gold>Uji aku tentang syarat khabar didahulukan,</HL> <HL>satu soal sekali jalan dan tunggu jawabanku,</HL> <HL gold>lalu koreksi dalam tiga poin pendek.</HL>”</p>
      </div>
    </>) },
  { id: 'sebelum', label: 'Sebelum dan sesudah', tone: 'plain', notes: 'Waktu sekitar 3 menit. Bacakan kolom kiri, tanya hadirin hasilnya akan seperti apa, lalu bacakan kolom kanan. Ini tiga keperluan yang paling sering: memahami, menghafal, dan latihan ujian.',
    body: () => (<>
      <Eyebrow>Sesi 2 · Beda hasilnya</Eyebrow>
      <Title>Permintaan yang sama, <HL gold>hasil yang berbeda</HL></Title>
      <BeforeAfter hideGood items={[
        ['Memahami', 'Jelaskan bab ini.', 'Aku tingkat 1 Ushuluddin, belajar bab [bab]. Jelaskan syarat pertama saja dengan satu contoh, lalu tanya apakah aku sudah paham sebelum lanjut.'],
        ['Menghafal', 'Tolong bantu aku hafal ini.', 'Sebutkan istilah, aku menjawab ta’rifnya dari ingatan. Koreksi kata kuncinya, lalu ulangi yang salah di akhir.'],
        ['Latihan ujian', 'Buatkan soal.', 'Buat 5 soal tahriri bergaya imtihan dari teks yang kutempel. Jangan beri jawabannya, tunggu jawabanku satu per satu, lalu nilai.'],
      ]}/>
    </>) },
  { id: 'coba', label: 'Giliranmu menulis prompt', tone: 'gold', notes: 'Waktu sekitar 4 menit. Mulai timer dengan mouse atau ketuk. Panitia berkeliling. Setelah waktu habis, minta dua orang membacakan promptnya dan tanya hadirin: keempat bagiannya lengkap atau belum? Tidak perlu menjalankannya di AI dulu; praktiknya di sesi berikut.',
    body: () => (<>
      <Eyebrow>Sesi 2 · Giliranmu</Eyebrow>
      <Title>Tulis satu prompt, <HL gold>dua menit</HL></Title>
      <Practice minutes="2" goal="Kamu punya satu prompt yang lengkap untuk bab milikmu sendiri, siap dipakai di sesi praktik."
        steps={['Pilih satu bab yang kamu bawa hari ini.', 'Tulis satu prompt dengan empat bagian: konteks, tugas, aturan main, format.', 'Tukar dengan teman sebelah. Periksa: keempat bagiannya ada?']}
        tip="Tidak perlu panjang. Yang penting satu tugas jelas dan satu aturan main."/>
      <div className="mt-4 md:mt-8"><TimerBtn seconds={120} label="Mulai timer"/></div>
    </>) },
  { id: 'prompt', label: 'Lima prompt siap salin', tone: 'plain', notes: 'Minta peserta membuka talqeeh.id/event-imtihan di HP, memilih Sesi 2, dan menekan Salin. Ganti bagian dalam kurung siku dengan maddah dan bab masing-masing.',
    body: () => (<>
      <Eyebrow>Sesi 2 · Siap salin</Eyebrow>
      <Title>Lima prompt <HL>untuk lima keperluan</HL></Title>
      <p style={{ ...fs(13, 1.4, 24), color: C.muted }} className="-mt-3 md:-mt-5 mb-2 md:mb-4">Tempel di Tutor Talqeeh atau AI pilihanmu. Prompt lengkap per maddah ada di Library Talqeeh.</p>
      <PromptList items={[
        ['Memahami', 'Aku mahasiswa [tingkat] [fakultas], sedang belajar [bab] dari [kitab]. Jelaskan bagian [yang tidak kupahami] satu poin demi satu poin, tiap poin dengan satu contoh.'],
        ['Diuji', 'Jangan jelaskan dulu. Uji aku tentang [bab] dengan lima soal, satu per satu. Tunggu jawabanku, lalu koreksi dan beri tahu bagian mana yang masih lemah.'],
        ['Tahriri', 'Ini jawabanku untuk soal: [soal]. Jawabanku: [jawaban]. Nilai seperti duktur menilai tahriri: apa yang kurang, apa yang salah, dan bagaimana jawaban yang lengkap.'],
        ['I’rab', 'Aku akan mengi’rab kalimat ini: [kalimat]. Jangan beri jawabannya. Periksa i’rabku kata demi kata, dan beri petunjuk kalau ada yang salah.'],
        ['Merangkum', 'Ini talkhis yang kutulis sendiri tentang [bab]: [talkhis]. Bandingkan dengan materinya: poin apa yang terlewat atau keliru? Jangan tulis ulang talkhisnya.'],
      ]}/>
    </>) },
  { id: 'jadwal', label: 'Jadwal menuju hari-H', tone: 'plain', notes: 'Angka harinya bisa disesuaikan dengan jadwal imtihan masing-masing. Pesan utamanya: dicicil, dan berhenti menambah materi baru menjelang hari-H. Begadang merugikan dua kali: waktu menyimpan hafalan berkurang dan otak lambat saat ujian.',
    body: () => (<>
      <Eyebrow>Sesi 2 · Jadwal</Eyebrow>
      <Title>Cicil, <HL gold>jangan borong</HL></Title>
      <Rows items={[
        ['H-30 sampai H-15', 'Garap bab baru', 'Satu bab sehari dengan alur lima langkah. Catat soal yang salah.'],
        ['H-14 sampai H-4', 'Latihan soal', 'Ulang yang salah, kerjakan soal tahun lalu, latih tahriri dengan waktu.'],
        ['H-3 sampai H-1', 'Berhenti menambah', 'Ulang ringkasan sendiri saja. Tidur cukup; begadang merugikan dua kali.'],
      ]}/>
      <p style={{ ...fs(16, 1.8, 32), color: C.ink }} className="mt-4 md:mt-8 font-display font-bold">Satu jam sehari selama sepuluh hari mengalahkan sepuluh jam dalam semalam.</p>
    </>) },
  { id: 'jawab', label: 'Enam masalah, jawabannya', tone: 'emerald', notes: 'Waktu sekitar 3 menit. Kembali ke angka angkat tangan tadi: “yang paling banyak tadi adalah nomor …”. Tiap baris dijawab satu fitur, dan sebagian akan dicoba langsung di putaran praktik. Jujur soal biaya: Talkhis, Live Caption, dan Ilmi Index memakai token, Kurasah gratis. Peserta workshop sudah punya 10.000 token latihan.',
    body: () => (<>
      <Eyebrow>Sesi 3 · Dari masalah ke jawaban</Eyebrow>
      <Title>Enam masalah tadi, <HL>ada jawabannya</HL></Title>
      <Rows tight items={[
        ['Muqarrar tebal', 'Ilmi Index', 'Peta isi dan nomor halaman pembahasan.'],
        ['Dosen terlalu cepat', 'Live Caption', 'Transkrip Arab dengan terjemah, bagian yang ditekankan ditandai.'],
        ['Kalimat Arab ruwet', 'Materi & I’rab', 'Terjemah dan i’rab mode latihan. Putaran 2.'],
        ['Tidak ada yang menguji', 'Kuis, Tahriri, Arena', 'Soal dari babmu sendiri, dinilai AI. Putaran 4.'],
        ['Waktu mepet', 'Talkhis muqarrar', 'Ringkasan Arab per judul, dicek kelengkapannya, siap cetak.'],
        ['Cepat lupa', 'Flashcard dan Kurasah', 'Kartu muncul lagi hari ke-1, 3, 7, 14. Catatan satu tempat.'],
      ]}/>
    </>) },
  { id: 'siap', label: 'Siapkan dulu', tone: 'gold', notes: 'Beri dua menit. Panitia pendamping berkeliling. Peserta yang sudah lunas mendapat token latihan otomatis; kalau ada yang tokennya belum masuk, minta ia membuka talqeeh.id/event sekali.',
    body: () => (<>
      <Eyebrow>Sesi 3 · Sebelum praktik</Eyebrow>
      <Title>Tiga hal, <HL gold>dua menit</HL></Title>
      <Cards items={[
        ['01', 'Masuk ke talqeeh.id', 'Pakai akun Google yang dipakai mendaftar workshop.'],
        ['02', 'Siapkan satu bab', 'PDF, foto halaman kitab, atau catatan. Pilih bab yang memang akan diujikan.'],
        ['03', 'Token latihan sudah ada', 'Peserta workshop mendapat 10.000 token untuk praktik hari ini. Belum masuk? Buka talqeeh.id/event sekali.'],
      ]}/>
      <Punch>Tersangkut login atau koneksi? <HL>Angkat tangan,</HL> panitia akan datang.</Punch>
    </>) },
  { id: 'praktik', label: 'Praktik di Talqeeh', tone: 'emerald', notes: 'Minta peserta membuka talqeeh.id dan masuk dengan Google. Panitia pendamping berkeliling membantu yang tersangkut login atau koneksi. Kalau Wi-Fi lambat: demo dari layar, peserta mengikuti dari HP dengan data sendiri.',
    body: () => (<>
      <Eyebrow>Sesi 3 · Praktik langsung</Eyebrow>
      <Title>Buka <HL>talqeeh.id</HL>, siapkan satu bab</Title>
      <div>
        {[['10 menit', 'Unggah materi', 'PDF, foto kitab, atau ketik langsung ke AI Partner.'],
          ['15 menit', 'Pahami', 'Ringkasan dan Peta Konsep, lalu di Materi & I’rab: blok kalimat Arab, terjemah, dan i’rab mode latihan.'],
          ['15 menit', 'Tutor mode guru', 'Bertanya, dan AI memberi petunjuk serta “giliranmu”, bukan jawaban jadi.'],
          ['20 menit', 'Hafalkan dan uji diri', 'Flashcard, Kuis, satu Latihan Tahriri yang dinilai AI, lalu Arena Imtihan.'],
          ['5 menit', 'Bonus', 'Majelis Waris untuk yang sedang belajar faraidh.']].map(([m, t, d], i) => (
          <div key={t} className="mi-rise md:flex md:items-baseline gap-4 md:gap-10 py-2 md:py-3" style={{ borderTop: `1px solid ${C.line}`, animationDelay: `${i * 110}ms` }}>
            <div style={{ ...fs(12, 1.3, 23), color: C.emerald, width: 'clamp(80px, 10vw, 170px)' }} className="font-semibold flex-shrink-0">{m}</div>
            <h3 style={{ ...fs(18, 2.1, 36), color: C.ink, width: 'clamp(150px, 24vw, 430px)', letterSpacing: '-0.01em' }} className="font-display font-bold flex-shrink-0">{t}</h3>
            <p style={{ ...fs(14, 1.45, 25), color: C.muted, lineHeight: 1.4 }} className="flex-1">{d}</p>
          </div>
        ))}
      </div>
    </>) },
  { id: 'p1', label: 'Putaran 1 · Unggah materi', tone: 'plain', notes: 'Peragakan di layar lebih dulu, baru peserta mengikuti. Foto kitab yang miring atau gelap membuat hasilnya buruk; minta mereka memotret tegak dan terang. Kalau PDF kitab hasilnya simbol acak (font tidak terbaca), minta mencentang “Teks Arab dari PDF-mu sering berantakan?” sebelum menyimpan, atau pakai foto halaman sebagai gantinya.',
    body: () => (<>
      <Eyebrow>Sesi 3 · Putaran 1 dari 5</Eyebrow>
      <Title>Unggah <HL>materimu</HL></Title>
      <Practice minutes="10" goal="Bab muqarrar-mu sudah ada di AI Partner dan siap dipelajari."
        steps={['Buka menu AI Partner, lalu buat materi baru.', 'Unggah PDF, foto halaman kitab, atau tempel teksnya.', 'Beri judul sesuai nama bab, lalu simpan.']}
        tip="Cukup satu bab. Materi yang terlalu panjang justru membuat latihanmu tidak fokus. PDF yang hurufnya jadi simbol acak? Centang “Teks Arab dari PDF-mu sering berantakan?” supaya dibaca dari gambar halamannya."/>
    </>) },
  { id: 'p2', label: 'Putaran 2 · Pahami', tone: 'emerald', notes: 'Tekankan mode latihan i’rab: tebak dulu tiap kata, baru dibuka. Itu penerapan langsung dari “coba dulu, baru tanya”.',
    body: () => (<>
      <Eyebrow>Sesi 3 · Putaran 2 dari 5</Eyebrow>
      <Title>Pahami, <HL>jangan hanya membaca</HL></Title>
      <Practice minutes="15" goal="Kamu tahu bagian mana dari bab ini yang sudah paham dan mana yang belum."
        steps={['Tulis dulu lima baris ringkasanmu sendiri, lalu buka langkah Pahami dan bandingkan dengan tab Ringkasan dan Peta Konsep. Tandai yang terlewat.', 'Di tab Materi & I’rab, blok satu kalimat Arab yang sulit: lihat terjemah harfiyah dan terjemah bebasnya.', 'Nyalakan Mode latihan pada i’rab: tebak kedudukan tiap kata dulu, baru buka jawabannya.']}
        tip="Tulis sendiri dulu, baru bandingkan. Ringkasan dan Talkhis Talqeeh melengkapi, bukan menggantikan latihanmu."/>
    </>) },
  { id: 'p3', label: 'Putaran 3 · Tutor mode guru', tone: 'gold', notes: 'Ini bukti nyata slide “AI yang memberi petunjuk”. Minta peserta memperhatikan bahwa AI tidak langsung menjawab. Kalau ada yang kesal karena tidak langsung dijawab, itu justru tandanya berhasil.',
    body: () => (<>
      <Eyebrow>Sesi 3 · Putaran 3 dari 5</Eyebrow>
      <Title>Tutor <HL gold>mode guru</HL></Title>
      <Practice minutes="15" goal="Satu bagian yang tadinya tidak paham kini bisa kamu jelaskan dengan kata sendiri."
        steps={['Buka langkah Tanya, tab Tutor & Syafawi. Pastikan tombolnya “Mode guru: aktif”.', 'Tanyakan satu hal yang tadi kamu tandai tidak paham.', 'Jawab “Giliranmu” dari AI. Coba dua kali sebelum menekan “Sudah coba, kasih jawabannya”.']}
        tip="AI sengaja tidak langsung menjawab. Bagian yang terasa berat itulah yang membuatnya menempel."/>
    </>) },
  { id: 'p4', label: 'Putaran 4 · Uji diri', tone: 'emerald', notes: 'Putaran terpanjang. Beri tanda waktu tiap delapan menit. Arena Imtihan dipakai di akhir supaya suasana naik lagi.',
    body: () => (<>
      <Eyebrow>Sesi 3 · Putaran 4 dari 5</Eyebrow>
      <Title>Uji diri, <HL>kitab ditutup</HL></Title>
      <Practice minutes="20" goal="Kamu punya daftar soal yang salah: itulah bahan belajarmu malam ini."
        steps={['Langkah Hafalkan, tab Flashcard: jawab dalam hati dulu, baru balik kartunya.', 'Langkah Uji Diri, tab Kuis: kerjakan tanpa melihat catatan, lalu catat soal yang salah.', 'Tab Latihan Tahriri: tulis jawabanmu, minta dinilai AI. Kalau masih ada waktu, masuk Arena Imtihan.']}
        tip="Jangan mengejar nilai sempurna. Yang dicari justru soal yang salah."/>
    </>) },
  { id: 'p5', label: 'Putaran 5 · Bonus Majelis Waris', tone: 'plain', notes: 'Cukup peragakan satu kasus dari layar, mis. Level 2 “Saudara terhalang ayah dan anak”. Hanya untuk yang sedang belajar faraidh; yang lain boleh melanjutkan putaran 4.',
    body: () => (<>
      <Eyebrow>Sesi 3 · Putaran 5 dari 5 · Bonus</Eyebrow>
      <Title>Sedang belajar faraidh? <HL>Majelis Waris</HL></Title>
      <Practice minutes="5" goal="Kamu melihat sendiri siapa yang mahjub, bagian tiap ahli waris, dan ta’lilnya dalam bahasa Arab."
        steps={['Buka menu Majelis Waris, pilih satu kasus di Level 1 atau 2.', 'Tekan Hitung, lalu lihat keping saham dan bagian tiap orang.', 'Pindah ke mode Tebak dulu: jawab dulu bagiannya, baru periksa.']}
        tip="Alat belajar, bukan fatwa. Untuk pembagian waris yang sebenarnya, rujuk ulama."/>
    </>) },
  { id: 'simulasi', label: 'Simulasi dan evaluasi', tone: 'gold', notes: 'Simulasi tanpa melihat catatan. Setelah itu minta tiap orang menulis komitmennya di kertas atau di HP, lalu dua-tiga orang membacakan.',
    body: () => (<>
      <Eyebrow>Sesi 4 · Simulasi imtihan</Eyebrow>
      <Title>Kitab ditutup, <HL gold>baru ketahuan</HL></Title>
      <Cards items={[
        ['10′', 'Simulasi', 'Kerjakan kuis dari bab yang tadi diunggah, tanpa melihat catatan.'],
        ['2′', 'Evaluasi', 'Lihat mana yang salah. Itulah bagian yang belum menempel.'],
        ['4′', 'Komitmen', 'Tulis tiga hal: bab pekan ini, jam belajarnya, dan kapan mengulang.'],
      ]}/>
      <p style={{ ...fs(16, 1.8, 32), color: C.ink }} className="mt-4 md:mt-8 font-display font-bold">Yang salah hari ini adalah daftar belajarmu malam ini.</p>
      <p style={{ ...fs(13, 1.4, 24), color: C.goldSoft }} className="mt-2 font-semibold">Tantangan: tim mana yang skor kuis tertingginya? +3 poin untuk timnya.</p>
    </>) },
  { id: 'juara', label: 'Juara Liga Imtihan', tone: 'gold', notes: 'Waktu sekitar 2 menit. Klik tombol hijau tiga kali: peringkat 3, peringkat 2, lalu juara dengan konfeti. Kalau seri, nama tim yang seri ditampilkan. Beri tepuk tangan untuk semua tim; nilai terpenting hari ini bukan menang, tetapi daftar soal yang salah.',
    body: ({ league }) => <JuaraSlide league={league}/> },
  { id: 'ranking1', label: 'Ranking 1 Imtihan', tone: 'emerald', notes: 'Waktu sekitar 6 menit. Semua berdiri. Ketuk “Mulai: soal acak”. Peserta menjawab dengan mengacungkan 1 sampai 4 jari (A sampai D) sebelum waktu habis. Setelah “Tampilkan jawaban”, yang salah atau tidak menjawab duduk; minta panitia menghitung yang masih berdiri dan isi angkanya di kolom “Sisa berdiri”. Lanjut “Soal acak berikutnya” sampai tersisa satu orang. Kalau waktu habis dengan banyak yang masih berdiri, hentikan dan umumkan yang berdiri sebagai juara bersama. Ada 40 soal: 20 materi hari ini dan 20 soal Azhari. Pilih “Semua”, “Materi hari ini”, atau “Azhari” sebelum mulai. Soal diacak dan tidak berulang sampai semuanya keluar. Setelah selesai, buka slide Leaderboard.',
    body: ({ league }) => <RankingGame league={league}/> },
  { id: 'leaderboard', label: 'Leaderboard', tone: 'gold', notes: 'Waktu sekitar 1 menit, langsung setelah Ranking 1 Imtihan. Kiri: peringkat Liga tim, otomatis dari skor. Kanan: tiga juara Ranking 1; minta panitia menyebutkan nama tiga orang yang terakhir berdiri dan ketik di sini, lalu pilih timnya. Tombol bonus memberi +3 poin untuk tim juara 1 satu kali (opsional). Layar ini juga bisa dibuka lagi kapan saja lewat Daftar slide.',
    body: ({ league, award, updateLeague }) => <LeaderboardSlide league={league} award={award} updateLeague={updateLeague}/> },
  { id: 'nasehat', label: 'Delapan nasihat', tone: 'plain', notes: 'Bacakan pelan, beri jeda. Kalau waktu sempit, cukup nomor 1, 3, 6, dan 8.',
    body: () => (<>
      <Eyebrow>Penutup · Bawa pulang</Eyebrow>
      <Title>Delapan <HL>nasihat</HL></Title>
      <div className="grid md:grid-cols-2 gap-x-6 md:gap-x-14">
        {['Tutup kitabnya, baru tahu kamu hafal atau belum.', 'Coba dulu, baru tanya.', 'Jangan minta jawaban, minta diuji.', 'Yang salah itu harta karun.',
          'Cicil, jangan borong.', 'AI itu khadim, bukan syaikh.', 'Jaga adabnya: niat, doa, dan hormat kepada guru.', 'Mulai malam ini, satu bab.'].map((t, i) => (
          <div key={t} className="mi-rise flex items-baseline gap-3 md:gap-6 py-2 md:py-4" style={{ borderTop: `1px solid ${C.line}`, animationDelay: `${i * 90}ms` }}>
            <div style={{ ...fs(18, 2.1, 36), color: C.emerald, width: 'clamp(20px, 2.4vw, 42px)' }} className="font-display font-extrabold flex-shrink-0">{i + 1}</div>
            <p style={{ ...fs(15, 1.6, 28), color: C.ink, lineHeight: 1.35 }}>{t}</p>
          </div>
        ))}
      </div>
    </>) },
  { id: 'pulang', label: 'Bawa pulang', tone: 'gold', notes: 'Minta peserta memotret slide ini atau menyimpan alamatnya. Semua slide, termasuk lima prompt, bisa dibuka lagi kapan saja.',
    body: () => (<>
      <Eyebrow>Penutup · Bawa pulang</Eyebrow>
      <Title>Tiga hal untuk <HL gold>malam ini</HL></Title>
      <Cards items={[
        ['01', 'Alur lima langkah', 'Baca sendiri, pahami, rangkum sendiri, uji diri, ulang berjarak. Satu bab, satu jam.'],
        ['02', 'Lima prompt', 'Memahami, diuji, tahriri, i’rab, merangkum. Tinggal salin dan ganti nama babnya.'],
        ['03', 'Daftar soal yang salah', 'Dari simulasi tadi. Ulang besok pagi, lalu tiga hari lagi.'],
      ]}/>
      <div className="mt-4 md:mt-8 flex flex-wrap items-center gap-3">
        <span className="rounded-full font-bold" style={{ ...fs(14, 1.5, 26), background: 'linear-gradient(135deg, #D4A017, #F0C040)', color: '#1a1a1a', padding: 'clamp(10px,1.1vw,18px) clamp(20px,2.2vw,36px)' }}>talqeeh.id/event-imtihan</span>
        <span style={{ ...fs(13, 1.3, 22), color: C.muted }}>Semua slide ini bisa dibuka lagi kapan saja. Lanjutkan dengan <b style={{ color: C.goldSoft }}>talqeeh.id/program-30-hari</b>.</span>
      </div>
    </>) },
  { id: 'penutup', label: 'Penutup', tone: 'emerald', notes: 'Tutup dengan doa dan ucapan terima kasih kepada HPIM dan panitia. Arahkan ke grup WhatsApp peserta untuk bahan dan pertanyaan lanjutan.',
    body: () => (<>
      <Eyebrow>Terima kasih</Eyebrow>
      <Statement>AI tidak membuatmu pintar. <HL>Otakmu yang dipaksa bekerja,</HL> itulah yang membuatmu pintar.</Statement>
      <Lead className="mt-6 md:mt-12">AI hanya membuat latihannya lebih banyak dan lebih cepat.</Lead>
      <div className="mt-8 md:mt-12 flex flex-wrap items-center gap-3">
        <span className="rounded-full font-bold" style={{ ...fs(14, 1.5, 26), background: 'linear-gradient(135deg, #D4A017, #F0C040)', color: '#1a1a1a', padding: 'clamp(10px,1.1vw,18px) clamp(20px,2.2vw,36px)' }}>talqeeh.id</span>
        <span style={{ ...fs(13, 1.3, 22), color: C.muted }}>Mulai malam ini, satu bab.</span>
      </div>
    </>) },
  { id: 'faq-berkah', label: 'Cadangan · Soal berkah', tone: 'gold', notes: 'Slide cadangan, dibuka hanya kalau ditanya. Jawab dengan tenang, jangan defensif. Akui bahwa kekhawatirannya wajar dan berangkat dari niat baik menjaga ilmu.',
    body: () => (<>
      <Eyebrow>Tanya jawab · Cadangan</Eyebrow>
      <Title>“Belajar pakai AI, <HL gold>tidak mengurangi berkah?</HL>”</Title>
      <Answer points={[
        ['Alat bantu ilmu selalu ada', 'Kertas, percetakan, mu’jam, syarah, dan hasyiyah dulu juga hal baru. Semuanya memudahkan, dan ilmu tetap terjaga.'],
        ['Berkah bukan dari sulitnya alat', 'Berkah datang dari niat, adab, kesungguhan, dan mengamalkan ilmu. Itu semua tetap harus kamu bawa sendiri.'],
        ['Yang harus dijaga', 'Jangan sampai alat menggantikan mujahadah. Kalau AI membuatmu berhenti berpikir, di situ masalahnya, bukan pada alatnya.'],
      ]}/>
    </>) },
  { id: 'faq-salah', label: 'Cadangan · Kalau AI salah', tone: 'plain', notes: 'Slide cadangan. Contoh yang bisa disebut: AI kadang mengarang nama kitab atau nomor hadis. Karena itu rujukan selalu dicek.',
    body: () => (<>
      <Eyebrow>Tanya jawab · Cadangan</Eyebrow>
      <Title>“Kalau <HL>AI-nya salah</HL> bagaimana?”</Title>
      <Answer points={[
        ['AI memang bisa salah', 'Ia bisa keliru menjelaskan dan bisa mengarang rujukan. Anggap ia teman belajar yang pintar tetapi tidak maksum.'],
        ['Kitab dan duktur hakimnya', 'Kalau penjelasan AI berbeda dengan muqarrar, muqarrar yang dipegang. Tanyakan ke duktur atau senior kalau ragu.'],
        ['Mengecek itu bagian dari belajar', 'Membuka kitab untuk memastikan justru membuat materinya lebih menempel. Jangan dianggap beban tambahan.'],
      ]}/>
    </>) },
  { id: 'faq-biaya', label: 'Cadangan · Soal biaya', tone: 'emerald', notes: 'Slide cadangan. Jawab apa adanya, jangan menjadi sesi jualan. Harga bisa berubah; arahkan ke halaman Paket untuk angka terbaru.',
    body: () => (<>
      <Eyebrow>Tanya jawab · Cadangan</Eyebrow>
      <Title>“Pakai Talqeeh <HL>bayar berapa?</HL>”</Title>
      <Answer points={[
        ['Akun gratis', 'Masuk dengan Google sudah bisa mencoba: sebagian Library dan token coba untuk AI Partner.'],
        ['Token, bukan langganan', 'Fitur AI memakai token yang dipotong sesuai pemakaian dan tidak hangus. Habis baru isi lagi.'],
        ['Peserta hari ini', 'Sudah mendapat 10.000 token latihan. Harga paket terbaru ada di talqeeh.id, menu Paket.'],
      ]}/>
    </>) },
];

// Cahaya latar per slide, di atas dasar hampir hitam: seperti panel bergradasi di landing.
const TONES = {
  emerald: 'radial-gradient(ellipse 70% 60% at 100% 0%, rgba(62,207,142,0.16), transparent 62%), radial-gradient(ellipse 50% 45% at 0% 100%, rgba(201,168,106,0.08), transparent 60%)',
  gold: 'radial-gradient(ellipse 70% 60% at 0% 0%, rgba(201,168,106,0.16), transparent 62%), radial-gradient(ellipse 50% 45% at 100% 100%, rgba(62,207,142,0.08), transparent 60%)',
  plain: 'radial-gradient(ellipse 60% 50% at 50% 0%, rgba(62,207,142,0.07), transparent 65%)',
};

const MateriImtihanPage = ({ group }) => {
  const slides = group && MI_GROUPS[group] ? SLIDES.filter(x => MI_GROUPS[group].ids.includes(x.id)) : SLIDES;
  const storeKey = group ? `${MI_KEY}_${group}` : MI_KEY;
  const total = slides.length;
  const [index, setIndex] = useState(() => { try { return Math.min(total - 1, Math.max(0, Number(localStorage.getItem(storeKey)) || 0)); } catch { return 0; } });
  const [notes, setNotes] = useState(false);
  const [menu, setMenu] = useState(false);
  const [league, setLeague] = useState(readLeague);
  const [board, setBoard] = useState(false);
  const [toast, setToast] = useState('');
  const leagueRef = useRef(league);
  const touch = useRef(null);
  const updateLeague = useCallback((fn) => { const next = fn(leagueRef.current); leagueRef.current = next; setLeague(next); saveLeague(next); }, []);
  const award = useCallback((i, d) => {
    updateLeague(l => ({ ...l, scores: l.scores.map((x, k) => (k === i ? Math.max(0, x + d) : x)) }));
    setToast(`${leagueRef.current.names[i]} ${d > 0 ? '+' : ''}${d}`);
    if (d > 0 && !leagueRef.current.mute) beep(d > 1 ? 1100 : 880);
  }, [updateLeague]);
  useEffect(() => { if (!toast) return undefined; const t = setTimeout(() => setToast(''), 1400); return () => clearTimeout(t); }, [toast]);
  const go = useCallback((n) => setIndex(i => Math.min(total - 1, Math.max(0, typeof n === 'function' ? n(i) : n))), [total]);
  useEffect(() => { try { localStorage.setItem(storeKey, String(index)); } catch {} }, [index, storeKey]);
  const fullscreen = () => { try { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.(); } catch {} };

  useEffect(() => {
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target?.closest?.('input, textarea')) return;
      if ([' ', 'Enter'].includes(e.key) && e.target?.closest?.('button, input, textarea, a')) return;
      if (/^[1-4]$/.test(e.key)) { award(Number(e.key) - 1, 1); return; }
      if (e.key.toLowerCase() === 's') { setBoard(v => !v); return; }
      if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); go(i => i + 1); }
      else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); go(i => i - 1); }
      else if (e.key === 'Home') go(0);
      else if (e.key === 'End') go(total - 1);
      else if (e.key.toLowerCase() === 'c') setNotes(v => !v);
      else if (e.key.toLowerCase() === 'f') fullscreen();
      else if (e.key.toLowerCase() === 'g') setMenu(v => !v);
      else if (e.key === 'Escape') { setMenu(false); setBoard(false); }
    };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [go, total, award]);

  const slide = slides[index];
  const chrome = C.muted;
  const btn = 'px-3 h-8 rounded-full text-xs font-semibold border border-white/15 bg-white/[0.04] hover:bg-white/10 text-[#d4d4d4]';

  return (
    <div className="fixed inset-0 z-[200] flex flex-col" style={{ background: C.bg, fontFamily: '"DM Sans", system-ui, sans-serif' }} data-materi-imtihan
      onTouchStart={(e) => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }}
      onTouchEnd={(e) => {
        if (!touch.current) return;
        const dx = e.changedTouches[0].clientX - touch.current.x, dy = e.changedTouches[0].clientY - touch.current.y;
        touch.current = null;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) go(i => i + (dx < 0 ? 1 : -1));
      }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Aref+Ruqaa:wght@400;700&family=Amiri:wght@400;700&display=swap');
        @keyframes miRise { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: none; } }
        .mi-rise { animation: miRise .55s ease-out both; }
        .mi-slide { animation: miRise .4s ease-out both; }
        @keyframes miGlow { from { opacity: 0; } to { opacity: 1; } }
        .mi-glow { animation: miGlow .6s ease-out both; }
        @keyframes miConfetti { 0% { transform: translateY(-20px) rotate(0deg); opacity: 1; } 100% { transform: translateY(70vh) rotate(540deg); opacity: 0; } }
        .mi-confetti { position: absolute; top: 0; width: 9px; height: 14px; border-radius: 2px; animation: miConfetti 3s ease-in forwards; }
        @media (prefers-reduced-motion: reduce) { .mi-rise, .mi-slide { animation: none; } .mi-confetti { display: none; } }
      `}</style>

      {/* Latar: pola bintang delapan dan cahaya warna, seperti hero landing */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
        <svg className="absolute" style={{ width: '200%', height: '200%', top: '-50%', left: '-50%' }} xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="mi-star" patternUnits="userSpaceOnUse" width="80" height="80">
              <polygon points="40,6 47.5,25.5 64,14 53.5,31 73,34.5 54.5,41 66,57.5 46,49 40,68 34,49 14,57.5 25.5,41 7,34.5 26.5,31 16,14 32.5,25.5" fill="none" stroke="#3ecf8e" strokeWidth="0.7"/>
              <polygon points="40,32 44,40 40,48 36,40" fill="none" stroke="#C9A86A" strokeWidth="0.4" opacity="0.6"/>
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#mi-star)" opacity="0.07"/>
        </svg>
        <div key={slide.tone} className="absolute inset-0 mi-glow" style={{ background: TONES[slide.tone] }}/>
      </div>

      {/* Bilah atas */}
      <div className="relative flex items-center justify-between gap-2 px-3 md:px-6 pt-3 md:pt-4" style={{ color: chrome }}>
        <button onClick={() => navigate(group ? '/event-imtihan' : '/event')} className={btn} aria-label="Keluar dari slide">{group ? '← Semua sesi' : '← Keluar'}</button>
        <div className="flex items-center gap-1.5">
          <button onClick={() => setBoard(true)} className={btn} data-mi-boardbtn>🏆 Skor</button>
          <button onClick={() => setMenu(true)} className={btn} data-mi-menu>Daftar slide</button>
          <button onClick={() => setNotes(v => !v)} className={btn} aria-pressed={notes} data-mi-notes>Naskah</button>
          <button onClick={fullscreen} className={`${btn} hidden md:block`}>Layar penuh</button>
        </div>
      </div>

      {/* Slide */}
      <main key={slide.id} className="relative mi-slide flex-1 min-h-0 overflow-y-auto" data-slide={slide.id}>
        <div className="min-h-full flex flex-col justify-center mx-auto w-full max-w-[1500px] px-5 md:px-[7vw] py-5 md:py-8">{slide.body({ league, award, updateLeague })}</div>
      </main>

      {notes && (
        <div className="relative px-4 md:px-[7vw] py-3 text-sm md:text-base leading-relaxed max-h-[38vh] overflow-y-auto" style={{ background: 'rgba(0,0,0,0.88)', borderTop: `1px solid ${C.line}`, color: C.ink }} data-mi-notes-panel>
          {NASKAH[slide.id] && <p className="mb-2"><span className="font-bold" style={{ color: C.emerald }}>Naskah · </span>{NASKAH[slide.id]}</p>}
          <p style={{ color: C.muted }}><span className="font-bold" style={{ color: C.goldSoft }}>Catatan · </span>{slide.notes}</p>
        </div>
      )}

      {/* Bilah bawah */}
      <div className="relative px-3 md:px-6 pb-3 md:pb-4 pt-2" style={{ color: chrome }}>
        <div className="h-1 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.10)' }}>
          <div className="h-full rounded-full" style={{ width: `${((index + 1) / total) * 100}%`, background: `linear-gradient(90deg, ${C.emerald}, ${C.gold})`, transition: 'width .3s' }}/>
        </div>
        <div className="mt-2 flex items-center justify-between gap-3">
          <button onClick={() => go(i => i - 1)} disabled={index === 0} className={`${btn} disabled:opacity-30`} data-mi-prev>← Sebelumnya</button>
          <div className="text-xs font-semibold" data-mi-count>{index + 1} / {total}<span className="hidden md:inline"> · {slide.label}</span></div>
          <button onClick={() => go(i => i + 1)} disabled={index === total - 1} className={`${btn} disabled:opacity-30`} data-mi-next>Berikutnya →</button>
        </div>
      </div>

      {toast && <div className="absolute left-1/2 top-16 z-30 -translate-x-1/2 rounded-full px-5 py-2 font-bold pointer-events-none mi-rise" style={{ background: C.emerald, color: '#0c0c0c' }} data-mi-toast>{toast}</div>}
      {board && <LeagueBoard league={league} award={award} onClose={() => setBoard(false)}
        rename={(i, v) => updateLeague(l => ({ ...l, names: l.names.map((x, k) => (k === i ? v : x)) }))}
        reset={() => updateLeague(l => ({ ...l, scores: [0, 0, 0, 0], winners: freshLeague().winners, bonus: false }))}
        toggleMute={() => updateLeague(l => ({ ...l, mute: !l.mute }))}/>}
      {menu && (
        <div className="absolute inset-0 z-10 overflow-y-auto p-4 md:p-10" style={{ background: 'rgba(8,14,11,0.96)' }} onClick={() => setMenu(false)}>
          <div className="max-w-3xl mx-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <div className="text-sm font-bold" style={{ color: C.gold }}>Daftar slide</div>
              <button onClick={() => setMenu(false)} className="px-3 h-8 rounded-lg text-xs font-semibold border border-white/20 text-white">Tutup</button>
            </div>
            <div className="grid sm:grid-cols-2 gap-2">
              {slides.map((s, i) => (
                <button key={s.id} onClick={() => { go(i); setMenu(false); }} aria-current={i === index ? 'true' : undefined}
                  className="text-left rounded-xl border px-3 py-2.5 text-sm" style={{ borderColor: i === index ? C.gold : 'rgba(255,255,255,0.14)', color: '#F3EBDA', background: i === index ? 'rgba(201,168,106,0.16)' : 'transparent' }}>
                  <span className="font-bold mr-2" style={{ color: C.gold }}>{i + 1}</span>{s.label}
                </button>
              ))}
            </div>
            <p className="mt-5 text-xs" style={{ color: C.muted }}>Pintasan: panah kiri/kanan untuk pindah, C naskah, F layar penuh, G daftar slide, S papan skor, angka 1–4 tambah poin tim.</p>
          </div>
        </div>
      )}
    </div>
  );
};



/* Pembagian per sesi untuk /event-imtihan: tiap sesi punya alamat sendiri supaya pemateri membuka sesinya saja. */
const MI_GROUPS = {
  pembuka: { title: 'Pembuka', time: '14.00–14.05', note: 'Salam, keresahan bersama, enam masalah belajar yang paling umum, aturan Liga Imtihan, dan susunan acara.', ids: ['cover', 'resah', 'masalah', 'liga', 'agenda'] },
  'pengantar-ai': { title: 'Pengantar · Cara Kerja AI', time: '14.05–14.15', who: SPEAKER2, note: 'AI itu apa, cara kerjanya, kenapa bisa salah, token dan batas bacaan, serta AI yang diberi materi.', ids: ['ai-apa', 'ai-cara', 'ai-salah', 'ai-token', 'ai-materi'] },
  'sesi-1': { title: 'Sesi 1 · AI untuk Persiapan Imtihan', time: '14.15–14.40', note: 'Coba 60 detik, apa kata penelitian soal ingatan, kapan AI dipakai, dan cara mengecek jawabannya.', ids: ['kenal', 'tes', 'riset', 'lupa', 'turats', 'peran', 'rusak', 'tutor', 'mitos', 'kapan', 'cek', 'batas'] },
  'sesi-2': { title: 'Sesi 2 · Strategi Belajar Efektif dengan AI', time: '14.50–15.15', note: 'Alur lima langkah, alat Talqeeh tiap langkah, contoh satu bab, empat bagian prompt, sebelum dan sesudah, dan lima prompt siap salin.', ids: ['alur', 'alat', 'contoh', 'tanya', 'rumus', 'sebelum', 'coba', 'prompt', 'jadwal'] },
  'sesi-3': { title: 'Sesi 3 · Praktik Langsung Talqeeh.id', time: '15.15–16.20', note: 'Enam masalah dan jawabannya, lalu lima putaran praktik: unggah materi, pahami, tutor, uji diri, dan bonus Majelis Waris.', ids: ['jawab', 'siap', 'praktik', 'p1', 'p2', 'p3', 'p4', 'p5'] },
  'sesi-4': { title: 'Sesi 4 · Simulasi Imtihan dan Evaluasi', time: '16.20–16.38', note: 'Simulasi tanpa catatan, lalu evaluasi kelemahan masing-masing.', ids: ['simulasi', 'juara'] },
  ranking1: { title: 'Ranking 1 Imtihan', time: '16.38–16.44', note: 'Soal pilihan ganda acak ala kuis TV (materi hari ini dan soal Azhari): semua berdiri, yang salah duduk, tersisa satu juara, lalu leaderboard.', ids: ['ranking1', 'leaderboard'] },
  penutup: { title: 'Penutup', time: '16.44–16.50', note: 'Delapan nasihat, bekal dibawa pulang, dan penutup.', ids: ['nasehat', 'pulang', 'penutup'] },
  'tanya-jawab': { title: 'Tanya jawab (cadangan)', time: 'bila ditanya', note: 'Slide cadangan: soal berkah, kalau AI salah, dan soal biaya.', ids: ['faq-berkah', 'faq-salah', 'faq-biaya'] },
};

// Daftar sesi (/event-imtihan): satu kartu per sesi, masing-masing membuka slide sesinya.
const EventImtihanIndex = () => (
  <div className="min-h-screen px-5 md:px-10 py-8 md:py-14" style={{ background: C.bg, fontFamily: '"DM Sans", system-ui, sans-serif', color: C.ink }} data-event-imtihan-index>
    <div className="max-w-3xl mx-auto">
      <button onClick={() => navigate('/event')} className="px-3 h-8 rounded-full text-xs font-semibold border border-white/15 bg-white/[0.04] hover:bg-white/10 text-[#d4d4d4] mb-6">← Halaman workshop</button>
      <div style={{ color: C.goldSoft }} className="text-xs uppercase tracking-[0.22em] mb-2">Workshop · 7 Desember 2026</div>
      <h1 className="font-display font-extrabold text-3xl md:text-5xl mb-2" style={{ letterSpacing: '-0.02em', lineHeight: 1.1 }}>Menuju Imtihan: <HL>Belajar Efektif dengan AI</HL></h1>
      <p className="mb-8" style={{ color: C.muted }}>Pilih sesinya. Tiap sesi punya alamat sendiri, bisa dibuka terpisah di layar atau di HP.</p>
      <button onClick={() => navigate('/event-imtihan/jadwal')} className="w-full text-left rounded-2xl p-4 md:p-5 mb-3 hover:-translate-y-0.5 transition-all" style={{ background: C.glass, border: `1px solid ${C.line}` }} data-jadwal-link>
        <div className="flex items-baseline justify-between gap-3 flex-wrap"><h2 className="font-display font-bold text-lg md:text-xl">Jadwal jam demi jam</h2><span className="text-xs font-semibold" style={{ color: C.emerald }}>13.30–17.00</span></div>
        <p className="text-sm mt-1" style={{ color: C.muted }}>Rincian tiap blok waktu: apa yang dikerjakan dan berapa menit.</p>
      </button>
      <button onClick={() => navigate('/event-imtihan/naskah')} className="w-full text-left rounded-2xl p-4 md:p-5 mb-3 hover:-translate-y-0.5 transition-all" style={{ background: 'linear-gradient(135deg, rgba(201,168,106,0.16), rgba(201,168,106,0.04))', border: '1px solid rgba(201,168,106,0.4)' }} data-naskah-link>
        <div className="flex items-baseline justify-between gap-3 flex-wrap"><h2 className="font-display font-bold text-lg md:text-xl">Naskah pemateri</h2><span className="text-xs font-semibold" style={{ color: C.goldSoft }}>untuk dibaca · {Object.keys(NASKAH).length} slide</span></div>
        <p className="text-sm mt-1" style={{ color: C.muted }}>Kalimat yang bisa dibaca apa adanya untuk tiap slide, urut per sesi, bisa disalin seluruhnya.</p>
      </button>
      <div className="space-y-3">
        {Object.entries(MI_GROUPS).map(([id, g]) => (
          <button key={id} onClick={() => navigate(`/event-imtihan/${id}`)} className="w-full text-left rounded-2xl p-4 md:p-5 hover:border-emerald-400/50 transition-colors" style={{ background: C.glass, border: `1px solid ${C.line}` }} data-session={id}>
            <div className="flex items-baseline justify-between gap-3 flex-wrap">
              <h2 className="font-display font-bold text-lg md:text-xl">{g.title}</h2>
              <span className="text-xs font-semibold" style={{ color: C.emerald }}>{g.time} · {g.ids.length} slide</span>
            </div>
            <p className="text-sm mt-1" style={{ color: C.muted }}>{g.note}</p>
          </button>
        ))}
      </div>
      <button onClick={() => navigate('/materi-imtihan')} className="mt-6 text-sm underline" style={{ color: C.goldSoft }}>Buka semua slide berurutan</button>
    </div>
  </div>
);



// Skenario demo pemateri: momen "wah" yang direncanakan, tiap satu menjawab satu masalah dari slide "Mana yang paling kamu rasakan".
const DEMO_PREP = [
  'Pakai akun peserta percobaan yang sudah punya token (peserta workshop mendapat 10.000). Jalankan semua demo sekali sebelum acara.',
  'Siapkan satu bab muqarrar berbentuk PDF dan satu foto halaman kitab sebagai cadangan. Kalau PDF-nya keluar sebagai simbol acak, pakai foto halaman atau centang pilihan baca dari gambar halaman.',
  'Buat materinya dan buka tab-tab yang akan ditunjukkan sebelum acara, supaya tidak menunggu di depan peserta.',
  'Rekam layar atau ambil screenshot tiap demo sebagai cadangan kalau koneksi tersendat. Wi-Fi tempat bisa lambat; siapkan hotspot.',
  'Ilmi Index membaca seluruh halaman PDF dan bisa memakan waktu: jalankan lebih dulu pada satu kitab tebal, tunjukkan hasilnya yang sudah jadi. Live Caption bergantung mikrofon dan koneksi: uji di tempat dulu, atau tunjukkan rekaman layar.',
];
const DEMOS = [
  { when: 'Putaran 1 · 3 menit', problem: 'Muqarrar tebal', steps: 'Menu AI Partner, buat materi baru, unggah bab, simpan. Buka tab Ringkasan dan Peta Konsep.', say: 'Perhatikan: saya tidak menulis satu prompt pun, dan ringkasan serta peta konsepnya sudah ada.' },
  { when: 'Putaran 2 · 3 menit', problem: 'Kalimat Arab ruwet', steps: 'Langkah Pahami, tab Materi & I’rab. Blok satu kalimat yang paling ruwet: tunjukkan terjemah harfiyah dan terjemah bebas. Nyalakan Mode latihan pada i’rab, tebak satu kata dulu, baru buka jawabannya.', say: 'Kita tidak diberi jawaban dulu. Kita menebak, baru diperiksa. Itu yang tadi saya sebut menguji diri.' },
  { when: 'Putaran 3 · 3 menit', problem: 'Tidak ada yang menuntun', steps: 'Langkah Tanya, tab Tutor & Syafawi. Pastikan Mode guru: aktif. Tanya satu hal yang sulit. Tunjukkan “Giliranmu” dan tombol “Sudah coba, kasih jawabannya”.', say: 'AI sengaja tidak langsung menjawab. Ia menuntun supaya kita yang berpikir.' },
  { when: 'Putaran 4 · 4 menit', problem: 'Tidak ada yang menguji', steps: 'Langkah Hafalkan, tab Flashcard. Langkah Uji Diri: Kuis, lalu Latihan Tahriri: tulis jawaban singkat dan tunjukkan penilaian AI. Tutup dengan Arena Imtihan beberapa detik.', say: 'Ini yang biasanya hanya bisa kita dapat dari duktur: soal dari bab kita sendiri, dinilai, dan ditunjukkan bagian yang kurang.' },
  { when: 'Opsional · 3 menit', problem: 'Waktu mepet', steps: 'Langkah Pahami, tab Talkhis: buat talkhis satu judul, tunjukkan cek kelengkapannya terhadap muqarrar dan PDF siap cetak. Memakai token per judul.', say: 'Kalau waktunya mepet, inilah bacaan inti Arab yang siap dihafal. Tetap tulis talkhismu sendiri dulu, baru bandingkan.' },
  { when: 'Opsional · 2 menit', problem: 'Dosen terlalu cepat', steps: 'Live Caption (menu AI Partner, Live): putar atau ucapkan satu kalimat Arab, tunjukkan transkrip dan terjemahnya.', say: 'Kuliah yang cepat tidak lagi membuat kita ketinggalan. Bagian yang ditekankan duktur ditandai.' },
];

// Halaman baca: semua slide per sesi dengan naskah ucapan dan catatannya, untuk dibaca sebelum acara.
const NaskahPage = () => {
  const [copied, setCopied] = useState(false);
  const sections = Object.entries(MI_GROUPS).map(([id, g]) => ({ id, g, slides: g.ids.map(i => SLIDES.find(x => x.id === i)).filter(Boolean) }));
  const demoText = `SKENARIO DEMO\n\nPersiapan:\n${DEMO_PREP.map(t => '- ' + t).join('\n')}\n\n` + DEMOS.map((d, i) => `${i + 1}. ${d.problem} (${d.when})\nLangkah: ${d.steps}\nUcapkan: ${d.say}`).join('\n\n') + '\n\n----\n\n';
  const fullText = demoText + sections.map(({ g, slides }) => `${g.title.toUpperCase()} (${g.time})\n\n` + slides.map((x, i) => `${i + 1}. ${x.label}\n${NASKAH[x.id] || ''}\nCatatan: ${x.notes}`).join('\n\n')).join('\n\n----\n\n');
  const copyAll = async () => {
    let ok = false;
    try { await navigator.clipboard.writeText(fullText); ok = true; } catch {}
    if (!ok) { try { const ta = document.createElement('textarea'); ta.value = fullText; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); ok = document.execCommand('copy'); ta.remove(); } catch {} }
    if (ok) { setCopied(true); setTimeout(() => setCopied(false), 1800); }
  };
  return (
    <div className="min-h-screen px-5 md:px-10 py-8 md:py-14" style={{ background: C.bg, fontFamily: '"DM Sans", system-ui, sans-serif', color: C.ink }} data-naskah>
      <div className="max-w-3xl mx-auto">
        <button onClick={() => navigate('/event-imtihan')} className="px-3 h-8 rounded-full text-xs font-semibold border border-white/15 bg-white/[0.04] hover:bg-white/10 text-[#d4d4d4] mb-6">← Semua sesi</button>
        <div style={{ color: C.goldSoft }} className="text-xs uppercase tracking-[0.22em] mb-2">Untuk pemateri</div>
        <h1 className="font-display font-extrabold text-3xl md:text-5xl mb-2" style={{ letterSpacing: '-0.02em', lineHeight: 1.1 }}>Naskah <HL>per slide</HL></h1>
        <p className="mb-5" style={{ color: C.muted }}>Skenario demo di atas, lalu kalimat yang bisa dibaca apa adanya atau dipakai sebagai kerangka, urut per sesi. Di tampilan slide, tekan C untuk membukanya. Kutipan penelitian sebaiknya dicek ke sumbernya sebelum dipakai secara resmi.</p>
        <button onClick={copyAll} className="rounded-full font-bold px-5 py-2.5 mb-8" style={{ background: copied ? C.gold : C.emerald, color: '#0c0c0c' }} data-naskah-copy>{copied ? 'Tersalin ✓' : 'Salin seluruh naskah'}</button>
        <section className="mb-10" data-naskah-demo>
          <div className="flex items-baseline justify-between gap-3 flex-wrap mb-3">
            <h2 className="font-display font-bold text-xl md:text-2xl">Skenario demo: momen “wah”</h2>
            <span className="text-xs font-semibold" style={{ color: C.emerald }}>siapkan sebelum acara</span>
          </div>
          <p className="mb-4 text-sm" style={{ color: C.muted, lineHeight: 1.6 }}>Tiap demo menjawab satu masalah dari slide “Mana yang paling kamu rasakan”. Tujuannya bukan menjual, tetapi supaya peserta melihat sendiri bahwa kesulitannya ada jawabannya. Skenario ini belum saya jalankan di akun nyata, jadi coba semuanya sekali sebelum acara.</p>
          <div className="rounded-2xl p-4 md:p-5 mb-4" style={{ background: 'rgba(201,168,106,0.08)', border: '1px solid rgba(201,168,106,0.3)' }}>
            <div className="text-xs font-semibold mb-2" style={{ color: C.goldSoft }}>Persiapan malam ini</div>
            <ul className="space-y-1.5 text-sm" style={{ color: C.ink, lineHeight: 1.55 }}>{DEMO_PREP.map(t => <li key={t} className="flex gap-2"><span style={{ color: C.emerald }}>•</span><span>{t}</span></li>)}</ul>
          </div>
          <div className="space-y-3">
            {DEMOS.map((d, i) => (
              <article key={d.problem} className="rounded-2xl p-4 md:p-5" style={{ background: C.glass, border: `1px solid ${C.line}` }} data-demo>
                <div className="flex items-baseline justify-between gap-3 flex-wrap mb-1"><b>{i + 1}. {d.problem}</b><span className="text-xs font-semibold" style={{ color: C.emerald }}>{d.when}</span></div>
                <p className="text-sm" style={{ lineHeight: 1.6, color: C.ink }}><b style={{ color: C.goldSoft }}>Langkah:</b> {d.steps}</p>
                <p className="text-sm mt-1.5" style={{ lineHeight: 1.6, color: C.muted }}><b style={{ color: C.goldSoft }}>Ucapkan:</b> {d.say}</p>
              </article>
            ))}
          </div>
        </section>
        {sections.map(({ id, g, slides }) => (
          <section key={id} className="mb-10" data-naskah-section={id}>
            <div className="flex items-baseline justify-between gap-3 flex-wrap mb-3">
              <h2 className="font-display font-bold text-xl md:text-2xl">{g.title}</h2>
              <span className="text-xs font-semibold" style={{ color: C.emerald }}>{g.time}{g.who ? ` · pemateri: ${g.who}` : ''}</span>
            </div>
            <div className="space-y-4">
              {slides.map((x, i) => (
                <article key={x.id} className="rounded-2xl p-4 md:p-5" style={{ background: C.glass, border: `1px solid ${C.line}` }}>
                  <div className="text-xs font-semibold mb-1.5" style={{ color: C.goldSoft }}>{i + 1}. {x.label}</div>
                  <p style={{ lineHeight: 1.65, color: C.ink }}>{NASKAH[x.id]}</p>
                  <p className="mt-2.5 text-sm" style={{ lineHeight: 1.55, color: C.muted }}><b style={{ color: C.goldSoft }}>Catatan:</b> {x.notes}</p>
                  <button onClick={() => navigate(`/event-imtihan/${id}`)} className="mt-2.5 text-xs underline" style={{ color: C.emerald }}>Buka slide sesi ini</button>
                </article>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
};


// Jadwal rinci per jam (Senin, 7 Desember 2026, waktu Kairo). Rincian menit dihitung dari slide tiap sesi.
const ITINERARY = [
  { t: '13.30–14.00', title: 'Registrasi peserta', who: 'Panitia', items: ['Check-in di talqeeh.id/panitia, tandai hadir dan yang sudah masuk grup', 'Peserta Pound yang belum lunas: tagih di tempat', 'Peserta login Google di talqeeh.id, pastikan token latihan 10.000 muncul', 'Konsumsi (air mineral dan roti), cek Wi-Fi, uji proyektor dan suara'] },
  { t: '14.00–14.05', title: 'Pembukaan', who: 'Daru · 5 slide, singkat', items: ['Salam dan perkenalan, 1 menit', 'Keresahan bersama dan enam masalah (angkat tangan), 2 menit', 'Liga Imtihan: bagi empat tim dan aturan poin, 1 menit', 'Susunan acara, 1 menit, lalu serah ke Fairuz'] },
  { t: '14.05–14.15', title: 'Pengantar · Cara kerja AI', who: SPEAKER2 + ' · 5 slide, 10 menit', items: ['AI itu penyusun kata, bukan mesin pencari, 2 menit', 'Cara kerjanya secara sederhana, 2 menit', 'Kenapa AI bisa salah dan terdengar yakin (halusinasi), 2 menit', 'Token dan batas bacaan, 2 menit', 'AI yang diberi materimu atau yang menebak, lalu serah terima ke Daru, 2 menit'] },
  { t: '14.15–14.40', title: 'Sesi 1 · AI untuk persiapan imtihan', who: 'Daru · 12 slide, sekitar 24 dari 25 menit (lewati “Lupa itu wajar” kalau mepet)', items: ['Bukan paham, tapi kenal, 1 menit', 'Coba 60 detik (delapan kata, tes ingatan), 3 menit', 'Kata riset, 3 menit · lupa itu wajar, 2 menit · tradisi kita, 2 menit', 'Tiga peran AI dan tiga cara pakai yang merusak, 4 menit', 'Temuan AI biasa vs AI tutor, 3 menit', 'Mitos atau fakta (interaktif, angkat tangan), 3 menit', 'Kapan AI dipakai, 2 menit · tiga cek jawaban AI, 2 menit · AI itu khadim, 1 menit', 'Adzan Ashar sekitar 14.37 terjadi di menit-menit terakhir sesi ini'] },
  { t: '14.40–14.50', title: 'Jeda dan sholat Ashar', who: 'Semua', items: ['Umumkan arah tempat sholat dan minta peserta kembali tepat 14.50', 'Pemateri menyiapkan slide Sesi 2 dan tab demo'] },
  { t: '14.50–15.15', title: 'Sesi 2 · Strategi belajar efektif dengan AI', who: 'Daru · 9 slide, 25 menit (lewati “Cara bertanya” kalau mepet)', items: ['Alur lima langkah dan alatnya di Talqeeh, 7 menit', 'Contoh satu bab (mubtada’ dan khabar), 4 menit', 'Empat bagian prompt dan sebelum-sesudah (tebak dulu, lalu buka), 6 menit (slide “Cara bertanya” 2 menit, boleh dilewati)', 'Giliranmu: tulis satu prompt dengan timer 2 menit, 4 menit', 'Lima prompt siap salin dan jadwal menuju hari-H, 4 menit'] },
  { t: '15.15–16.20', title: 'Sesi 3 · Praktik langsung Talqeeh', who: 'Peserta praktik, panitia berkeliling · 65 menit', items: ['Enam masalah tadi, jawabannya, 3 menit', 'Siapkan dulu (login, satu bab, token), 2 menit', 'Putaran 1 · unggah materi, 10 menit', 'Putaran 2 · pahami (Ringkasan, Peta Konsep, Materi & I’rab), 15 menit', 'Putaran 3 · tutor mode guru, 15 menit', 'Putaran 4 · hafalkan dan uji diri (Flashcard, Kuis, Tahriri, Arena), 20 menit', 'Bonus Majelis Waris berjalan paralel untuk yang belajar faraidh'] },
  { t: '16.20–16.38', title: 'Sesi 4 · Simulasi dan evaluasi', who: 'Pemateri dan peserta · 18 menit', items: ['Simulasi: kuis dari bab yang tadi diunggah, tanpa catatan, 10 menit (tantangan tim, +3 poin)', 'Evaluasi: lihat yang salah, 2 menit', 'Komitmen: tulis tiga hal (bab pekan ini, jam belajar, kapan mengulang), 4 menit', 'Umumkan juara Liga Imtihan, 2 menit'] },
  { t: '16.38–16.44', title: 'Ranking 1 Imtihan', who: 'Daru · 2 slide, 6 menit', items: ['Semua berdiri, soal acak (materi hari ini dan soal Azhari), jawab dengan 1 sampai 4 jari (A sampai D)', 'Yang salah atau tidak menjawab duduk; panitia menghitung yang masih berdiri', 'Tersisa satu orang: juara 1, tepuk tangan', 'Leaderboard: peringkat tim dan tiga juara, 1 menit'] },
  { t: '16.44–16.50', title: 'Tanya jawab dan penutupan', who: 'Pemateri · 6 menit', items: ['Delapan nasihat dan bawa pulang, 2 menit', 'Tanya jawab singkat, slide cadangan bila ditanya, 2 menit', 'Penutup, doa, terima kasih kepada HPIM Mesir dan panitia, 1 menit', 'Arahkan ke talqeeh.id/event-imtihan dan talqeeh.id/program-30-hari, 1 menit'] },
  { t: '≈16.55', sholat: true, title: 'Adzan Maghrib', who: 'Semua · penanda, bukan sesi', items: ['Acara selesai 16.50, jadi Maghrib bisa berjamaah tepat waktu', 'Kalau penutupan molor, pendek-kan tanya jawab, jangan memotong doa'] },
];


// Durasi dari rentang jam "13.30–14.00" dalam menit.
const rangeMinutes = (t) => {
  const [x, y] = String(t).split('–').map(v => { const [h, m] = v.split('.').map(Number); return h * 60 + m; });
  return y - x;
};
// Pemateri/penanggung jawab dipisah dari keterangan jumlah slide.
const splitWho = (who) => { const [name, ...rest] = String(who).split(' · '); return { name, note: rest.join(' · ') }; };

const JadwalPage = () => (
  <div className="min-h-screen px-4 md:px-10 py-8 md:py-14" style={{ background: C.bg, fontFamily: '"DM Sans", system-ui, sans-serif', color: C.ink }} data-jadwal>
    <div className="max-w-5xl mx-auto">
      <button onClick={() => navigate('/event-imtihan')} className="px-3 h-8 rounded-full text-xs font-semibold border border-white/15 bg-white/[0.04] hover:bg-white/10 text-[#d4d4d4] mb-6">← Semua sesi</button>
      <div style={{ color: C.goldSoft }} className="text-xs uppercase tracking-[0.22em] mb-2">Senin, 7 Desember 2026 · waktu Kairo · 302Labs</div>
      <h1 className="font-display font-extrabold text-3xl md:text-5xl mb-6" style={{ letterSpacing: '-0.02em', lineHeight: 1.1 }}>Jadwal <HL>jam demi jam</HL></h1>
      <div className="overflow-x-auto rounded-2xl" style={{ border: `1px solid ${C.line}` }}>
        <table className="w-full text-left" style={{ minWidth: 760, borderCollapse: 'collapse' }} data-jadwal-table>
          <thead>
            <tr style={{ background: 'rgba(62,207,142,0.12)', color: '#bbf7d0' }} className="text-xs uppercase tracking-wider">
              <th className="px-4 py-3 font-semibold whitespace-nowrap">Jam</th>
              <th className="px-4 py-3 font-semibold">Kegiatan</th>
              <th className="px-4 py-3 font-semibold whitespace-nowrap">Pemateri</th>
              <th className="px-4 py-3 font-semibold whitespace-nowrap text-right">Durasi</th>
              <th className="px-4 py-3 font-semibold">Rincian</th>
            </tr>
          </thead>
          <tbody>
            {ITINERARY.map((b, i) => {
              const w = splitWho(b.who);
              if (b.sholat) return (
                <tr key={b.t} data-jadwal-sholat style={{ borderTop: `1px solid ${C.line}`, background: 'rgba(201,168,106,0.10)', verticalAlign: 'top' }}>
                  <td className="px-4 py-3 whitespace-nowrap font-display font-bold" style={{ color: C.goldSoft }}>{b.t}</td>
                  <td className="px-4 py-3 font-display font-bold" style={{ lineHeight: 1.25, color: C.goldSoft }}>🕌 {b.title}</td>
                  <td className="px-4 py-3 text-sm" style={{ color: C.muted }}>{w.name}</td>
                  <td className="px-4 py-3 text-right whitespace-nowrap" style={{ color: C.muted }}>—</td>
                  <td className="px-4 py-3 text-sm" style={{ lineHeight: 1.5 }}><ul className="space-y-1">{b.items.map(x => <li key={x} className="flex gap-2"><span style={{ color: C.gold }}>•</span><span>{x}</span></li>)}</ul></td>
                </tr>
              );
              return (
                <tr key={b.t} data-jadwal-block style={{ borderTop: `1px solid ${C.line}`, background: i % 2 ? 'rgba(255,255,255,0.025)' : 'transparent', verticalAlign: 'top' }}>
                  <td className="px-4 py-3.5 whitespace-nowrap font-display font-bold" style={{ color: C.emerald }}>{b.t}</td>
                  <td className="px-4 py-3.5 font-display font-bold" style={{ minWidth: 190, lineHeight: 1.25 }}>{b.title}</td>
                  <td className="px-4 py-3.5 text-sm" style={{ color: C.goldSoft, minWidth: 110 }}>{w.name}{w.note && <div className="text-xs mt-0.5" style={{ color: C.muted }}>{w.note}</div>}</td>
                  <td className="px-4 py-3.5 text-right whitespace-nowrap font-semibold tabular-nums">{rangeMinutes(b.t)} mnt</td>
                  <td className="px-4 py-3.5 text-sm" style={{ lineHeight: 1.5, minWidth: 280 }}>
                    <ul className="space-y-1">{b.items.map(x => <li key={x} className="flex gap-2"><span style={{ color: C.gold }}>•</span><span>{x}</span></li>)}</ul>
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr style={{ borderTop: `1px solid ${C.line}`, background: 'rgba(201,168,106,0.10)' }}>
              <td className="px-4 py-3 font-semibold" colSpan={3} style={{ color: C.goldSoft }}>Total</td>
              <td className="px-4 py-3 text-right font-bold tabular-nums whitespace-nowrap">{ITINERARY.filter(b => !b.sholat).reduce((n, b) => n + rangeMinutes(b.t), 0)} mnt</td>
              <td className="px-4 py-3 text-sm" style={{ color: C.muted }}>13.30–16.50, termasuk registrasi</td>
            </tr>
          </tfoot>
        </table>
      </div>
      <p className="text-xs mt-3" style={{ color: C.muted }}>Di HP, geser tabel ke samping untuk melihat semua kolom.</p>
      <div className="mt-5 rounded-2xl p-4 md:p-5 text-sm" style={{ background: 'rgba(201,168,106,0.08)', border: '1px solid rgba(201,168,106,0.3)', lineHeight: 1.6 }} data-jadwal-sholat-note>
        <b style={{ color: C.goldSoft }}>Waktu sholat Kairo, Senin 7 Desember 2026 (perkiraan):</b> Ashar ≈ 14.37 dan Maghrib ≈ 16.55. Angkanya dihitung dengan metode otoritas Mesir dan dicocokkan dengan beberapa situs jadwal sholat; antarsumber bisa berbeda satu sampai dua menit, jadi cek lagi di aplikasi sholat yang dipakai panitia.
        <div className="mt-2" style={{ color: C.muted }}>Keputusan: jeda Ashar 10 menit (14.40–14.50), pembukaan 5 menit, praktik 65 menit, simulasi dan evaluasi 18 menit, Ranking 1 Imtihan 6 menit, tanya jawab dan penutupan 6 menit, dan acara selesai 16.50 sebelum Maghrib.</div>
      </div>
    </div>
  </div>
);

// Router kecil untuk /event-imtihan dan /event-imtihan/<sesi>.
const EventImtihanRoute = () => {
  const path = window.useRoute ? window.useRoute() : window.location.pathname;
  const seg = String(path).split('?')[0].replace(/\/+$/, '').split('/')[2];
  if (seg === 'naskah') return <NaskahPage/>;
  if (seg === 'jadwal') return <JadwalPage/>;
  if (seg && MI_GROUPS[seg]) return <MateriImtihanPage key={seg} group={seg}/>;
  return <EventImtihanIndex/>;
};

Object.assign(window, { MateriImtihanPage, EventImtihanRoute });
