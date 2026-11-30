import React, { useState, useEffect, useRef, useCallback } from 'react';
/* Talqeeh — Materi workshop "Menuju Imtihan: Belajar Efektif dengan AI" (7 Des 2026), mode slide.
   Route publik: /materi-imtihan. Satu layar satu slide; pindah dengan panah keyboard, ketuk sisi layar, atau geser.
   Tombol: C = catatan pemateri, F = layar penuh, G = daftar slide. Slide terakhir dibuka diingat per perangkat.
   Nama peneliti dan tahun pada slide riset ditulis dari ingatan penyusun; cek ke sumbernya sebelum dikutip resmi. */

const MI_KEY = 'talqeeh_materi_imtihan_slide';
const C = { dark: '#10261F', dark2: '#183A2F', light: '#F7F2E7', light2: '#ECE3CF', card: '#FBF8F1', gold: '#C9A86A', goldText: '#7A5C22', ink: '#1D2B25', muted: '#4C5A53', onDark: '#F3EBDA', onDarkMuted: '#BCC9BF', line: '#CDBF9F' };
const serif = { fontFamily: '"EB Garamond", "Fraunces", Georgia, serif' };
const fs = (min, vw, max) => ({ fontSize: `clamp(${min}px, ${vw}vw, ${max}px)` });

/* ── Potongan tata letak ── */
const Eyebrow = ({ children, dark }) => (
  <div style={{ ...fs(11, 1.15, 20), letterSpacing: '0.2em', color: dark ? C.gold : C.goldText }} className="uppercase font-bold mb-3 md:mb-5">{children}</div>
);
const Title = ({ children, dark }) => (
  <h2 style={{ ...serif, ...fs(28, 4.2, 68), color: dark ? C.onDark : C.dark, lineHeight: 1.08 }} className="font-semibold mb-5 md:mb-8">{children}</h2>
);
const Lead = ({ children, dark, className = '' }) => (
  <p style={{ ...fs(16, 1.95, 32), color: dark ? C.onDarkMuted : C.muted, lineHeight: 1.5 }} className={className}>{children}</p>
);
const Statement = ({ children, dark }) => (
  <p style={{ ...serif, ...fs(30, 5.2, 88), color: dark ? C.onDark : C.dark, lineHeight: 1.1 }} className="font-semibold">{children}</p>
);
const Cards = ({ items, dark }) => (
  <div className="grid md:grid-cols-3 gap-3 md:gap-6">
    {items.map(([num, title, body, cite], i) => (
      <div key={title} className="mi-rise rounded-2xl p-4 md:p-8" style={{ background: dark ? C.dark2 : C.card, borderTop: `5px solid ${C.gold}`, animationDelay: `${i * 110}ms` }}>
        {num && <div style={{ ...serif, ...fs(26, 3.4, 60), color: dark ? C.gold : C.goldText, lineHeight: 1 }} className="font-bold mb-2 md:mb-3">{num}</div>}
        <h3 style={{ ...serif, ...fs(20, 2.3, 40), color: dark ? C.onDark : C.dark, lineHeight: 1.12 }} className="font-semibold">{title}</h3>
        <p style={{ ...fs(14, 1.62, 28), color: dark ? C.onDarkMuted : C.muted, lineHeight: 1.45 }} className="mt-2 md:mt-3">{body}</p>
        {cite && <p style={{ ...fs(12, 1.2, 21), color: dark ? C.gold : C.goldText }} className="mt-2 md:mt-3 font-bold">{cite}</p>}
      </div>
    ))}
  </div>
);
const Rows = ({ items, wide }) => (
  <div>
    {items.map(([when, title, body], i) => (
      <div key={title} className="mi-rise md:flex md:items-baseline gap-4 md:gap-10 py-2.5 md:py-4" style={{ borderTop: `2px solid ${C.line}`, animationDelay: `${i * 110}ms` }}>
        {when && <div style={{ ...fs(12, 1.4, 25), color: C.goldText, width: wide ? undefined : 'clamp(96px, 13vw, 230px)' }} className="font-bold flex-shrink-0">{when}</div>}
        <h3 style={{ ...serif, ...fs(19, 2.3, 40), color: C.dark, lineHeight: 1.15, width: 'clamp(160px, 28vw, 520px)' }} className="font-semibold flex-shrink-0">{title}</h3>
        <p style={{ ...fs(14, 1.62, 28), color: C.muted, lineHeight: 1.45 }} className="flex-1 mt-0.5 md:mt-0">{body}</p>
      </div>
    ))}
  </div>
);

/* ── Isi slide ── tone: 'dark' | 'light' | 'alt' | 'accent'. notes = catatan pemateri. */
const SLIDES = [
  { id: 'cover', label: 'Sampul', tone: 'dark', notes: 'Salam, perkenalan singkat. Sebut AIGYPT dan Talqeeh satu kalimat saja. Janji sesi ini: tiga jam, dan setiap orang pulang membawa cara belajar yang bisa langsung dipakai malam ini.',
    body: () => (
      <div className="flex flex-col justify-between h-full">
        <div>
          <Eyebrow dark>Workshop · AIGYPT × HPIM Mesir</Eyebrow>
          <h1 style={{ ...serif, ...fs(44, 8, 132), color: C.onDark, lineHeight: 1 }} className="font-semibold">Menuju Imtihan</h1>
          <p style={{ ...serif, ...fs(22, 3.6, 58), color: C.gold, lineHeight: 1.15 }} className="mt-3 md:mt-6">Belajar efektif dengan AI</p>
        </div>
        <div className="mt-10">
          <p style={{ ...fs(16, 1.8, 30), color: C.onDark }} className="font-bold">Daru Fahmaa Muliawan, Lc.</p>
          <p style={{ ...fs(13, 1.5, 26), color: C.onDarkMuted }} className="mt-1">Senin, 7 Desember 2026 · 14.00–17.00 · 302Labs, Kairo</p>
        </div>
      </div>
    ) },
  { id: 'resah', label: 'Keresahan', tone: 'light', notes: 'Minta angkat tangan. Biarkan mereka tertawa mengakui. Jangan langsung memberi solusi; tahan dulu sampai slide berikutnya.',
    body: () => (<>
      <Eyebrow>Sebelum mulai</Eyebrow>
      <Statement>Muqarrar ratusan halaman. Imtihan tinggal beberapa pekan.</Statement>
      <Lead className="mt-6 md:mt-12">Siapa yang sudah membaca berkali-kali, tetapi tetap tidak menempel?</Lead>
    </>) },
  { id: 'agenda', label: 'Susunan acara', tone: 'alt', notes: 'Tekankan bahwa bagian terpanjang adalah praktik. Minta peserta menyiapkan satu bab muqarrar masing-masing dari sekarang.',
    body: () => (<>
      <Eyebrow>Tiga jam ini</Eyebrow>
      <Title>Sedikit teori, banyak praktik</Title>
      <Rows items={[
        ['14.10–14.40', 'AI untuk persiapan imtihan', 'Kenapa cara lama kurang ampuh, dan peran AI yang sehat.'],
        ['14.40–15.10', 'Strategi belajar efektif', 'Alur lima langkah, cara bertanya, dan jadwal menuju hari-H.'],
        ['15.10–16.20', 'Praktik langsung Talqeeh', 'Empat putaran dengan bab muqarrar kalian sendiri.'],
        ['16.20–16.45', 'Simulasi dan evaluasi', 'Uji diri tanpa catatan, lalu susun komitmen.'],
        ['16.45–17.00', 'Tanya jawab dan penutup', ''],
      ]}/>
    </>) },
  { id: 'kenal', label: 'Bukan paham, kenal', tone: 'accent', notes: 'Ini kalimat kunci sesi 1. Ucapkan pelan. Jelaskan: membaca ulang membuat materi terasa akrab, dan otak mengira akrab itu sama dengan hafal.',
    body: () => (<>
      <Eyebrow>Sesi 1 · AI untuk persiapan imtihan</Eyebrow>
      <Statement>Yang kamu rasakan saat membaca ulang itu bukan paham. Itu kenal.</Statement>
      <p style={{ ...fs(16, 1.9, 34), color: C.dark, lineHeight: 1.45 }} className="mt-6 md:mt-12">Rasa “sudah paham” sering menipu. Baru ketahuan saat kitabnya ditutup.</p>
    </>) },
  { id: 'riset', label: 'Kata riset', tone: 'light', notes: 'Jangan dibacakan satu per satu. Intinya: dua cara paling populer ternyata paling lemah, dan dua yang paling ampuh jarang dipakai. Nama peneliti dan tahun: cek ulang ke sumbernya sebelum dikutip resmi.',
    body: () => (<>
      <Eyebrow>Sesi 1 · Kata penelitian</Eyebrow>
      <Title>Cara belajar paling populer justru paling lemah</Title>
      <Cards items={[
        ['', 'Stabilo dan baca ulang', 'Dari sepuluh teknik belajar yang ditinjau, keduanya masuk kelompok manfaat rendah.', 'Dunlosky dkk., 2013'],
        ['', 'Menguji diri', 'Kelompok yang menguji diri mengingat lebih baik sepekan kemudian daripada yang membaca ulang, padahal yang membaca ulang merasa lebih yakin.', 'Roediger & Karpicke, 2006'],
        ['', 'Dicicil berjarak', 'Tanpa diulang, ingatan turun cepat di hari-hari pertama. Mengulang saat hampir lupa membuatnya lebih awet.', 'Ebbinghaus, 1885'],
      ]}/>
    </>) },
  { id: 'lupa', label: 'Lupa itu wajar', tone: 'dark', notes: 'Kaitkan dengan pengalaman menghafal Al-Qur’an: ayat yang sempat lupa lalu diulang biasanya paling kuat. Sebut istilah “kesulitan yang diinginkan” dari Robert Bjork kalau perlu.',
    body: () => (<>
      <Eyebrow dark>Sesi 1 · Cara kerja ingatan</Eyebrow>
      <Statement dark>Lupa bukan musuh. Lupa adalah bagian dari cara menghafal.</Statement>
      <Lead dark className="mt-6 md:mt-12">Belajar yang terasa berat justru yang menempel. Kalau terasa lancar terus, bisa jadi otakmu sedang tidak bekerja.</Lead>
    </>) },
  { id: 'turats', label: 'Tradisi kita', tone: 'alt', notes: 'Ini jawaban untuk yang khawatir soal berkah: sains baru menemukan apa yang halaqah kita sudah praktikkan. AI hanya membuat mudzakarah bisa dilakukan jam dua pagi tanpa membangunkan teman sekamar. Syair ini dinisbatkan kepada Imam Syafi’i.',
    body: () => (<>
      <Eyebrow>Sesi 1 · Bukan hal baru</Eyebrow>
      <Title>Ulama kita sudah melakukannya berabad-abad</Title>
      <Rows wide items={[
        ['', 'Muraja’ah', 'Pengulangan berjarak.'],
        ['', 'Mudzakarah', 'Menguji diri dan saling menyimak.'],
        ['', 'Menulis talkhis sendiri', 'Menghasilkan dengan kata sendiri, bukan menyalin.'],
      ]}/>
      <p dir="rtl" lang="ar" style={{ fontFamily: '"Amiri", "Noto Naskh Arabic", serif', ...fs(24, 3.6, 64), color: C.goldText, lineHeight: 1.6 }} className="text-center mt-4 md:mt-8">العِلمُ صَيدٌ وَالكِتابَةُ قَيدُهُ</p>
      <p style={{ ...fs(12, 1.3, 23), color: C.muted }} className="text-center">“Ilmu itu buruan, dan tulisan adalah pengikatnya.” Dinisbatkan kepada Imam Syafi’i.</p>
    </>) },
  { id: 'peran', label: 'Peran AI yang sehat', tone: 'light', notes: 'Beri satu contoh nyata tiap peran. Pembuka jalan: kalimat Arab yang ruwet. Penguji: soal dari bab sendiri. Lawan diskusi: AI bertanya balik.',
    body: () => (<>
      <Eyebrow>Sesi 1 · Untuk apa AI dipakai</Eyebrow>
      <Title>Tiga peran AI yang sehat</Title>
      <Cards items={[
        ['01', 'Pembuka jalan', 'Menerjemahkan, menjelaskan kalimat yang ruwet, mengi’rab. Menghilangkan hambatan teknis.'],
        ['02', 'Penguji', 'Membuat soal dari materimu sendiri dan menilai jawaban tahriri-mu.'],
        ['03', 'Lawan diskusi', 'Bertanya balik dan menunjukkan bagian yang belum kamu pahami.'],
      ]}/>
    </>) },
  { id: 'rusak', label: 'Cara pakai yang merusak', tone: 'alt', notes: 'Sampaikan tanpa menghakimi. Hampir semua orang pernah melakukan ketiganya.',
    body: () => (<>
      <Eyebrow>Sesi 1 · Yang perlu dihindari</Eyebrow>
      <Title>Tiga cara pakai yang merusak</Title>
      <Cards items={[
        ['01', 'Minta jawaban jadi', 'Lalu dihafal. Otak tidak pernah bekerja, jadi tidak ada yang menempel.'],
        ['02', 'Percaya tanpa mengecek', 'AI bisa salah dan bisa mengarang rujukan. Tanpa dicek ke kitab, salahnya ikut terhafal.'],
        ['03', 'Tidak pernah mencoba dulu', 'Lima menit berpikir sendiri sebelum bertanya lebih berharga daripada satu jam dijelaskan.'],
      ]}/>
    </>) },
  { id: 'tutor', label: 'AI biasa dan AI tutor', tone: 'light', notes: 'Insight terpenting hari ini. Penelitian pada siswa yang belajar matematika di Turki (Bastani dkk., 2024). Hubungkan langsung ke mode guru di Talqeeh yang nanti dipraktikkan. Cek ulang rincian penelitiannya sebelum dikutip resmi.',
    body: () => (<>
      <Eyebrow>Sesi 1 · Satu temuan penting</Eyebrow>
      <Title>Nilai latihan bisa naik, nilai ujian bisa turun</Title>
      <div className="grid md:grid-cols-2 gap-3 md:gap-8">
        <div className="mi-rise rounded-2xl p-4 md:p-9" style={{ background: C.card, border: `2px solid ${C.line}` }}>
          <h3 style={{ ...serif, ...fs(20, 2.3, 40), color: C.dark }} className="font-semibold">AI yang memberi jawaban</h3>
          <p style={{ ...fs(14, 1.55, 27), color: C.muted, lineHeight: 1.5 }} className="mt-2 md:mt-4">Latihan dikerjakan lebih bagus. Tetapi saat ujian tanpa AI, hasilnya lebih buruk daripada yang tidak memakai AI sama sekali.</p>
        </div>
        <div className="mi-rise rounded-2xl p-4 md:p-9" style={{ background: C.dark, animationDelay: '120ms' }}>
          <h3 style={{ ...serif, ...fs(20, 2.3, 40), color: C.gold }} className="font-semibold">AI yang memberi petunjuk</h3>
          <p style={{ ...fs(14, 1.55, 27), color: C.onDark, lineHeight: 1.5 }} className="mt-2 md:mt-4">Model tutor: memberi petunjuk, bukan jawaban. Efek buruk itu tidak muncul.</p>
        </div>
      </div>
      <p style={{ ...fs(12, 1.25, 22), color: C.muted }} className="mt-3 md:mt-6">Bastani dkk., 2024, pada siswa yang belajar matematika.</p>
      <p style={{ ...fs(16, 1.8, 32), color: C.ink }} className="mt-3 md:mt-6 font-semibold">Jangan minta jawaban. Minta diuji.</p>
    </>) },
  { id: 'batas', label: 'Batas AI', tone: 'dark', notes: 'Kalau AI dan kitab berbeda, kitab yang menang. Mengecek ke kitab bukan beban tambahan; itu bagian dari belajar.',
    body: () => (<>
      <Eyebrow dark>Sesi 1 · Batasnya</Eyebrow>
      <Statement dark>AI itu khadim, bukan syaikh.</Statement>
      <Lead dark className="mt-6 md:mt-12">Ia membantumu sampai ke kitab dan ke duktur, bukan menggantikan keduanya. Kitab dan duktur tetap hakimnya.</Lead>
    </>) },
  { id: 'alur', label: 'Alur lima langkah', tone: 'light', notes: 'Ini yang dibawa pulang. Minta peserta memotret slide ini. Tekankan langkah 1 dan 3: AI belum dipakai di langkah 1, dan di langkah 3 hanya sebagai pembanding.',
    body: () => (<>
      <Eyebrow>Sesi 2 · Strategi belajar</Eyebrow>
      <Title>Satu bab, lima langkah</Title>
      <div>
        {[['1', 'Baca dulu sendiri', 'Baca sekali, tandai yang tidak paham.', 'Belum dipakai'],
          ['2', 'Pahami', 'Tanyakan hanya bagian yang ditandai.', 'Penjelas'],
          ['3', 'Rangkum sendiri', 'Tulis talkhis dengan kata sendiri, baru bandingkan.', 'Pembanding'],
          ['4', 'Uji diri', 'Kuis, flashcard, soal tahriri. Kitab ditutup.', 'Penguji'],
          ['5', 'Ulang berjarak', 'Ulang yang salah besok, lalu tiga hari lagi.', 'Pengingat']].map(([n, t, d, ai], i) => (
          <div key={n} className="mi-rise flex items-baseline gap-3 md:gap-8 py-2 md:py-3" style={{ borderTop: `2px solid ${C.line}`, animationDelay: `${i * 110}ms` }}>
            <div style={{ ...serif, ...fs(24, 3.2, 56), color: C.goldText, lineHeight: 1, width: 'clamp(22px, 3vw, 52px)' }} className="font-bold flex-shrink-0">{n}</div>
            <div className="flex-1 md:flex md:items-baseline md:gap-8">
              <h3 style={{ ...serif, ...fs(19, 2.3, 40), color: C.dark, width: 'clamp(150px, 24vw, 430px)' }} className="font-semibold flex-shrink-0">{t}</h3>
              <p style={{ ...fs(14, 1.45, 25), color: C.muted, lineHeight: 1.4 }} className="flex-1">{d}</p>
            </div>
            <div style={{ ...fs(11, 1.2, 21), color: C.onDark, background: C.dark }} className="px-2.5 md:px-4 py-1 rounded-full font-bold flex-shrink-0 whitespace-nowrap">{ai}</div>
          </div>
        ))}
      </div>
      <p style={{ ...fs(12, 1.25, 22), color: C.muted }} className="mt-3 md:mt-5">Label di kanan: peran AI di tiap langkah.</p>
    </>) },
  { id: 'tanya', label: 'Cara bertanya', tone: 'alt', notes: 'Tunjukkan beda hasil antara “jelaskan bab ini” dan permintaan yang lengkap. Kalau sempat, peragakan langsung.',
    body: () => (<>
      <Eyebrow>Sesi 2 · Cara bertanya</Eyebrow>
      <Title>Pertanyaan yang baik, jawaban yang berguna</Title>
      <Cards items={[
        ['01', 'Beri konteks', 'Sebut maddah, tingkat, dan kitabnya.'],
        ['02', 'Minta bertahap', 'Satu bagian dulu, jangan seluruh bab sekaligus.'],
        ['03', 'Minta ditanya balik', 'Supaya kamu yang berpikir, bukan hanya membaca.'],
      ]}/>
      <div className="mt-3 md:mt-7 rounded-2xl p-4 md:p-7" style={{ background: C.dark }}>
        <p style={{ ...fs(13, 1.45, 26), color: C.onDark, lineHeight: 1.5 }}>“Aku mahasiswa tingkat dua Ushuluddin, sedang belajar bab hal dalam nahwu. Jelaskan syarat-syaratnya satu per satu, lalu uji aku dengan tiga soal sebelum lanjut.”</p>
      </div>
    </>) },
  { id: 'jadwal', label: 'Jadwal menuju hari-H', tone: 'light', notes: 'Angka harinya bisa disesuaikan dengan jadwal imtihan masing-masing. Pesan utamanya: dicicil, dan berhenti menambah materi baru menjelang hari-H. Begadang merugikan dua kali: waktu menyimpan hafalan berkurang dan otak lambat saat ujian.',
    body: () => (<>
      <Eyebrow>Sesi 2 · Jadwal</Eyebrow>
      <Title>Cicil, jangan borong</Title>
      <Rows items={[
        ['H-30 sampai H-15', 'Garap bab baru', 'Satu bab sehari dengan alur lima langkah. Catat soal yang salah.'],
        ['H-14 sampai H-4', 'Latihan soal', 'Ulang yang salah, kerjakan soal tahun lalu, latih tahriri dengan waktu.'],
        ['H-3 sampai H-1', 'Berhenti menambah', 'Ulang ringkasan sendiri saja. Tidur cukup; begadang merugikan dua kali.'],
      ]}/>
      <p style={{ ...fs(16, 1.8, 32), color: C.ink }} className="mt-4 md:mt-8 font-semibold">Satu jam sehari selama sepuluh hari mengalahkan sepuluh jam dalam semalam.</p>
    </>) },
  { id: 'praktik', label: 'Praktik di Talqeeh', tone: 'dark', notes: 'Minta peserta membuka talqeeh.id dan masuk dengan Google. Panitia pendamping berkeliling membantu yang tersangkut login atau koneksi. Kalau Wi-Fi lambat: demo dari layar, peserta mengikuti dari HP dengan data sendiri.',
    body: () => (<>
      <Eyebrow dark>Sesi 3 · Praktik langsung</Eyebrow>
      <Title dark>Buka talqeeh.id, siapkan satu bab</Title>
      <div>
        {[['10 menit', 'Unggah materi', 'PDF, foto kitab, atau ketik langsung ke AI Partner.'],
          ['15 menit', 'Pahami', 'Ringkasan dan peta konsep, lalu blok satu kalimat Arab: terjemah dan i’rab dengan mode latihan.'],
          ['15 menit', 'Tutor mode guru', 'Bertanya, dan AI memberi petunjuk serta “giliranmu”, bukan jawaban jadi.'],
          ['25 menit', 'Uji diri', 'Flashcard, kuis, satu soal tahriri yang dinilai AI, lalu Arena Imtihan.'],
          ['5 menit', 'Bonus', 'Majelis Waris untuk yang sedang belajar faraidh.']].map(([m, t, d], i) => (
          <div key={t} className="mi-rise md:flex md:items-baseline gap-4 md:gap-10 py-2 md:py-3" style={{ borderTop: '2px solid #2C5446', animationDelay: `${i * 110}ms` }}>
            <div style={{ ...fs(12, 1.4, 25), color: C.gold, width: 'clamp(80px, 10vw, 170px)' }} className="font-bold flex-shrink-0">{m}</div>
            <h3 style={{ ...serif, ...fs(19, 2.3, 40), color: C.onDark, width: 'clamp(150px, 24vw, 430px)' }} className="font-semibold flex-shrink-0">{t}</h3>
            <p style={{ ...fs(14, 1.45, 25), color: C.onDarkMuted, lineHeight: 1.4 }} className="flex-1">{d}</p>
          </div>
        ))}
      </div>
    </>) },
  { id: 'simulasi', label: 'Simulasi dan evaluasi', tone: 'alt', notes: 'Simulasi tanpa melihat catatan. Setelah itu minta tiap orang menulis komitmennya di kertas atau di HP, lalu dua-tiga orang membacakan.',
    body: () => (<>
      <Eyebrow>Sesi 4 · Simulasi imtihan</Eyebrow>
      <Title>Kitab ditutup, baru ketahuan</Title>
      <Cards items={[
        ['12′', 'Simulasi', 'Kerjakan kuis dari bab yang tadi diunggah, tanpa melihat catatan.'],
        ['8′', 'Evaluasi', 'Lihat mana yang salah. Itulah bagian yang belum menempel.'],
        ['5′', 'Komitmen', 'Tulis tiga hal: bab pekan ini, jam belajarnya, dan kapan mengulang.'],
      ]}/>
      <p style={{ ...fs(16, 1.8, 32), color: C.ink }} className="mt-4 md:mt-8 font-semibold">Yang salah hari ini adalah daftar belajarmu malam ini.</p>
    </>) },
  { id: 'nasehat', label: 'Delapan nasihat', tone: 'dark', notes: 'Bacakan pelan, beri jeda. Kalau waktu sempit, cukup nomor 1, 3, 6, dan 8.',
    body: () => (<>
      <Eyebrow dark>Penutup · Bawa pulang</Eyebrow>
      <Title dark>Delapan nasihat</Title>
      <div className="grid md:grid-cols-2 gap-x-6 md:gap-x-14">
        {['Tutup kitabnya, baru tahu kamu hafal atau belum.', 'Coba dulu, baru tanya.', 'Jangan minta jawaban, minta diuji.', 'Yang salah itu harta karun.',
          'Cicil, jangan borong.', 'AI itu khadim, bukan syaikh.', 'Jaga adabnya: niat, doa, dan hormat kepada guru.', 'Mulai malam ini, satu bab.'].map((t, i) => (
          <div key={t} className="mi-rise flex items-baseline gap-3 md:gap-6 py-2 md:py-4" style={{ borderTop: '2px solid #2C5446', animationDelay: `${i * 90}ms` }}>
            <div style={{ ...serif, ...fs(20, 2.4, 42), color: C.gold, width: 'clamp(20px, 2.4vw, 42px)' }} className="font-bold flex-shrink-0">{i + 1}</div>
            <p style={{ ...fs(15, 1.6, 28), color: C.onDark, lineHeight: 1.35 }}>{t}</p>
          </div>
        ))}
      </div>
    </>) },
  { id: 'penutup', label: 'Penutup', tone: 'dark', notes: 'Tutup dengan doa dan ucapan terima kasih kepada HPIM dan panitia. Arahkan ke grup WhatsApp peserta untuk bahan dan pertanyaan lanjutan.',
    body: () => (<>
      <Eyebrow dark>Terima kasih</Eyebrow>
      <Statement dark>AI tidak membuatmu pintar. Otakmu yang dipaksa bekerja, itulah yang membuatmu pintar.</Statement>
      <Lead dark className="mt-6 md:mt-12">AI hanya membuat latihannya lebih banyak dan lebih cepat. Mulai malam ini, satu bab.</Lead>
      <p style={{ ...fs(13, 1.4, 26), color: C.gold, letterSpacing: '0.2em' }} className="mt-8 md:mt-14 font-bold">TALQEEH.ID</p>
    </>) },
];

const TONES = {
  dark: { background: `radial-gradient(ellipse at top right, ${C.dark2}, ${C.dark} 65%)` },
  light: { background: C.light },
  alt: { background: C.light2 },
  accent: { background: C.gold },
};

const MateriImtihanPage = () => {
  const total = SLIDES.length;
  const [index, setIndex] = useState(() => { try { return Math.min(total - 1, Math.max(0, Number(localStorage.getItem(MI_KEY)) || 0)); } catch { return 0; } });
  const [notes, setNotes] = useState(false);
  const [menu, setMenu] = useState(false);
  const touch = useRef(null);
  const go = useCallback((n) => setIndex(i => Math.min(total - 1, Math.max(0, typeof n === 'function' ? n(i) : n))), [total]);
  useEffect(() => { try { localStorage.setItem(MI_KEY, String(index)); } catch {} }, [index]);
  const fullscreen = () => { try { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.(); } catch {} };

  useEffect(() => {
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); go(i => i + 1); }
      else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); go(i => i - 1); }
      else if (e.key === 'Home') go(0);
      else if (e.key === 'End') go(total - 1);
      else if (e.key.toLowerCase() === 'c') setNotes(v => !v);
      else if (e.key.toLowerCase() === 'f') fullscreen();
      else if (e.key.toLowerCase() === 'g') setMenu(v => !v);
      else if (e.key === 'Escape') setMenu(false);
    };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [go, total]);

  const slide = SLIDES[index];
  const dark = slide.tone === 'dark';
  const chrome = dark ? C.onDarkMuted : C.muted;
  const btn = `px-2.5 h-8 rounded-lg text-xs font-semibold border ${dark ? 'border-white/20 hover:bg-white/10' : 'border-black/15 hover:bg-black/5'}`;

  return (
    <div className="fixed inset-0 z-[200] flex flex-col" style={{ ...TONES[slide.tone], fontFamily: '"Nunito Sans", "DM Sans", system-ui, sans-serif', transition: 'background .35s' }} data-materi-imtihan
      onTouchStart={(e) => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }}
      onTouchEnd={(e) => {
        if (!touch.current) return;
        const dx = e.changedTouches[0].clientX - touch.current.x, dy = e.changedTouches[0].clientY - touch.current.y;
        touch.current = null;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) go(i => i + (dx < 0 ? 1 : -1));
      }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=EB+Garamond:wght@400..700&family=Nunito+Sans:wght@400;600;700&family=Amiri:wght@400;700&display=swap');
        @keyframes miRise { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: none; } }
        .mi-rise { animation: miRise .55s ease-out both; }
        .mi-slide { animation: miRise .4s ease-out both; }
        @media (prefers-reduced-motion: reduce) { .mi-rise, .mi-slide { animation: none; } }
      `}</style>

      {/* Bilah atas */}
      <div className="flex items-center justify-between gap-2 px-3 md:px-6 pt-3 md:pt-4" style={{ color: chrome }}>
        <button onClick={() => navigate('/event')} className={btn} aria-label="Keluar dari slide">← Keluar</button>
        <div className="flex items-center gap-1.5">
          <button onClick={() => setMenu(true)} className={btn} data-mi-menu>Daftar slide</button>
          <button onClick={() => setNotes(v => !v)} className={btn} aria-pressed={notes} data-mi-notes>Catatan</button>
          <button onClick={fullscreen} className={`${btn} hidden md:block`}>Layar penuh</button>
        </div>
      </div>

      {/* Slide */}
      <main key={slide.id} className="mi-slide flex-1 min-h-0 overflow-y-auto" data-slide={slide.id}>
        <div className="min-h-full flex flex-col justify-center mx-auto w-full max-w-[1500px] px-5 md:px-[7vw] py-5 md:py-8">{slide.body()}</div>
      </main>

      {notes && (
        <div className="px-4 md:px-[7vw] py-3 text-sm leading-relaxed max-h-[28vh] overflow-y-auto" style={{ background: 'rgba(0,0,0,0.82)', color: '#F3EBDA' }} data-mi-notes-panel>
          <span className="font-bold" style={{ color: C.gold }}>Catatan pemateri · </span>{slide.notes}
        </div>
      )}

      {/* Bilah bawah */}
      <div className="px-3 md:px-6 pb-3 md:pb-4 pt-2" style={{ color: chrome }}>
        <div className="h-1 rounded-full overflow-hidden" style={{ background: dark ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.12)' }}>
          <div className="h-full rounded-full" style={{ width: `${((index + 1) / total) * 100}%`, background: slide.tone === 'accent' ? C.dark : C.gold, transition: 'width .3s' }}/>
        </div>
        <div className="mt-2 flex items-center justify-between gap-3">
          <button onClick={() => go(i => i - 1)} disabled={index === 0} className={`${btn} disabled:opacity-30`} data-mi-prev>← Sebelumnya</button>
          <div className="text-xs font-semibold" data-mi-count>{index + 1} / {total}<span className="hidden md:inline"> · {slide.label}</span></div>
          <button onClick={() => go(i => i + 1)} disabled={index === total - 1} className={`${btn} disabled:opacity-30`} data-mi-next>Berikutnya →</button>
        </div>
      </div>

      {menu && (
        <div className="absolute inset-0 z-10 overflow-y-auto p-4 md:p-10" style={{ background: 'rgba(8,14,11,0.96)' }} onClick={() => setMenu(false)}>
          <div className="max-w-3xl mx-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <div className="text-sm font-bold" style={{ color: C.gold }}>Daftar slide</div>
              <button onClick={() => setMenu(false)} className="px-3 h-8 rounded-lg text-xs font-semibold border border-white/20 text-white">Tutup</button>
            </div>
            <div className="grid sm:grid-cols-2 gap-2">
              {SLIDES.map((s, i) => (
                <button key={s.id} onClick={() => { go(i); setMenu(false); }} aria-current={i === index ? 'true' : undefined}
                  className="text-left rounded-xl border px-3 py-2.5 text-sm" style={{ borderColor: i === index ? C.gold : 'rgba(255,255,255,0.14)', color: '#F3EBDA', background: i === index ? 'rgba(201,168,106,0.16)' : 'transparent' }}>
                  <span className="font-bold mr-2" style={{ color: C.gold }}>{i + 1}</span>{s.label}
                </button>
              ))}
            </div>
            <p className="mt-5 text-xs" style={{ color: C.onDarkMuted }}>Pintasan: panah kiri/kanan untuk pindah, C catatan, F layar penuh, G daftar slide.</p>
          </div>
        </div>
      )}
    </div>
  );
};

Object.assign(window, { MateriImtihanPage });
