import React, { useState, useEffect, useRef, useCallback, useMemo, createContext, useContext } from 'react';
import { DeenmeCard } from '../components/DeenmeCard.jsx';
import { UnpaidCard } from '../components/unpaid-notice.jsx';
import { BuyerInviteCard } from '../components/buyer-invite.jsx';
import { t } from '../i18n.js';
import { OnboardingJendela, UpgradeOfferModal } from '../halaman.jsx';
import { IMTIHAN_MODES } from '../imtihan-modes.js';
import { readStarter } from '../starter-content.js';
/* Talqih, Personal Dashboard — Prompt 4: Maddah-First */

const getCairoGreeting = () => {
  const h = (new Date().getUTCHours() + 3) % 24;
  if (h >= 3  && h < 6)  return { text: "Marhaban, ya Syahid al-Fajr", arabic: "مَرْحَباً يَا شَاهِدَ الفَجْرِ", sub: t("Waktu yang paling mulia untuk menuntut ilmu.") };
  if (h >= 6  && h < 12) return { text: t("Selamat pagi dari Kairo"),  arabic: "صَبَاحُ الخَيْرِ",           sub: t("Semoga pagi ini penuh barakah dan faedah.") };
  if (h >= 12 && h < 15) return { text: t("Selamat siang"),            arabic: "نَهَارُكُمْ سَعِيدٌ",        sub: t("Teruskan dars dan catatanmu hari ini.") };
  if (h >= 15 && h < 18) return { text: t("Selamat sore"),             arabic: "مَسَاءُ الخَيْرِ",           sub: t("Waktu Ashar. Waktunya murajaah yang tenang.") };
  if (h >= 18 && h < 22) return { text: t("Selamat malam"),            arabic: "مَسَاءُ النُّورِ",           sub: t("Malam yang tenang di Kairo. Waktumu untuk refleksi.") };
  return                         { text: t("Selamat malam"),            arabic: "لَيْلَةٌ مُبَارَكَةٌ",      sub: t("Istirahat yang cukup adalah bagian dari belajar.") };
};


/* ============ RECENT MADDAH ROW ============ */
const RecentMaddahRow = () => {
  const activity = (typeof loadMaddahActivity !== "undefined") ? loadMaddahActivity() : {};

  const recentIds = Object.entries(activity)
    .filter(([, act]) => act.opens > 0)
    .sort((a, b) => (b[1].lastOpen || "").localeCompare(a[1].lastOpen || ""))
    .slice(0, 3)
    .map(([id]) => id);

  if (recentIds.length === 0) return null;

  const recentMaddahs = recentIds
    .map(id => (typeof getMaddahById !== "undefined") ? getMaddahById(id) : null)
    .filter(Boolean);

  if (recentMaddahs.length === 0) return null;

  return (
    <section className="pb-6">
      <div className="container-x">
        <Reveal className="mb-4 flex items-center justify-between">
          <div className="text-xs uppercase tracking-[0.2em] text-gold-400 flex items-center gap-2">
            <span className="w-5 h-px bg-gold-500/60"/>
            {t("Terakhir kamu buka")}
          </div>
        </Reveal>
        <Reveal>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {recentMaddahs.map(m => {
              const act = activity[m.id];
              return (
                <div key={m.id}
                  onClick={() => navigate("/maddah/" + m.id)}
                  className="card-glass p-3.5 md:p-4 cursor-pointer hov-lift min-w-0">
                  <div className="arabic-display text-gold-300 text-lg mb-1" style={{direction:"rtl"}}>{m.nameArabic}</div>
                  <div className="font-display text-sm font-semibold text-ink mb-1">{m.name}</div>
                  {act?.promptsCopied > 0 && (
                    <div className="text-[11px] text-emerald-300">{t("{n} prompt dipakai", { n: act.promptsCopied })}</div>
                  )}
                </div>
              );
            })}
          </div>
        </Reveal>
      </div>
    </section>
  );
};

/* ============ MADDAH HERO SECTION ============ */
const MaddahHeroSection = ({ profile }) => {
  const myMaddahs = useMemo(() => {
    const filtered = getMaddahsForProfile(profile);
    const withContent = filtered.filter(m =>
      m.prompts && Object.values(m.prompts).some(arr => arr.length > 0)
    );
    const withoutContent = filtered.filter(m =>
      !m.prompts || !Object.values(m.prompts).some(arr => arr.length > 0)
    );
    return [...withContent, ...withoutContent].slice(0, 6);
  }, [profile]);

  if (myMaddahs.length === 0) {
    return (
      <section className="pb-8">
        <div className="container-x">
          <div className="card-glass p-6 text-center">
            <p className="text-ink-muted mb-3">{t("Belum ada Maddah yang cocok dengan profilmu.")}</p>
            <button onClick={() => navigate("/maddah")} className="btn btn-ghost text-sm">
              {t("Lihat semua Maddah")}
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="pb-8">
      <div className="container-x">
        <Reveal className="mb-6 flex items-end justify-between flex-wrap gap-3">
          <div>
            <div className="text-xs uppercase tracking-[0.22em] text-gold-400 mb-3 flex items-center gap-2">
              <span className="w-6 h-px bg-gold-500/60"/>
              {t("Maddah untuk fakultas & tingkatmu")}
            </div>
            <h2 className="font-display text-3xl md:text-4xl font-semibold text-ink">
              {t("Maddah-mu")}
            </h2>
          </div>
          <button
            onClick={() => navigate("/maddah")}
            className="text-sm text-emerald-400 hover:text-emerald-300 inline-flex items-center gap-1.5 transition-colors"
          >
            {t("Semua {n} Maddah S1", { n: typeof MADDAHS !== "undefined" ? MADDAHS.length : 55 })} <Icon name="arrowRight" className="w-3.5 h-3.5"/>
          </button>
        </Reveal>

        <Reveal stagger className="grid grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
          {myMaddahs.map((m) => (
            <MaddahDashCard key={m.id} maddah={m}/>
          ))}
        </Reveal>
      </div>
    </section>
  );
};

/* ============ MADDAH CARD untuk Dashboard ============ */
const MaddahDashCard = ({ maddah }) => {
  const hasContent = maddah.prompts && Object.values(maddah.prompts).some(arr => arr.length > 0);
  const totalPrompts = hasContent
    ? Object.values(maddah.prompts).reduce((s, arr) => s + arr.length, 0)
    : 0;
  const topAI = maddah.recommendedAI?.[0];
  const topAITool = topAI ? AI_TOOLS.find(x => x.id === topAI.tool) : null;

  return (
    <div
      onClick={() => navigate("/maddah/" + maddah.id)}
      className="card-glass p-3.5 md:p-5 hov-lift cursor-pointer transition-all group relative overflow-hidden min-w-0"
    >
      <div className="absolute -top-12 -right-12 w-32 h-32 rounded-full bg-emerald-500/8 blur-2xl pointer-events-none"/>

      <div className="relative">
        <div className="flex items-start justify-between gap-2 md:gap-3 mb-2.5 md:mb-3">
          <div className="flex-1 min-w-0">
            <div
              className="arabic-display-classical text-gold-300 text-lg md:text-xl mb-1 group-hover:text-gold-200 transition-colors truncate"
              style={{direction:"rtl"}}
            >
              {maddah.nameArabic}
            </div>
            <h3 className="font-display text-sm md:text-lg font-semibold text-ink leading-snug">{maddah.name}</h3>
          </div>
          {!hasContent && (
            <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 flex-shrink-0 mt-1">
              {t("Segera")}
            </span>
          )}
        </div>

        {hasContent && topAITool && (
          <div className="flex items-center gap-2 md:gap-2.5 mb-2.5 md:mb-3 p-2 md:p-2.5 rounded-xl" style={{background:"rgba(var(--fg, 255,255,255),0.03)",border:"1px solid rgba(var(--fg, 255,255,255),0.08)"}}>
            <ToolIcon tool={topAITool} size="w-7 h-7 md:w-8 md:h-8"/>
            <div className="flex-1 min-w-0">
              <div className="hidden md:block text-[10px] text-ink-soft uppercase tracking-wider">{t("AI rekomendasi")}</div>
              <div className="text-sm text-ink font-medium truncate">{topAITool.name}</div>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between text-xs">
          {hasContent ? (
            <>
              <span className="text-gold-400 text-[11px] md:text-xs">{t("{n} prompt", { n: totalPrompts })}<span className="hidden md:inline"> template</span></span>
              <span className="inline-flex items-center gap-1 text-emerald-400 group-hover:gap-2 transition-all">
                <span className="hidden md:inline">{t("Buka")}</span> <Icon name="arrowRight" className="w-3 h-3"/>
              </span>
            </>
          ) : (
            <span className="text-ink-soft">{t("Konten segera hadir")}</span>
          )}
        </div>
      </div>
    </div>
  );
};

/* ============ SANCTUARY ROW (companion compact) ============ */
const SanctuaryRow = () => {
  return (
    <section className="pb-8">
      <div className="container-x">
        <Reveal className="mb-5">
          <div className="text-xs uppercase tracking-[0.22em] text-gold-400 mb-3 flex items-center gap-2">
            <span className="w-6 h-px bg-gold-500/60"/>
            {t("Teman belajarmu")}
          </div>
          <h2 className="font-display text-2xl md:text-3xl font-semibold text-ink">
            {t("Ditemani sepanjang belajar")}
          </h2>
        </Reveal>

        <div className="grid lg:grid-cols-2 gap-4 mb-4">
          <IntentionStrip/>
          <RhythmCard/>
        </div>
        <ReflectionCard/>
      </div>
    </section>
  );
};

/* ============ MA'HAD BADGE ============ */
const MahadBadge = ({ profile }) => {
  const level = profile?.level;
  const info  = typeof parseMahadLevel !== "undefined"
    ? parseMahadLevel(level)
    : { jenjang: "", jurusan: "" };

  if (!level) return null;

  if (level.startsWith("idad")) {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold"
        style={{background:"rgba(16,185,129,0.15)",color:"var(--a-green, #10B981)",border:"1px solid rgba(16,185,129,0.30)"}}>
        🌱 I'DADI · {info.kelas || ""}
      </span>
    );
  }
  if (level.startsWith("tsanawi")) {
    if (level.includes("adabi")) return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold"
        style={{background:"rgba(59,130,246,0.15)",color:"#3B82F6",border:"1px solid rgba(59,130,246,0.30)"}}>
        📖 TSANAWI · {info.kelas} · ADABI
      </span>
    );
    if (level.includes("ilmi")) return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold"
        style={{background:"rgba(139,92,246,0.15)",color:"#8B5CF6",border:"1px solid rgba(139,92,246,0.30)"}}>
        ⚗️ TSANAWI · {info.kelas} · ILMI
      </span>
    );
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold"
        style={{background:"rgba(59,130,246,0.15)",color:"#3B82F6",border:"1px solid rgba(59,130,246,0.30)"}}>
        📚 TSANAWI · {info.kelas}
      </span>
    );
  }
  return null;
};

/* ============ STARTER PACK CARD ============ */
const StarterPackCard = ({ profile, session }) => {
  const toast = useToast();

  const isMahad = isMahadLevel(profile?.level);

  const facultyData = (typeof FACULTIES !== "undefined")
    ? FACULTIES.find(f => f.id === profile?.faculty) : null;
  const fakultas  = facultyData?.label || profile?.faculty || "Al-Azhar";
  const jurusan   = profile?.major && facultyData?.majors
    ? facultyData.majors.find(m => m.id === profile.major)?.label : null;
  const levelData = (typeof LEVELS !== "undefined")
    ? LEVELS.find(l => l.id === profile?.level) : null;
  const tingkat   = levelData?.label || profile?.level || "";

  const namaLengkap = session?.name || "";
  const namaDefault = namaLengkap.split(" ")[0] || "Aku";

  const [customNama, setCustomNama] = React.useState(namaDefault);
  const [catatanTambahan, setCatatanTambahan] = React.useState("");
  const [expanded, setExpanded] = React.useState(false);

  const nama = customNama.trim() || namaDefault;

  const gayaLabels = {
    reading:      "lebih nyaman belajar dengan membaca teks bertahap",
    summary:      "lebih suka ringkasan terstruktur dan poin kunci",
    discussion:   "paham lewat tanya jawab dan dialog",
    practice:     "belajar paling efektif lewat latihan langsung",
    memorization: "fokus ke hafalan dengan repetisi sistematis",
    visual:       "lebih cepat paham lewat peta konsep",
  };
  const gaya = (profile?.learningStyle || [])
    .map(s => gayaLabels[s]).filter(Boolean).join(", dan ") || "kombinasi";

  const levelInstruksi = {
    mustawa: "Pakai bahasa Indonesia yang mudah. Setiap istilah Arab wajib disertai terjemah.",
    "1": "Pakai bahasa Indonesia akademik dasar. Istilah Arab boleh transliterasi natural.",
    "2": "Pakai bahasa Indonesia akademik. Sertakan terjemah untuk istilah baru.",
    "3": "Pakai bahasa Indonesia akademik. Istilah Arab teknis tanpa perlu terjemah.",
    "4": "Bahas dengan kedalaman level lanjut. Boleh rujuk kitab mutawassith.",
    "5": "Sama dengan Tingkat IV.",
    pasca: "Bahasa akademik tingkat riset. Boleh masuk jadal ulama dan sumber primer.",
  }[profile?.level] || "Pakai bahasa Indonesia akademik.";

  const buildPrompt = () => {
    if (isMahad) {
      const base = (typeof generateMahadStarterPack !== "undefined")
        ? generateMahadStarterPack(profile, { ...session, name: nama + (namaLengkap.includes(" ") ? " " + namaLengkap.split(" ").slice(1).join(" ") : "") })
        : "";
      return base + (catatanTambahan.trim() ? `\n\nINFO TAMBAHAN\n${catatanTambahan.trim()}` : "");
    }
    return `Assalamu'alaikum. Mulai sekarang bantu aku belajar materi Al-Azhar. Kenali dulu siapa aku:

PROFIL
- Namaku: ${nama}
- Panggil aku: ${nama}
- Tingkat: ${tingkat}
- Fakultas: ${fakultas}${jurusan ? ` — ${jurusan}` : ""}
- Cara belajar: aku ${gaya}
${catatanTambahan.trim() ? `\nINFO TAMBAHAN\n${catatanTambahan.trim()}\n` : ""}
CARA MEMBANTUKU
- Bahasa pengantar: Indonesia akademik
- ${levelInstruksi}
- Saat sebut ayat/hadits/kaidah: sertakan teks Arab asli dengan harakat, lalu terjemahnya
- Saat sebut istilah teknis: tulis Arab + transliterasi. Contoh: قياس (qiyas)
- Saat sebut ulama: transliterasi natural. Saat sebut kitab: nama Arab (Al-Umm, Fathul Bari)

CATATAN PENTING
- Kamu alat bantu, BUKAN pengganti guru/syaikh-ku
- Kalau tidak yakin, katakan jujur
- Jangan men-tarjih dalam masalah khilafiyah — sajikan semua pendapat

Kalau paham, jawab singkat: "Wa'alaikumussalam, siap membantu." Lalu tunggu pertanyaanku.`;
  };

  const prompt = buildPrompt();

  const handleCopy = () => {
    navigator.clipboard.writeText(prompt);
    toast.push(t("Starter Pack tersalin — paste ke AI di awal chat."));
  };

  const inputStyle = {
    background: "rgba(var(--fg, 255,255,255),0.04)",
    border: "1px solid rgba(var(--fg, 255,255,255),0.10)",
    borderRadius: 10,
    color: "var(--color-ink, #F1EDE4)",
    outline: "none",
    width: "100%",
    fontSize: 13,
    padding: "8px 12px",
    fontFamily: "inherit",
    transition: "border-color 0.15s",
  };

  return (
    <section className="pb-6">
      <div className="container-x">
        <Reveal>
          <div className="card-glass p-5 md:p-6 relative overflow-hidden">
            <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-gold-500/8 blur-3xl pointer-events-none"/>
            <div className="relative">
              {/* Header row */}
              <div className="flex flex-col md:flex-row md:items-start gap-4 mb-4">
                <div className="flex-1">
                  <div className="text-xs uppercase tracking-[0.2em] text-gold-400 mb-1.5 font-medium">
                    ✦ Starter Pack
                  </div>
                  <h3 className="font-display text-lg md:text-xl font-semibold text-ink mb-1">
                    {t("Kenalkan dirimu ke AI")}
                  </h3>
                  <p className="text-sm text-ink-muted leading-relaxed max-w-lg">
                    {t("Sesuaikan nama dan catatan di bawah — prompt otomatis terupdate.")}
                  </p>
                </div>
                <button
                  onClick={handleCopy}
                  className="btn-primary text-sm px-5 py-2.5 flex items-center gap-2 flex-shrink-0 self-start"
                >
                  <Icon name="copy" className="w-3.5 h-3.5"/>
                  {t("Salin Starter Pack")}
                </button>
              </div>

              {/* Input fields */}
              <div className="grid md:grid-cols-2 gap-3 mb-4">
                <div>
                  <label className="block text-[11px] uppercase tracking-[0.15em] text-ink-soft mb-1.5">
                    {t("Nama panggilan")}
                  </label>
                  <input
                    type="text"
                    value={customNama}
                    onChange={e => setCustomNama(e.target.value)}
                    placeholder={namaDefault}
                    style={inputStyle}
                    onFocus={e => e.target.style.borderColor = "rgba(62,207,142,0.5)"}
                    onBlur={e => e.target.style.borderColor = "rgba(var(--fg, 255,255,255),0.10)"}
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-[0.15em] text-ink-soft mb-1.5">
                    {t("Info tambahan")} <span className="normal-case text-ink-soft/60">({t("opsional")})</span>
                  </label>
                  <input
                    type="text"
                    value={catatanTambahan}
                    onChange={e => setCatatanTambahan(e.target.value)}
                    placeholder={t("cth: aku punya ujian minggu depan, fokus ke Fiqh Hanafi")}
                    style={inputStyle}
                    onFocus={e => e.target.style.borderColor = "rgba(62,207,142,0.5)"}
                    onBlur={e => e.target.style.borderColor = "rgba(var(--fg, 255,255,255),0.10)"}
                  />
                </div>
              </div>

              {/* Prompt preview */}
              <div className="rounded-xl overflow-hidden" style={{background:"rgba(var(--fg, 255,255,255),0.03)",border:"1px solid rgba(var(--fg, 255,255,255),0.08)"}}>
                <p className={`text-xs text-ink-soft font-mono leading-relaxed p-3 whitespace-pre-wrap ${expanded ? "" : "line-clamp-3"}`}>
                  {prompt}
                </p>
                <button
                  onClick={() => setExpanded(v => !v)}
                  className="w-full text-center text-[11px] text-ink-soft/60 hover:text-ink-soft py-1.5 border-t transition-colors"
                  style={{borderColor:"rgba(var(--fg, 255,255,255),0.06)"}}
                >
                  {expanded ? t("Sembunyikan ↑") : t("Lihat selengkapnya ↓")}
                </button>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
};

/* ============ DASHBOARD PAGE ============ */
/* ══════════════════════════════════════════════════════════════
   BERANDA MEMBER — pilih masuk ke Library atau AI Partner
   ══════════════════════════════════════════════════════════════ */
const HomeChoiceCard = ({ tone, arabic, title, badge, desc, points, cta, onClick }) => {
  const c = tone === "gold"
    ? { border: "rgba(201,168,106,0.28)", glow: "rgba(201,168,106,0.14)", arabic: "text-gold-300", check: "text-gold-400", btn: "btn btn-gold" }
    : { border: "rgba(62,207,142,0.32)",  glow: "rgba(62,207,142,0.16)",  arabic: "text-emerald-300", check: "text-emerald-400", btn: "btn btn-primary" };
  return (
    <button onClick={onClick}
      className="card-glass-strong p-4 md:p-8 text-left relative overflow-hidden hov-lift flex flex-col h-full w-full min-w-0"
      style={{ border: `1px solid ${c.border}` }}>
      <div className="absolute -top-20 -right-20 w-60 h-60 rounded-full blur-3xl pointer-events-none" style={{ background: c.glow }}/>
      <div className="relative flex flex-col flex-1">
        <div className="flex flex-col-reverse md:flex-row items-start md:justify-between gap-2 md:gap-3 mb-3 md:mb-5">
          <div className={`arabic-display text-xl md:text-3xl ${c.arabic}`} style={{ direction: "rtl" }}>{arabic}</div>
          {badge}
        </div>
        <h2 className="font-display text-lg md:text-3xl font-semibold text-ink mb-1.5 md:mb-2 leading-tight">{title}</h2>
        <p className="text-xs md:text-sm text-ink-muted leading-relaxed mb-4 md:mb-5 flex-1 md:flex-none">{desc}</p>
        <ul className="hidden md:block space-y-2 mb-7 flex-1">
          {points.map(p => (
            <li key={p} className="flex items-start gap-2.5 text-sm text-ink">
              <Icon name="check" className={`w-4 h-4 mt-0.5 flex-shrink-0 ${c.check}`}/>{p}
            </li>
          ))}
        </ul>
        <span className={`${c.btn} w-full py-2.5 md:py-3.5 text-xs md:text-sm font-medium justify-center pointer-events-none`}>
          {cta} <Icon name="arrowRight" className="w-4 h-4 hidden md:block"/>
        </span>
      </div>
    </button>
  );
};

const HomeBadge = ({ children, tone }) => (
  <span className={`text-[10px] md:text-[11px] font-medium px-2 md:px-2.5 py-0.5 md:py-1 rounded-full border flex-shrink-0 whitespace-nowrap ${
    tone === "emerald" ? "bg-emerald-500/12 text-emerald-300 border-emerald-500/25"
    : tone === "gold"  ? "bg-gold-500/10 text-gold-300 border-gold-500/25"
    : "bg-white/5 text-ink-muted border-white/10"}`}>
    {children}
  </span>
);

// Banner ajakan upgrade untuk akun gratis (Beranda & Library).
// Ajakan upgrade untuk akun gratis dan member trial: keduanya diarahkan ke Paket Imtihan (harga mengikuti event/penawaran).
const FreeTierBanner = ({ compact }) => {
  const { isTrial } = useAuth();
  const offer = useWelcomeOffer();
  const imtihan = imtihanBundle(useAppSettings(), offer);
  const go = () => { window.logFunnel?.('view_join', isTrial ? 'trial_banner' : 'free_banner'); navigate('/gabung?plan=imtihan'); };
  return (
    <div className={`card-glass ${compact ? 'p-4' : 'p-5'} flex items-center gap-4 flex-wrap`} style={{ border: '1px solid rgba(201,168,106,0.3)' }}>
      <span className="w-10 h-10 rounded-xl bg-gold-500/12 border border-gold-500/25 flex items-center justify-center flex-shrink-0">
        <Icon name="crown" className="w-5 h-5 text-gold-300"/>
      </span>
      <div className="flex-1 min-w-[220px]">
        <div className="text-sm text-ink font-medium">{isTrial ? t('Aksesmu masih trial (sementara)') : t('Kamu memakai akun gratis')}</div>
        <div className="text-xs text-ink-muted leading-relaxed">
          {isTrial
            ? t('Akses trial bisa berakhir dan jatah AI-nya lebih kecil. Paket Imtihan mengamankan Library selamanya + {ai} tanpa kuota bulanan.', { ai: imtihanAi() })
            : t('Terbuka: Nahwu + 1 maddah pilihan, 2 soal bank soal, dan coba AI Partner 1 materi. Paket Imtihan membuka {n} maddah selamanya + {ai}.', { n: CATALOG.maddah, ai: imtihanAi() })}
          {imtihan.promo && <span className="text-gold-300"> {t("Harga {name}: {price} (normal {normal}), sampai {end}.", { name: imtihan.promo.name, price: formatRupiah(imtihan.total), normal: formatRupiah(imtihan.promo.normal), end: imtihan.promo.endLabel })}</span>}
        </div>
      </div>
      <div className="flex flex-col items-stretch gap-1.5">
        <button onClick={go} className="btn btn-gold text-xs px-4 py-2 justify-center">{t("Ambil Paket Imtihan")} · {formatRupiah(imtihan.total)}</button>
        <button onClick={() => navigate('/gabung')} className="text-[11px] text-ink-soft hover:text-ink underline underline-offset-2">{t("Lihat semua paket")}</button>
      </div>
    </div>
  );
};

// Member yang onboarding sebelum ada pertanyaan personalisasi: tanya 3 hal singkat sekali di Beranda.
const PERSONALIZE_DISMISS_KEY = 'talqeeh_personalize_later';
const PersonalizeCard = () => {
  const { profile, saveProfile } = useAuth();
  const [answers, setAnswers] = useState({});
  const [hidden, setHidden] = useState(() => {
    try { return Date.now() - Number(localStorage.getItem(PERSONALIZE_DISMISS_KEY) || 0) < 3 * 86400000; } catch { return false; }
  });
  if (!profile?.onboarded || hidden || (profile.arabicLevel && profile.studyGoal)) return null;

  const questions = [
    { key: 'arabicLevel', title: t('Seberapa lancar kamu membaca teks Arab?'), options: ARABIC_LEVELS },
    { key: 'studyGoal',   title: t('Target utamamu semester ini?'),             options: STUDY_GOALS },
    { key: 'examWindow',  title: t('Kapan imtihan terdekatmu?'),                options: EXAM_WINDOWS },
  ];
  const step = questions.findIndex(q => !answers[q.key]);
  const q = questions[step];

  const pick = (id) => {
    const next = { ...answers, [q.key]: id };
    setAnswers(next);
    if (step === questions.length - 1) {
      saveProfile({ ...profile, ...next, examWindowAt: new Date().toISOString() });
    }
  };
  const later = () => {
    try { localStorage.setItem(PERSONALIZE_DISMISS_KEY, String(Date.now())); } catch {}
    setHidden(true);
  };

  return (
    <div className="card-glass p-5 md:p-6 max-w-5xl mb-5" style={{ border: '1px solid rgba(62,207,142,0.3)' }}>
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <div className="text-xs uppercase tracking-[0.18em] text-emerald-300 mb-1">{t("Personalisasi")} · {step + 1}/{questions.length}</div>
          <div className="font-display text-lg font-semibold text-ink">{q.title}</div>
          <div className="text-xs text-ink-muted mt-0.5">{t("Supaya ringkasan, soal, dan tutor AI menyesuaikan caramu belajar.")}</div>
        </div>
        <button onClick={later} className="text-xs text-ink-soft hover:text-ink flex-shrink-0">{t("Nanti saja")}</button>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
        {q.options.map(o => (
          <button key={o.id} onClick={() => pick(o.id)}
            className="text-left p-3 rounded-xl border border-white/10 bg-white/3 hover:border-emerald-500/40 hover:bg-emerald-500/8 transition">
            <div className="text-sm text-ink font-medium"><span className="mr-1.5">{o.emoji}</span>{t(o.label)}</div>
            {o.desc && <div className="text-[11px] text-ink-muted mt-0.5 leading-snug">{t(o.desc)}</div>}
          </button>
        ))}
      </div>
    </div>
  );
};

// Saran ritme harian dari Profil Belajar, atau ajakan mengisinya.
const PROFILE_INVITE_KEY = 'talqeeh_profil_invite_later';
/* ── Sesi hari ini ──
   Enam metode belajar (halaman Framework) dijalankan lewat fitur Talqeeh, bukan sekadar dibaca: tiap tugas membuka
   fitur yang tepat di materi pengguna sendiri (learning-methods.jsx). Centang = metodenya sudah dipakai hari ini. */
const methodName = (id) => (window.LEARNING_FRAMEWORKS || []).find(f => f.id === id)?.nameId || id;
const ROTATING_METHODS = ['feynman-technique', 'elaborative-interrogation', 'dual-coding'];

/* Daftar materi AI Partner untuk Beranda. Satu permintaan dipakai bersama kartu "Langkah berikutnya", "Sesi hari ini", dan
   penentu apa yang ditampilkan. null = belum siap; [] = belum punya materi (atau belum punya akses AI). */
const dashSets = { at: 0, promise: null };
const loadDashSets = () => {
  if (dashSets.promise && Date.now() - dashSets.at < 8000) return dashSets.promise;
  dashSets.at = Date.now();
  dashSets.promise = window.aiCall('list').then(d => (d.ok ? d.data || [] : []));
  return dashSets.promise;
};
const useDashSets = (ready, hasAi) => {
  const [sets, setSets] = useState(null);
  useEffect(() => {
    if (!ready) return;
    if (!hasAi) { setSets([]); return; }
    let alive = true;
    loadDashSets().then(d => { if (alive) setSets(d); });
    return () => { alive = false; };
  }, [ready, hasAi]);
  return ready ? sets : null;
};

/* Satu langkah berikutnya, dipilih dari keadaan pengguna, supaya Beranda tidak menuntut memilih dari banyak kartu.
   Kembali null bila pengguna sudah punya kebiasaan belajar; kartu "Sesi hari ini" yang mengambil alih. */
const NextStepCard = ({ sets }) => {
  if (sets === null) return null;
  const starter = readStarter();
  const sorted = [...sets].sort((a, b) => Date.parse(b.updated_at || b.created_at) - Date.parse(a.updated_at || a.created_at));
  const latest = sorted[0];
  const due = [...sorted].sort((a, b) => (b.cards_due || 0) - (a.cards_due || 0))[0];
  const totalDue = sorted.reduce((n, x) => n + (x.cards_due || 0), 0);
  let step = null;
  if (!sets.length && !starter.seen) {
    step = { kicker: t('Langkah berikutnya'), title: t('Rasakan Talqeeh dalam 1 menit'), sub: t('Tanpa mengunggah apa pun: baca matan contoh, lihat ringkasannya, lalu uji dirimu. Gratis.'), cta: t('Coba sekarang'), go: () => navigate('/mulai') };
  } else if (!sets.length) {
    step = { kicker: t('Langkah berikutnya'), title: t('Unggah muqarrarmu sendiri'), sub: t('Satu bab saja cukup. Foto halaman kitab, PDF, atau tempel teks, lalu jadi ringkasan, kartu, dan kuis.'), cta: t('Unggah materi'), go: () => navigate('/ai-partner'),
      alt: { label: t('Ulangi contoh 1 menit'), go: () => navigate('/mulai') } };
  } else if (totalDue > 0) {
    step = { kicker: t('Langkah berikutnya'), title: t('Ulang {n} kartu yang jatuh tempo', { n: totalDue }), sub: t('dari «{title}»', { title: due.title }), cta: t('Ulang sekarang'), go: () => window.openSetTab(due.id, 'hafalkan', 'cards') };
  } else if (sets.every(x => x.quiz_best_score == null)) {
    step = { kicker: t('Langkah berikutnya'), title: t('Uji dirimu dari materimu'), sub: t('Kerjakan kuis dari «{title}». Soal yang salah jadi bahan belajarmu.', { title: latest.title }), cta: t('Mulai kuis'), go: () => window.openSetTab(latest.id, 'uji', 'quiz') };
  }
  if (!step) return null;
  return (
    <div className="max-w-5xl mb-5 rounded-2xl p-5 md:p-6 border" style={{ background: 'linear-gradient(135deg, rgba(62,207,142,0.16), rgba(62,207,142,0.04))', borderColor: 'rgba(62,207,142,0.38)' }} data-next-step>
      <div className="text-[11px] uppercase tracking-[0.2em] text-emerald-300 mb-1.5">{step.kicker}</div>
      <div className="font-display text-xl md:text-2xl font-semibold text-ink leading-snug">{step.title}</div>
      <p className="text-sm text-ink-muted mt-1.5 leading-relaxed max-w-2xl [unicode-bidi:plaintext] text-left">{step.sub}</p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button onClick={step.go} className="btn btn-primary px-6 py-3 text-sm" data-next-cta>{step.cta} <Icon name="arrowRight" className="w-4 h-4"/></button>
        {step.alt && <button onClick={step.alt.go} className="text-xs text-ink-muted hover:text-ink underline underline-offset-2">{step.alt.label}</button>}
      </div>
    </div>
  );
};

const TodaySessionCard = ({ sets }) => {
  const { profile } = useAuth();
  const usage = window.useMethodUsage();
  const status = window.useAiStatus();
  const [busy, setBusy] = useState(null);
  const hasAi = status.tier === 'pro' || status.tier === 'trial';

  if (sets === null) return null;
  const recent = [...sets].sort((a, b) => Date.parse(b.updated_at || b.created_at) - Date.parse(a.updated_at || a.created_at));
  const latest = recent[0];
  const dueSet = [...recent].sort((a, b) => (b.cards_due || 0) - (a.cards_due || 0))[0];
  const totalDue = recent.reduce((n, s) => n + (s.cards_due || 0), 0);
  const advice = profile ? window.dailyAdvice?.(profile) : null;
  const rotating = ROTATING_METHODS[new Date().getDay() % ROTATING_METHODS.length];
  const run = (key, fn) => async () => { setBusy(key); try { await fn(); } finally { setBusy(null); } };

  const tasks = [];
  if (totalDue > 0) {
    tasks.push({ method: 'spaced-repetition', title: t('Ulang {n} kartu yang jatuh tempo', { n: Math.min(totalDue, advice?.cards || totalDue) }), sub: dueSet.title,
      action: () => window.openSetTab(dueSet.id, 'hafalkan', 'cards') });
  }
  tasks.push(latest
    ? { method: 'retrieval-practice', title: t('Uji diri: 1 permainan Talqeeh Boardgame'), sub: t('dari «{title}»', { title: latest.title }), action: () => window.launchBattleFromSet({ id: latest.id }) }
    : { method: 'retrieval-practice', title: t('Uji diri: 1 permainan Talqeeh Boardgame'), sub: t('Balaghah, Nahwu, atau Ushul Fiqh — gratis'), action: () => navigate('/battle') });
  tasks.push(recent.length >= 2
    ? { method: 'interleaving', title: t('Arena campuran'), sub: recent.slice(0, 3).map(s => s.title).join(' · '), action: () => window.launchMixedArena(recent.slice(0, 3)) }
    : { method: 'interleaving', title: t('Selang-seling: coba dunia Arena yang lain'), sub: t('Pindah maddah membuat ingatan lebih tahan lama'), action: () => navigate('/battle') });
  if (latest) {
    const copy = {
      'feynman-technique': [t('Jelaskan ulang satu kaidah ke tutor'), t('Tutor menilai penjelasanmu sendiri')],
      'elaborative-interrogation': [t('Jawab 3 pertanyaan "mengapa" dari tutor'), t('Paham alasan kaidah, bukan hafal saja')],
      'dual-coding': [t('Baca peta konsep taqsimat'), t('Teks + skema lebih kuat diingat')],
    }[rotating];
    tasks.push({ method: rotating, title: copy[0], sub: `${copy[1]} · «${latest.title}»`, action: () => window.practiceMethod(rotating, recent) });
  } else {
    tasks.push({ method: null, title: hasAi ? t('Unggah materi kuliahmu') : t('Belajar dari muqarrarmu sendiri'),
      sub: t('Flashcard berjadwal, tutor, peta konsep & Arena dari materimu'), action: () => navigate(hasAi ? '/ai-partner' : '/gabung?plan=imtihan') });
  }

  const doneCount = tasks.filter(task => task.method && usage.today.includes(task.method)).length;
  return (
    <div className="card-glass p-4 sm:p-5 max-w-5xl mb-5 min-w-0" style={{ border: '1px solid rgba(62,207,142,0.28)' }}>
      <div className="flex items-start justify-between gap-3 mb-4 flex-wrap">
        <div>
          <div className="text-xs uppercase tracking-[0.18em] text-gold-400">{t("Sesi hari ini")}</div>
          <div className="text-sm text-ink-muted mt-1">
            {t("Disusun dari metode belajar berbasis riset")}{advice ? ' · ' + t('±{count} × {minutes} menit, istirahat {rest} menit', advice) : ''}.
          </div>
        </div>
        <span className="text-xs px-3 py-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-200">{t("{done}/{total} selesai", { done: doneCount, total: tasks.filter(task => task.method).length })}</span>
      </div>
      {/* minmax(0,1fr) + min-w-0: subjudul panjang (judul materi Arab) tetap terpotong "…", tidak melebarkan kartu di HP */}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-2">
        {tasks.map((task, i) => {
          const done = task.method && usage.today.includes(task.method);
          return (
            <div key={i} className={`min-w-0 flex items-center gap-3 rounded-xl border px-3 py-3 ${done ? 'border-emerald-500/25 bg-emerald-500/5' : 'border-white/10 bg-white/[0.03]'}`}>
              <span className={`w-6 h-6 rounded-full flex-shrink-0 flex items-center justify-center border ${done ? 'bg-emerald-500 border-emerald-400' : 'border-white/20'}`}>
                {done ? <Icon name="check" className="w-3.5 h-3.5" style={{ stroke: '#000' }}/> : <span className="text-[11px] text-ink-soft">{i + 1}</span>}
              </span>
              <div className="flex-1 min-w-0">
                <div className={`text-sm ${done ? 'text-ink-muted line-through' : 'text-ink'}`}>{task.title}</div>
                <div className="text-xs text-ink-soft truncate [unicode-bidi:plaintext] text-left" title={task.sub}>{task.sub}</div>
                {task.method && (
                  <button onClick={() => navigate(`/framework/${task.method}`)} className="text-[11px] text-emerald-300/90 hover:text-emerald-200 mt-0.5">
                    {methodName(task.method)} · {t("kenapa?")}
                  </button>
                )}
              </div>
              <button onClick={run(i, task.action)} disabled={busy !== null}
                className={`btn ${done ? 'btn-ghost' : 'btn-primary'} text-xs px-3.5 py-2 flex-shrink-0 disabled:opacity-60`}>
                {busy === i ? t('Membuka…') : done ? t('Lagi') : t('Mulai')}
              </button>
            </div>
          );
        })}
      </div>
      <div className="mt-4 pt-3 border-t border-white/8 flex items-center gap-3 flex-wrap">
        <span className="text-xs text-ink-muted">{t("Minggu ini:")} <span className="text-ink">{t("{n}/6 metode", { n: usage.week.length })}</span></span>
        <div className="flex gap-1.5 flex-wrap">
          {(window.METHOD_IDS || []).map(id => (
            <button key={id} onClick={() => navigate(`/framework/${id}`)} title={methodName(id)}
              className={`text-[10.5px] px-2 py-0.5 rounded-full border ${usage.week.includes(id) ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200' : 'border-white/10 text-ink-soft'}`}>
              {methodName(id)}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

const DailyAdviceCard = () => {
  const { profile } = useAuth();
  const [hidden, setHidden] = useState(() => {
    try { return Date.now() - Number(localStorage.getItem(PROFILE_INVITE_KEY) || 0) < 7 * 86400000; } catch { return false; }
  });
  if (!profile?.onboarded || !profile.arabicLevel) return null; // tunggu kartu personalisasi selesai dulu
  const advice = dailyAdvice(profile);

  if (!advice) {
    if (hidden) return null;
    return (
      <div className="card-glass p-5 max-w-5xl mb-5 flex items-center gap-4 flex-wrap" style={{ border: '1px solid rgba(62,207,142,0.3)' }}>
        <span className="w-10 h-10 rounded-xl bg-emerald-500/12 border border-emerald-500/25 flex items-center justify-center flex-shrink-0">
          <Icon name="target" className="w-5 h-5 text-emerald-300"/>
        </span>
        <div className="flex-1 min-w-[220px]">
          <div className="text-sm text-ink font-medium">{t("Kenali cara belajarmu · 3 menit")}</div>
          <div className="text-xs text-ink-muted leading-relaxed">{t("16 pernyataan singkat → profil 8 dimensi. AI Partner, prompt Library, dan saran harianmu ikut menyesuaikan.")}</div>
        </div>
        <div className="flex gap-2">
          <button onClick={() => { try { localStorage.setItem(PROFILE_INVITE_KEY, String(Date.now())); } catch {} setHidden(true); }}
            className="text-xs text-ink-soft hover:text-ink px-2">{t("Nanti")}</button>
          <button onClick={() => navigate('/profil-belajar')} className="btn btn-primary text-xs px-4 py-2">{t("Mulai")}</button>
        </div>
      </div>
    );
  }

  return (
    <div className="card-glass p-5 max-w-5xl mb-5">
      <div className="flex items-center justify-between gap-3 mb-3 flex-wrap">
        <div className="text-xs uppercase tracking-[0.18em] text-gold-400">{t("Saran belajar hari ini")}</div>
        <button onClick={() => navigate('/profil-belajar')} className="text-xs text-emerald-300 hover:text-emerald-200 underline underline-offset-2">{t("Lihat profil belajarku")}</button>
      </div>
      <div className="flex flex-wrap gap-2 mb-3">
        <span className="text-xs px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-ink">⏱️ {t("{count} × {minutes} menit", advice)}</span>
        <span className="text-xs px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-ink">☕ {t("istirahat {rest} menit", advice)}</span>
        <span className="text-xs px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-ink">🗂️ {t("{cards} flashcard", advice)}</span>
      </div>
      <ul className="space-y-1 text-sm text-ink-muted">{advice.tips.map(tip => <li key={tip}>• {t(tip)}</li>)}</ul>
    </div>
  );
};

// Pengguna baru langsung masuk dashboard; onboarding singkat muncul sebagai jendela di atasnya.
const DashboardOnboarding = ({ name }) => (
  <div className="page-enter">
    <section className="relative pt-10 md:pt-16 pb-16 overflow-x-clip">
      <GlowBlob color="rgba(62,207,142,0.20)" size={600} top={-200} right={-100}/>
      <div className="container-x relative">
        <div className="text-xs uppercase tracking-[0.2em] text-gold-400 mb-3">{t("Beranda")}</div>
        <h1 className="font-display text-4xl md:text-6xl font-semibold text-ink leading-tight">{t("Ahlan, {name}.", { name })}</h1>
        <p className="text-ink-muted mt-3 max-w-xl">{t("Dashboard-mu sedang disiapkan sesuai tingkat dan fakultasmu.")}</p>
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 mt-8 opacity-50">
          {[0, 1, 2].map(i => <div key={i} className="card-glass p-5 h-28"/>)}
        </div>
      </div>
    </section>
    <OnboardingJendela overlay/>
  </div>
);

const DashboardHomePage = () => {
  const { session, profile, isFree, canUpgrade } = useAuth();
  const aiStatus = window.useAiStatus();
  const dashList = useDashSets(!aiStatus.loading, aiStatus.tier === 'pro' || aiStatus.tier === 'trial');
  // Pengguna baru (belum punya materi): satu langkah saja, bukan beberapa kartu sesi dan saran harian.
  const isNewbie = dashList !== null && dashList.length === 0;
  const [aiAccess, setAiAccess] = useState("checking");
  const [showOffer, setShowOffer] = useState(() => !!window.readUpgradeOffer?.());

  useEffect(() => {
    if (!session) { navigate("/"); return; }
    if (!profile?.onboarded) return;
    markPresenceToday();
    setShowOffer(!!window.readUpgradeOffer?.());
  }, [session, profile]);

  useEffect(() => {
    if (!session) return;
    let alive = true;
    window.checkAiSubscription?.().then(r => {
      if (!alive) return;
      setAiAccess(r.active ? "active" : r.tier === "trial" ? (r.trial?.used ? "trial_used" : "trial") : "inactive");
    });
    return () => { alive = false; };
  }, [session]);

  if (!session) return null;
  if (!profile?.onboarded) return <DashboardOnboarding name={session.name.split(" ")[0]}/>;

  const firstName = session.name.split(" ")[0];
  const myMaddahCount = (typeof getMaddahsForProfile !== "undefined") ? getMaddahsForProfile(profile).length : 0;
  const aiActive = aiAccess === "active";

  return (
    <div className="page-enter">
      {showOffer && isFree && <UpgradeOfferModal onClose={() => setShowOffer(false)}/>}
      {window.WorkshopBanner && <window.WorkshopBanner/>}
      <section className="relative pt-6 md:pt-16 pb-16 overflow-x-clip">
        <div className="hero-light-beam"/>
        <GlowBlob color="rgba(62,207,142,0.20)" size={600} top={-200} right={-100}/>
        <GlowBlob color="rgba(201,168,106,0.10)" size={400} top={120} left={-150}/>

        <div className="container-x relative">
          <Reveal className="mb-8 md:mb-12">
            <div className="arabic-classic text-gold-300 text-xl md:text-2xl mb-2" style={{ direction: "rtl", width: "fit-content" }}>
              السلام عليكم
            </div>
            <h1 className="font-display text-3xl md:text-5xl font-semibold text-ink leading-tight mb-3">
              Assalamu'alaikum, <span className="gradient-text-anim">{firstName}</span> <span className="text-gold-300">🌙</span>
            </h1>
            <p className="text-base md:text-lg text-ink-muted">{t("Mau belajar pakai apa hari ini?")}</p>
          </Reveal>

          <UnpaidCard className="max-w-5xl mb-5"/>
          <NextStepCard sets={dashList}/>
          {canUpgrade && <div className="max-w-5xl mb-5"><FreeTierBanner/></div>}
          <BuyerInviteCard className="max-w-5xl mb-5"/>
          <PersonalizeCard/>
          {!isNewbie && <TodaySessionCard sets={dashList}/>}
          {!isNewbie && <DailyAdviceCard/>}

          <div className="grid grid-cols-2 gap-3 md:gap-5 max-w-5xl">
            <Reveal>
              <HomeChoiceCard
                tone="gold"
                arabic="المكتبة"
                title="Library"
                badge={isFree ? <HomeBadge>{t("Gratis · terbatas")}</HomeBadge> : <HomeBadge tone="gold">{t("Aktif · selamanya")}</HomeBadge>}
                desc={t("Prompt siap pakai untuk tiap maddah — salin, lalu tempel ke AI favoritmu.")}
                points={[
                  myMaddahCount ? t('{n} maddah sesuai fakultas & tingkatmu', { n: myMaddahCount }) : t('{n} maddah Al-Azhar', { n: CATALOG.maddah }),
                  t("Bank soal imtihan & Siap Imtihan"),
                  t("Muqaranah, Kurasah, dan Learning Path"),
                ]}
                cta={t("Masuk Library")}
                onClick={() => navigate("/library")}
              />
            </Reveal>
            <Reveal>
              <HomeChoiceCard
                tone="emerald"
                arabic="رفيق الدراسة"
                title={t("AI Partner Belajar")}
                badge={aiAccess === "checking" ? <HomeBadge>{t("Memeriksa…")}</HomeBadge>
                  : aiActive ? <HomeBadge tone="emerald">{t("Aktif")}</HomeBadge>
                  : aiAccess === "trial" ? <HomeBadge tone="gold">{t("Coba gratis")}</HomeBadge>
                  : aiAccess === "trial_used" ? <HomeBadge>{t("Uji coba terpakai")}</HomeBadge>
                  : <HomeBadge>{t("Belum berlangganan")}</HomeBadge>}
                desc={t("Unggah diktat, slide, foto kitab, atau rekaman kuliah — Talqeeh mengolahnya jadi bahan belajar.")}
                points={[
                  t("Ringkasan gaya kitab & peta konsep"),
                  t("Terjemah & i'rab, mufradat, flashcard"),
                  t("Kuis, latihan tahriri, simulasi syafawi"),
                ]}
                cta={aiActive || aiAccess === "checking" ? t("Buka AI Partner")
                  : aiAccess === "trial" ? t("Coba gratis 1 materi")
                  : t("Lihat & berlangganan")}
                onClick={() => navigate("/ai-partner")}
              />
            </Reveal>
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            <button onClick={() => navigate("/bank-soal")} className="btn btn-ghost text-xs inline-flex items-center gap-1.5" data-bank-soal>
              <Icon name="clipboard" className="w-3.5 h-3.5"/> {t("Bank Soal Imtihan")}
            </button>
            <button onClick={() => navigate("/statistik")} className="btn btn-ghost text-xs inline-flex items-center gap-1.5">
              <Icon name="target" className="w-3.5 h-3.5"/> {t("Statistik Belajarku")}
            </button>
            <button onClick={() => navigate("/onboarding?edit=1")} className="btn btn-ghost text-xs inline-flex items-center gap-1.5">
              <Icon name="pen" className="w-3.5 h-3.5"/> {t("Ubah Profil")}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};

/* ══════════════════════════════════════════════════════════════
   LIBRARY — isi dashboard belajar berbasis prompt
   ══════════════════════════════════════════════════════════════ */
const LibraryPage = () => {
  const { session, profile, progress, clearProfile, isFree, canUpgrade } = useAuth();

  const recs = useMemo(() => profile ? recommend(profile) : [], [profile]);
  const stage = useMemo(() => computeStage(), [progress]);

  useEffect(() => {
    if (!session) { navigate("/"); return; }
    if (!profile?.onboarded) { navigate("/onboarding"); return; }
    markPresenceToday();
  }, [session, profile]);

  if (!session || !profile?.onboarded) return null;

  const firstName = session.name.split(" ")[0];
  const topRec = recs[0];
  const greeting = getCairoGreeting();

  // Statistik dinamis
  const totalS1 = (typeof MADDAHS !== "undefined") ? MADDAHS.length : 55;
  const totalPrompts = (typeof MADDAHS !== "undefined")
    ? MADDAHS.reduce((a, m) => a + Object.values(m.prompts || {}).reduce((b, arr) => b + arr.length, 0), 0)
    + ((typeof MAHAD_MADDAHS !== "undefined")
        ? MAHAD_MADDAHS.reduce((a, m) => a + Object.values(m.prompts || {}).reduce((b, arr) => b + arr.length, 0), 0)
        : 0)
    : 1055;
  const promptDisplay = Math.floor(totalPrompts / 100) * 100 + "+";

  // Faculty / Major / Level labels — backward-compat
  const facultyData = (typeof FACULTIES !== "undefined")
    ? FACULTIES.find(f => f.id === profile.faculty)
    : null;
  const facultyLabel = facultyData?.label
    || (typeof FAKULTAS_LABEL !== "undefined" ? FAKULTAS_LABEL[profile.faculty] : null)
    || (typeof FIELDS !== "undefined" ? FIELDS.find(f => f.id === profile.field)?.label : null)
    || "Al-Azhar";
  const majorLabel = profile.major && facultyData?.majors
    ? facultyData.majors.find(m => m.id === profile.major)?.label
    : null;
  const levelLabel = (typeof LEVELS !== "undefined" && profile.level)
    ? (LEVELS.find(l => l.id === profile.level)?.short || LEVELS.find(l => l.id === profile.level)?.label || null)
    : null;
  const isDL = profile.level === "mustawa";
  const DL_MUSTAWA_LABELS = {
    mubtadi_1: "Mubtadi' 1", mubtadi_2: "Mubtadi' 2",
    mutawassith_1: "Mutawassith 1", mutawassith_2: "Mutawassith 2",
    mutaqaddim_1: "Mutaqaddim 1", mutaqaddim_2: "Mutaqaddim 2",
    mutamayyiz: "Mutamayyiz",
  };
  const dlMustawaLabel = isDL && profile.dlMustawa ? DL_MUSTAWA_LABELS[profile.dlMustawa] || profile.dlMustawa : null;

  return (
    <div className="page-enter">

      {/* 1. GREETING (ringkas) */}
      <section className="relative pt-4 md:pt-16 pb-6 md:pb-8 overflow-hidden">
        {/* Fade only the decorative layer, so the section edge never cuts the glow. */}
        <div aria-hidden="true" className="dashboard-greeting-glow">
          <div className="hero-light-beam"/>
          <GlowBlob color="rgba(62,207,142,0.22)" size={600} top={-200} right={-100}/>
          <GlowBlob color="rgba(201,168,106,0.10)" size={400} top={100} left={-150}/>
        </div>

        <div className="container-x relative">
          <Reveal>
            {/* ── MOBILE ── */}
            <div className="md:hidden" style={{paddingTop:"8px"}}>
              <div
                className="arabic-classic text-gold-300 mb-2"
                style={{display:"block",textAlign:"left",direction:"rtl",width:"fit-content",fontSize:"clamp(18px,5vw,24px)"}}
              >
                السلام عليكم
              </div>
              <h1 className="font-display text-ink leading-tight mb-3"
                style={{fontSize:"32px",fontWeight:700}}>
                Assalamu'alaikum,<br/>
                <span className="gradient-text-anim">{firstName}</span>{" "}
                <span className="text-gold-300">🌙</span>
              </h1>
              <div style={{height:"1px",background:"rgba(var(--fg, 255,255,255),0.1)",marginBottom:"12px"}}/>
              <div className="flex flex-wrap gap-2">
                {isMahadLevel(profile.level) ? (
                  <MahadBadge profile={profile}/>
                ) : isDL ? (
                  <>
                    <span style={{background:"rgba(62,207,142,0.12)",border:"1px solid rgba(62,207,142,0.25)",borderRadius:"20px",padding:"4px 12px",fontSize:"12px",display:"inline-flex",color:"rgba(62,207,142,0.9)"}}>
                      Darul Lughah
                    </span>
                    {dlMustawaLabel && (
                      <span style={{background:"rgba(var(--fg, 255,255,255),0.08)",border:"1px solid rgba(var(--fg, 255,255,255),0.12)",borderRadius:"20px",padding:"4px 12px",fontSize:"12px",display:"inline-flex",color:"rgba(245,240,255,0.7)"}}>
                        Mustawa {dlMustawaLabel}
                      </span>
                    )}
                  </>
                ) : (
                  <>
                    {facultyLabel && (
                      <span style={{background:"rgba(var(--fg, 255,255,255),0.08)",border:"1px solid rgba(var(--fg, 255,255,255),0.12)",borderRadius:"20px",padding:"4px 12px",fontSize:"12px",display:"inline-flex",color:"rgba(245,240,255,0.7)"}}>
                        {facultyLabel}
                      </span>
                    )}
                    {majorLabel && (
                      <span style={{background:"rgba(var(--fg, 255,255,255),0.08)",border:"1px solid rgba(var(--fg, 255,255,255),0.12)",borderRadius:"20px",padding:"4px 12px",fontSize:"12px",display:"inline-flex",color:"rgba(245,240,255,0.7)"}}>
                        {majorLabel}
                      </span>
                    )}
                    {levelLabel && (
                      <span style={{background:"rgba(var(--fg, 255,255,255),0.08)",border:"1px solid rgba(var(--fg, 255,255,255),0.12)",borderRadius:"20px",padding:"4px 12px",fontSize:"12px",display:"inline-flex",color:"rgba(245,240,255,0.7)"}}>
                        {levelLabel}
                      </span>
                    )}
                  </>
                )}
              </div>
              <p style={{fontSize:"14px",color:"rgba(var(--fg, 255,255,255),0.5)",fontStyle:"italic",marginTop:"12px"}}>
                {t("Talqeeh siap menemani belajarmu hari ini.")}
              </p>
            </div>
            {/* ── DESKTOP ── */}
            <div className="hidden md:block">
              <div className="arabic-classic text-2xl text-gold-300 mb-3" style={{display:"block",textAlign:"left",direction:"rtl",width:"fit-content"}}>
                السلام عليكم
              </div>
              <h1 className="font-display text-4xl md:text-5xl lg:text-[68px] font-semibold text-ink leading-[1.0] tracking-tightest">
                Assalamu'alaikum,{" "}
                <span className="gradient-text-anim">{firstName}</span>{" "}
                <span className="text-gold-300">🌙</span>
              </h1>
              {isMahadLevel(profile.level) ? (
                <div className="mt-5 flex items-center gap-3">
                  <MahadBadge profile={profile}/>
                  <span className="text-ink-muted text-lg">
                    Ma'had Al-Azhar · {t("Talqeeh siap menemani belajarmu hari ini.")}
                  </span>
                </div>
              ) : isDL ? (
                <p className="mt-5 text-ink-muted text-lg max-w-2xl leading-relaxed">
                  <span className="text-ink font-medium">Darul Lughah</span>
                  {dlMustawaLabel ? <> · <span className="text-ink font-medium">Mustawa {dlMustawaLabel}</span></> : null}
                  {". "}
                  {t("Talqeeh siap menemani belajarmu hari ini.")}
                </p>
              ) : (
                <p className="mt-5 text-ink-muted text-lg max-w-2xl leading-relaxed">
                  <span className="text-ink font-medium">{facultyLabel}</span>
                  {majorLabel ? <> · <span className="text-ink font-medium">{majorLabel}</span></> : null}
                  {levelLabel ? <> · <span className="text-ink font-medium">{levelLabel}</span></> : null}
                  {". "}
                  {t("Talqeeh siap menemani belajarmu hari ini.")}
                </p>
              )}
            </div>
          </Reveal>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              onClick={() => navigate("/dashboard")}
              className="btn btn-ghost text-xs inline-flex items-center gap-1.5">
              <Icon name="arrowLeft" className="w-3.5 h-3.5"/> {t("Beranda")}
            </button>
            <button
              onClick={() => navigate("/onboarding?edit=1")}
              className="btn btn-ghost text-xs inline-flex items-center gap-1.5">
              <Icon name="pen" className="w-3.5 h-3.5"/> {t("Ubah Profil")}
            </button>
          </div>
        </div>
        {/* Smooth fade ke section berikutnya — mobile only */}
        <div className="md:hidden absolute bottom-0 left-0 right-0 h-20 pointer-events-none"
          style={{background: "linear-gradient(to bottom, transparent, #0A0514)"}}
        />
      </section>

      {canUpgrade && <div className="container-x mb-6"><FreeTierBanner compact/></div>}

      {/* 1b. MODE IMTIHAN: tugas hari ini / ajakan mengaktifkan */}
      {window.ImtihanModeCard && <window.ImtihanModeCard/>}

      {/* 2. STARTER PACK */}
      <StarterPackCard profile={profile} session={session}/>

      {/* 2c. HADIAH DEENME — muncul hanya jika member ada di DB Deenme */}
      <div className="container-x" style={{ marginBottom: 0 }}>
        <DeenmeCard />
      </div>

      {/* 2b. RECENT MADDAH */}
      <RecentMaddahRow/>

      {/* 2d. S2 MADDAH CARD — hanya muncul untuk user S2 */}
      {(profile?.level === "s2_kuliyyat" || profile?.level === "s2_dirasat") && (
        <section className="pb-6">
          <div className="container-x">
            <Reveal>
              <div className="card-glass-strong p-5 md:p-6 relative overflow-hidden cursor-pointer hov-lift"
                onClick={() => navigate("/s2-maddah")}>
                <div className="absolute -top-12 -right-12 w-40 h-40 rounded-full bg-gold-500/8 blur-3xl pointer-events-none"/>
                <div className="relative flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="arabic-display text-gold-300 text-lg" style={{direction:"rtl"}}>
                        دراسات عليا
                      </div>
                      <span className="text-[10px] bg-gold-500/15 text-gold-300 px-2 py-0.5 rounded border border-gold-500/20">
                        {profile.level === "s2_kuliyyat" ? "Kuliyyat Ulum" : "Dirasat Ulya"}
                      </span>
                    </div>
                    <h3 className="font-display text-lg font-semibold text-ink mb-1">
                      {t("Maddah S2-mu")}
                    </h3>
                    <p className="text-sm text-ink-muted leading-relaxed">
                      {(profile.s2Maddah || []).length > 0
                        ? t('{n} maddah · Prompt riset + risalah tersedia', { n: profile.s2Maddah.length })
                        : t("Tambahkan maddah yang sedang kamu ambil")
                      }
                    </p>
                    {(profile.s2Maddah || []).slice(0, 3).map(m => (
                      <div key={m.id} className="text-xs text-ink-soft mt-1 flex items-center gap-1.5">
                        <span className="w-1 h-1 rounded-full bg-emerald-400 flex-shrink-0"/>
                        {m.nama}
                      </div>
                    ))}
                  </div>
                  <Icon name="arrowRight" className="w-5 h-5 text-ink-soft flex-shrink-0 mt-1"/>
                </div>
              </div>
            </Reveal>
          </div>
        </section>
      )}

      {/* 2d. MA'HAD CARD — hanya untuk user Ma'had */}
      {isMahadLevel(profile?.level) && (
        <section className="pb-6">
          <div className="container-x">
            <Reveal>
              <div className="card-glass-strong p-5 md:p-6 relative overflow-hidden cursor-pointer hov-lift"
                onClick={() => navigate("/mahad-maddah")}>
                <div className="absolute -top-12 -right-12 w-40 h-40 rounded-full bg-emerald-500/8 blur-3xl pointer-events-none"/>
                <div className="relative flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="arabic-classic text-gold-300 text-lg" style={{direction:"rtl"}}>
                        مَعْهَدٌ أَزْهَرِيٌّ
                      </div>
                      <span className="text-[10px] px-2 py-0.5 rounded border text-emerald-300 border-emerald-500/25"
                        style={{background:"rgba(62,207,142,0.10)"}}>
                        {isIdadLevel(profile.level) ? "I'dadi" : "Tsanawi"}
                      </span>
                    </div>
                    <h3 className="font-display text-lg font-semibold text-ink mb-1">
                      {t("Maddah Ma'had-mu")}
                    </h3>
                    <p className="text-sm text-ink-muted leading-relaxed">
                      {(typeof getMahadMaddahByJenjang !== "undefined")
                        ? t('{n} maddah tersedia', { n: getMahadMaddahByJenjang(profile.level).length })
                        : t("Maddah tersedia")
                      }
                      {" "}— {t("agama + umum")}
                    </p>
                  </div>
                  <Icon name="arrowRight" className="w-5 h-5 text-ink-soft flex-shrink-0 mt-1"/>
                </div>
              </div>
            </Reveal>
          </div>
        </section>
      )}

      {/* 9. AKSI CEPAT */}
      <section className="pb-20">
        <div className="container-x">
          <Reveal className="mb-6">
            <div className="text-xs uppercase tracking-[0.22em] text-gold-400 mb-3 flex items-center gap-2">
              <span className="w-6 h-px bg-gold-500/60"/>{t("Aksi cepat")}
            </div>
            <h2 className="font-display text-2xl md:text-3xl font-semibold text-ink">{t("Aksi cepat")}</h2>
          </Reveal>
          <Reveal stagger className="flex flex-col gap-3">

            {/* ── Card Submit Soal — FULL WIDTH, posisi paling atas ── */}
            <a
              href="#/submit-soal"
              onClick={(e) => { e.preventDefault(); navigate('/submit-soal'); }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 20,
                padding: '20px 24px',
                borderRadius: 18,
                border: '1.5px solid rgba(62,207,142,0.7)',
                background: 'rgba(62,207,142,0.06)',
                boxShadow: '0 0 24px rgba(62,207,142,0.18), 0 0 48px rgba(62,207,142,0.06)',
                textDecoration: 'none',
                position: 'relative',
                overflow: 'hidden',
                cursor: 'pointer',
              }}
            >
              {/* Glow background */}
              <div style={{
                position: 'absolute', inset: 0,
                background: 'radial-gradient(circle at left center, rgba(62,207,142,0.12) 0%, transparent 65%)',
                pointerEvents: 'none',
              }}/>

              {/* Badge EVENT + REWARD */}
              <div style={{
                position: 'absolute', top: 14, right: 16,
                display: 'flex', gap: 6,
              }}>
                <span style={{
                  fontSize: 10, fontWeight: 800,
                  background: 'rgba(62,207,142,0.9)',
                  color: '#000',
                  padding: '3px 10px',
                  borderRadius: 99,
                  letterSpacing: 1,
                }}>EVENT</span>
                <span style={{
                  fontSize: 10, fontWeight: 800,
                  background: 'rgba(255,200,50,0.2)',
                  color: 'var(--a-amber, #ffc832)',
                  padding: '3px 10px',
                  borderRadius: 99,
                  border: '1px solid rgba(255,200,50,0.3)',
                  letterSpacing: 1,
                }}>REWARD</span>
              </div>

              {/* Icon */}
              <div style={{
                width: 52, height: 52, borderRadius: 16, flexShrink: 0,
                background: 'rgba(62,207,142,0.15)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                position: 'relative',
              }}>
                <Icon name="upload" className="w-6 h-6" style={{ color: 'var(--a-green, #3ecf8e)' }}/>
              </div>

              {/* Text */}
              <div style={{ flex: 1, position: 'relative' }}>
                <div className="font-display" style={{
                  fontSize: 18, fontWeight: 800, color: 'var(--t-1, #fff)', marginBottom: 4,
                }}>
                  {t("Submit Soal Imtihan → Dapat Reward!")}
                </div>
                <div style={{ fontSize: 13, color: 'var(--t-2, #aaa)', lineHeight: 1.5 }}>
                  {t("Submit semua maddah di satu fashl, dapat")} <strong style={{ color: 'var(--a-green, #3ecf8e)' }}>{t("voucher makan siang")}</strong> {t("Rp 25.000. Dua fashl, Rp 50.000.")}
                </div>
              </div>

              {/* Arrow */}
              <div style={{
                fontSize: 20, color: 'var(--a-green, #3ecf8e)', flexShrink: 0,
                position: 'relative',
              }}>→</div>
            </a>

            {/* ── Grid 3 kolom — fitur lainnya ── */}
            <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-2 md:gap-3">
              <QuickAction icon="gamepad"  title="Talqeeh Boardgame" desc={t("Jawab soal imtihan sambil keliling Mesir")}        to="/battle"          color="gold"/>
              <QuickAction icon="layers"   title={t("Semua Maddah")}  desc={t("{n} maddah S1 · {prompts} prompt template", { n: totalS1, prompts: promptDisplay })} to="/maddah"          color="violet"/>
              <QuickAction icon="target"   title="Siap Imtihan"  desc={t("6 mode persiapan ujian gaya Azhari")}                        to="/siap-imtihan"    color="gold"/>
              <QuickAction icon="scale"    title="Muqaranah"     desc={t("Banding qoul ulama 4 madzhab")}                              to="/paths/muqaranah" color="violet"/>
              <QuickAction icon="notebook" title="Kurasah"       desc={t("Catatan & ta'liq belajarmu")}                               to="/kurasah"         color="gold"/>
              <QuickAction icon="bookOpen" title="Bank Soal"     desc={t("Soal imtihan tahun-tahun sebelumnya")}                      to="/bank-soal"       color="violet"/>
              <QuickAction icon="pen"      title="Learning Path" desc={t("Modul bertahap dari pemula ke AI-ready")}                   to="/paths"           color="violet"/>
              <QuickAction icon="bookOpen" title="Tutorial"      desc={t("Panduan lengkap 13 langkah")}                               to="/tutorial"        color="gold"/>
              <StarterPackDashCard/>
            </div>

          </Reveal>
        </div>
      </section>

      {/* 3. MADDAH-MU (HERO BARU) */}
      <MaddahHeroSection profile={profile}/>

      {/* 3. CONTINUE LEARNING + STAGE */}
      <section className="pb-8">
        <div className="container-x">
          <Reveal className="grid md:grid-cols-12 gap-4">
            <ContinueCard className="md:col-span-8" progress={progress}/>
            <StageCard className="md:col-span-4" stage={stage}/>
          </Reveal>
        </div>
      </section>

      {/* 4. AI RECOMMENDATIONS */}
      <section className="pb-8">
        <div className="container-x">
          <Reveal className="mb-6 flex items-end justify-between flex-wrap gap-3">
            <div>
              <div className="text-xs uppercase tracking-[0.22em] text-gold-400 mb-3 flex items-center gap-2">
                <span className="w-6 h-px bg-gold-500/60"/>{t("Rekomendasi personal")}
              </div>
              <h2 className="font-display text-3xl md:text-4xl font-semibold text-ink">{t("AI yang cocok untuk gaya belajarmu")}</h2>
            </div>
            <a href="#/tools" onClick={(e)=>{e.preventDefault(); navigate("/tools");}} className="text-sm text-emerald-400 hover:text-emerald-300 inline-flex items-center gap-1.5 transition-colors">
              {t("Semua adaptive guide")} <Icon name="arrowRight" className="w-3.5 h-3.5"/>
            </a>
          </Reveal>
          {/* Mobile: horizontal scroll carousel */}
          <div className="md:hidden flex gap-3 overflow-x-auto no-scrollbar -mx-4 px-4 mobile-scroll pb-2">
            {recs.map((rec, i) => (
              <div key={rec.toolId} className="w-[80vw] flex-shrink-0">
                <RecommendationCard rec={rec} index={i} profile={profile}/>
              </div>
            ))}
          </div>
          <Reveal stagger className="hidden md:grid md:grid-cols-3 gap-4">
            {recs.map((rec, i) => <RecommendationCard key={rec.toolId} rec={rec} index={i} profile={profile}/>)}
          </Reveal>
        </div>
      </section>

      {/* 5. ADAPTIVE GUIDE QUICK */}
      {topRec && <AdaptiveGuideQuick profile={profile} topRec={topRec}/>}

      {/* 5b. SIAP IMTIHAN */}
      <section className="pb-8">
        <div className="container-x">
          <Reveal className="mb-5 flex items-center justify-between flex-wrap gap-3">
            <div>
              <div className="text-xs uppercase tracking-[0.2em] text-gold-400 mb-2 flex items-center gap-2">
                <span className="w-5 h-px bg-gold-500/60"/>
                {t("Persiapan ujian")}
              </div>
              <h2 className="font-display text-2xl md:text-3xl font-semibold text-ink flex items-center gap-3">
                Siap Imtihan
                <span className="arabic-display text-base text-gold-400" style={{direction:"rtl"}}>الاستعداد للامتحان</span>
              </h2>
            </div>
            <button onClick={() => navigate("/siap-imtihan")}
              className="text-sm text-emerald-400 hover:text-emerald-300 inline-flex items-center gap-1.5 transition-colors">
              {t("Buka lengkap")} <Icon name="arrowRight" className="w-3.5 h-3.5"/>
            </button>
          </Reveal>

          <Reveal>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {IMTIHAN_MODES.map(mode => (
                <button key={mode.id}
                  onClick={() => navigate("/siap-imtihan")}
                  className={`card-glass p-3.5 md:p-4 text-left min-w-0
                              hov-lift active:scale-[0.97] transition-transform cursor-pointer
                              ${mode.color === "gold" ? "border-gold-500/15" : "border-emerald-500/15"}`}>
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center mb-3 ${
                    mode.color === "gold" ? "bg-gold-500/15" : "bg-emerald-500/15"
                  }`}>
                    <Icon name={mode.icon} className={`w-4 h-4 ${
                      mode.color === "gold" ? "text-gold-300" : "text-emerald-300"
                    }`}/>
                  </div>
                  <div className="font-display text-sm font-semibold text-ink mb-1">{mode.label}</div>
                  <div className="text-[11px] text-ink-muted leading-relaxed line-clamp-2">{mode.desc}</div>
                  <div className={`mt-2 text-[10px] font-medium ${
                    mode.color === "gold" ? "text-gold-400" : "text-emerald-400"
                  }`}>{mode.tag}</div>
                </button>
              ))}
              {/* Card teaser Talkhisan — di akhir row Siap Imtihan */}
              <button
                onClick={() => navigate("/siap-imtihan")}
                className="card-glass p-3.5 md:p-4 text-left min-w-0
                           hov-lift active:scale-[0.97] transition-transform cursor-pointer
                           border-gold-500/15">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center mb-3 bg-gold-500/15">
                  <div className="arabic-display text-gold-300 text-base" style={{direction:"rtl"}}>ت</div>
                </div>
                <div className="font-display text-sm font-semibold text-ink mb-1">{t("Bedah Talkhisan")}</div>
                <div className="text-[11px] text-ink-muted leading-relaxed line-clamp-2">
                  {t("Punya talkhisan ujian? Faham, hafal, drill, atau mock syafawi dari talkhisanmu")}
                </div>
                <div className="mt-2 text-[10px] font-medium text-gold-400">{t("Teks · Foto")}</div>
              </button>
              <button
                onClick={() => navigate("/ai-partner")}
                className="card-glass p-3.5 md:p-4 text-left min-w-0
                           hov-lift active:scale-[0.97] transition-transform cursor-pointer
                           border-emerald-500/15">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center mb-3 bg-emerald-500/15">
                  <Icon name="sparkles" className="w-4 h-4 text-emerald-300"/>
                </div>
                <div className="font-display text-sm font-semibold text-ink mb-1">{t("AI Partner Belajar")}</div>
                <div className="text-[11px] text-ink-muted leading-relaxed line-clamp-2">
                  {t("Upload materi → ringkasan, flashcard, kuis & tutor AI dari muqarrar-mu")}
                </div>
                <div className="mt-2 text-[10px] font-medium text-emerald-400">{t("Tambahan · Langganan bulanan")}</div>
              </button>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 5c. FRAMEWORK BELAJAR */}
      <section className="pb-8">
        <div className="container-x">
          <Reveal className="mb-5 flex items-center justify-between flex-wrap gap-3">
            <div>
              <div className="text-xs uppercase tracking-[0.2em] text-gold-400 mb-2 flex items-center gap-2">
                <span className="w-5 h-px bg-gold-500/60"/>
                {t("Metode belajar berbasis riset")}
              </div>
              <h2 className="font-display text-2xl md:text-3xl font-semibold text-ink flex items-center gap-3">
                {t("Framework Belajar")}
                <span className="arabic-display text-base text-gold-400" style={{direction:"rtl"}}>مَنْهَجِيَّةُ التَّعَلُّم</span>
              </h2>
            </div>
            <button onClick={() => navigate("/framework")}
              className="text-sm text-emerald-400 hover:text-emerald-300 inline-flex items-center gap-1.5 transition-colors">
              {t("Lihat semua")} <Icon name="arrowRight" className="w-3.5 h-3.5"/>
            </button>
          </Reveal>

          <Reveal>
            <div
              onClick={() => navigate("/framework")}
              className="card-glass-strong p-5 md:p-6 relative overflow-hidden cursor-pointer hov-lift">
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-emerald-600/15 border border-emerald-600/30 flex items-center justify-center">
                  <Icon name="brain" className="w-6 h-6 text-emerald-400"/>
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-display text-lg font-semibold text-ink mb-1">
                    {t("6 metode belajar yang terbukti secara ilmiah")}
                  </h3>
                  <p className="text-sm text-ink-muted leading-relaxed">
                    {t("Spaced repetition, retrieval practice, interleaving, dan lainnya, lengkap dengan rutinitas, contoh per maddah, dan prompt AI siap pakai.")}
                  </p>
                  <div className="mt-3 inline-flex items-center gap-1.5 text-sm text-emerald-400 font-medium">
                    {t("Mulai belajar lebih efektif")} <Icon name="arrowRight" className="w-3.5 h-3.5"/>
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 6. LEARNING PATHS */}
      <section className="pb-8">
        <div className="container-x">
          <Reveal className="mb-6">
            <div className="text-xs uppercase tracking-[0.22em] text-gold-400 mb-3 flex items-center gap-2">
              <span className="w-6 h-px bg-gold-500/60"/>{t("Perjalanan belajarmu")}
            </div>
            <h2 className="font-display text-3xl md:text-4xl font-semibold text-ink">Learning path</h2>
          </Reveal>
          <Reveal stagger className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4">
            {LEARNING_PATHS.map((path) => {
              const pct = computePathProgress(path.id);
              return (
                <a key={path.id} href={"#/paths"} onClick={(e)=>{e.preventDefault(); navigate("/paths");}}
                  className="card-glass p-4 md:p-6 hov-lift block relative overflow-hidden min-w-0">
                  <div className="absolute top-0 right-0 w-28 h-28 opacity-20 pointer-events-none"
                    style={{background: `radial-gradient(circle at top right, ${path.color}, transparent 70%)`}}/>
                  <div className="relative">
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <div className="text-2xl mb-2">{path.icon}</div>
                        <div className="text-[11px] uppercase tracking-wider text-gold-400 font-semibold">{path.level}</div>
                        <div className="font-display text-base md:text-xl font-semibold text-ink mt-0.5 leading-tight">{path.label}</div>
                      </div>
                      <span className="text-sm text-ink-muted num font-medium">{pct}%</span>
                    </div>
                    <p className="text-xs md:text-sm text-ink-muted leading-relaxed clamp-2 mb-4">{path.desc}</p>
                    <div className="h-1.5 bg-white/5 rounded-full overflow-hidden mb-3">
                      <div className="h-full transition-all duration-700 rounded-full"
                        style={{width: `${pct}%`, background: `linear-gradient(90deg, ${path.color}, #C9A86A)`}}/>
                    </div>
                    <div className="flex items-center justify-between text-xs text-ink-muted">
                      <span>{t("{n} modul", { n: path.modules.length })}</span>
                      <span className="inline-flex items-center gap-1 text-emerald-400">
                        {t("Mulai")} <Icon name="arrowRight" className="w-3 h-3"/>
                      </span>
                    </div>
                  </div>
                </a>
              );
            })}
          </Reveal>
        </div>
      </section>

      {/* 7. KURASAH TERAKHIR */}
      <section className="pb-8">
        <div className="container-x">
          <Reveal className="mb-5 flex items-end justify-between flex-wrap gap-3">
            <div>
              <div className="text-xs uppercase tracking-[0.22em] text-gold-400 mb-3 flex items-center gap-2">
                <span className="w-6 h-px bg-gold-500/60"/>{t("Kurasahku")}
              </div>
              <h2 className="font-display text-2xl md:text-3xl font-semibold text-ink">{t("Catatan Terakhir")}</h2>
            </div>
            <button onClick={() => navigate("/kurasah")} className="text-sm text-emerald-400 hover:text-emerald-300 inline-flex items-center gap-1.5 transition-colors">
              {t("Lihat semua kurasah")} <Icon name="arrowRight" className="w-3.5 h-3.5"/>
            </button>
          </Reveal>
          <KurasahRecentCards/>
        </div>
      </section>

      {/* 8. SANCTUARY ROW (Teman Belajar — compact) */}
      <SanctuaryRow/>


    </div>
  );
};

/* ============ KURASAH RECENT CARDS ============ */
const KurasahRecentCards = () => {
  const [notes, setNotes] = React.useState([]);
  React.useEffect(() => {
    setNotes(loadNotes().slice(0, 3));
    const onRefresh = () => setNotes(loadNotes().slice(0, 3));
    window.addEventListener("madad:refresh", onRefresh);
    return () => window.removeEventListener("madad:refresh", onRefresh);
  }, []);

  if (notes.length === 0) {
    return (
      <Reveal>
        <div className="card-glass rounded-xl p-7 flex flex-col sm:flex-row items-center gap-6">
          <div className="flex-1 text-center sm:text-left">
            <div className="arabic-display-classical text-gold-300 text-xl leading-loose mb-1" style={{direction:"rtl"}}>قَيِّدُوا الْعِلْمَ بِالْكِتَابَةِ</div>
            <p className="text-sm text-ink-muted italic mb-4">{t("Ikatlah ilmu dengan tulisan.")} <span className="text-ink-soft">Atsar</span></p>
            <button onClick={() => navigate("/kurasah")} className="btn btn-ghost text-sm py-2 px-4">
              <Icon name="pen" className="w-3.5 h-3.5"/> {t("Mulai menulis")}
            </button>
          </div>
        </div>
      </Reveal>
    );
  }
  return (
    <Reveal stagger className="grid grid-cols-2 sm:grid-cols-3 gap-3">
      {notes.map(note => {
        const snippet = (note.body || "").slice(0, 100).replace(/[#*`>]/g, "").trim();
        return (
          <button key={note.id} onClick={() => navigate("/kurasah?id=" + note.id)}
            className="card-glass hov-lift text-left p-4 rounded-xl border border-white/8 hover:border-emerald-400/30 transition-all">
            <div className="flex flex-wrap gap-1 mb-2">
              {note.tags.slice(0,2).map(tag => (
                <span key={tag} className="badge-purple text-[10px]">{tag}</span>
              ))}
            </div>
            <div className="font-display text-sm font-semibold text-ink mb-1 leading-snug">{note.title || t("Tanpa judul")}</div>
            {snippet && <p className="text-xs text-ink-soft leading-relaxed" style={{display:"-webkit-box",WebkitLineClamp:2,WebkitBoxOrient:"vertical",overflow:"hidden"}}>{snippet}</p>}
          </button>
        );
      })}
    </Reveal>
  );
};

/* ============ CONTINUE CARD ============ */
const ContinueCard = ({ className = "", progress }) => {
  const last = progress?.lastActivity;
  if (!last) {
    return (
      <div className={`${className} card-glass-strong p-4 md:p-7 relative overflow-hidden`}>
        <GlowBlob color="rgba(62,207,142,0.18)" size={250} top={-80} right={-80}/>
        <div className="relative flex items-start gap-4">
          <span className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0" style={{background:"var(--kraken-purple)"}}>

            <Icon name="sparkles" className="w-5 h-5"/>
          </span>
          <div className="flex-1">
            <div className="text-[11px] uppercase tracking-wider text-gold-400 mb-1.5">{t("Mulai journey-mu")}</div>
            <div className="font-display text-xl text-ink font-semibold mb-2">{t("Belum ada aktivitas")}</div>
            <p className="text-sm text-ink-muted mb-5 leading-relaxed">
              {t("Mulai dari Maddah yang cocok untuk profilmu, atau buka adaptive guide untuk AI yang direkomendasikan.")}
            </p>
            <div className="flex gap-2 flex-wrap">
              <a href="#/maddah" onClick={(e)=>{e.preventDefault(); navigate("/maddah");}} className="btn btn-primary text-sm py-2.5 px-4">
                {t("Buka Maddah")} <Icon name="arrowRight" className="w-3.5 h-3.5"/>
              </a>
              <a href="#/tools" onClick={(e)=>{e.preventDefault(); navigate("/tools");}} className="btn btn-ghost text-sm py-2.5 px-4">
                {t("Buka tool guide")}
              </a>
            </div>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className={`${className} card-glass-strong p-4 md:p-7 relative overflow-hidden`}>
      <GlowBlob color="rgba(62,207,142,0.15)" size={200} top={-60} right={-60}/>
      <div className="relative">
        <div className="flex items-center gap-2 mb-3">
          <span className="badge-purple text-[10px]">Continue Learning</span>
        </div>
        <div className="font-display text-2xl text-ink font-semibold mb-2 leading-tight">{last.label}</div>
        <p className="text-sm text-ink-muted mb-5 leading-relaxed">{t("Lanjut dari terakhir kamu berhenti, progresmu tersimpan.")}</p>
        <a href={`#/paths`} onClick={(e)=>{e.preventDefault(); navigate("/paths");}} className="btn btn-gold text-sm py-2.5 px-5">
          {t("Lanjutkan")} <Icon name="arrowRight" className="w-3.5 h-3.5"/>
        </a>
      </div>
    </div>
  );
};

/* ============ STAGE CARD ============ */
const StageCard = ({ className = "", stage }) => (
  <div className={`${className} card-glass p-4 md:p-7 relative overflow-hidden`}>
    <div className="absolute -top-10 -right-10 w-36 h-36 rounded-full opacity-25 pointer-events-none"
      style={{background: "radial-gradient(circle, #C9A86A, transparent 60%)"}}/>
    <div className="relative">
      <div className="text-[11px] uppercase tracking-wider text-gold-400 mb-3 font-semibold">{t("Tahap belajarmu")}</div>
      <div className="flex items-center gap-3 mb-3">
        <div className="text-4xl">{stage.icon}</div>
        <div className="font-display text-2xl font-semibold text-ink">{stage.label}</div>
      </div>
      <p className="text-xs text-ink-muted leading-relaxed">
        {stage.id === "starting" && t("Baru mulai, fokus di learning path Beginner dulu.")}
        {stage.id === "growing" && t("Berkembang pesat, lanjut ke Intermediate untuk workflow lebih dalam.")}
        {stage.id === "ready" && t("Siap menjelajah, kamu siap untuk multi-AI workflow riset advanced.")}
      </p>
    </div>
  </div>
);

/* ============ RECOMMENDATION CARD ============ */
const RecommendationCard = ({ rec, index, profile }) => {
  const { tool, reason } = rec;
  const primaryStyle = profile.learningStyle?.[0];
  const styleLabel = primaryStyle ? LEARNING_STYLES.find(s => s.id === primaryStyle)?.label : null;
  return (
    <div className="card-glass-strong p-6 hov-lift flex flex-col relative overflow-hidden">
      <div className="absolute top-0 right-0 w-32 h-32 opacity-25 pointer-events-none"
        style={{background: `radial-gradient(circle at top right, ${tool.color}, transparent 70%)`}}/>
      <div className="relative flex-1 flex flex-col">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <ToolIcon tool={tool} size="w-12 h-12"/>
            <div>
              <div className="font-display text-xl font-semibold text-ink leading-tight">{tool.name}</div>
              <div className="text-[11px] text-ink-soft mt-0.5">{tool.by}</div>
            </div>
          </div>
          {index === 0 && <span className="badge-purple text-[10px] flex-shrink-0">✨ Top pick</span>}
        </div>

        <div className="mb-4">
          <div className="text-[11px] uppercase tracking-wider text-gold-400 font-semibold mb-1.5">{t("Kenapa cocok untukmu")}</div>
          <p className="text-sm text-ink-muted leading-relaxed">
            {t("Kamu pilih")} <span className="text-ink font-medium">{styleLabel ? styleLabel.toLowerCase() : t("campuran gaya")}</span>
            , {reason}.
          </p>
        </div>

        <div className="mb-5">
          <div className="text-[11px] uppercase tracking-wider text-ink-muted mb-2">{t("Paling unggul di")}</div>
          <div className="flex flex-wrap gap-1.5">
            {tool.bestAt.map((b, i) => (
              <span key={i} className="badge-neutral text-[11px]">{b}</span>
            ))}
          </div>
        </div>

        <div className="mt-auto flex items-center gap-2 pt-4 border-t border-line">
          <a href={tool.link} target="_blank" rel="noreferrer" className="btn btn-primary text-sm py-2.5 flex-1">
            {t("Buka {name}", { name: tool.name })} <Icon name="arrowRight" className="w-3.5 h-3.5"/>
          </a>
          <a href={`#/tools?id=${tool.id}`}
            onClick={(e)=>{e.preventDefault(); navigate(`/tools?id=${tool.id}`);}}
            className="btn btn-ghost text-sm py-2.5 px-3"
            title="Adaptive guide">
            <Icon name="sparkles" className="w-4 h-4"/>
          </a>
        </div>
        <a href={`#/tools?id=${tool.id}`}
          onClick={(e)=>{e.preventDefault(); navigate(`/tools?id=${tool.id}`);}}
          className="mt-2 text-xs text-emerald-400 hover:text-emerald-300 text-center transition-colors">
          ✨ {t("Tunjukkan cara mulai")}
        </a>
      </div>
    </div>
  );
};

/* ============ ADAPTIVE GUIDE QUICK PREVIEW ============ */
const AdaptiveGuideQuick = ({ profile, topRec }) => {
  const { tool } = topRec;
  const primaryStyle = profile.learningStyle?.[0] || "discussion";
  const style = LEARNING_STYLES.find(s => s.id === primaryStyle);
  const guide = tool.guides[primaryStyle] || tool.guides.discussion;
  const toast = useToast();

  return (
    <section className="pb-8">
      <div className="container-x">
        <Reveal className="mb-6">
          <div className="text-xs uppercase tracking-[0.22em] text-gold-400 mb-3 flex items-center gap-2">
            <span className="w-6 h-px bg-gold-500/60"/>{t("Cara pakai AI sesuai gaya belajarmu")}
          </div>
          <h2 className="font-display text-3xl md:text-4xl font-semibold text-ink">
            Adaptive guide · <span className="text-emerald-300">{tool.name}</span>
          </h2>
        </Reveal>

        <Reveal className="card-glass-strong p-4 md:p-10 relative overflow-hidden">
          <GlowBlob color={tool.color + "30"} size={380} top={-100} right={-100}/>
          <GlowBlob color="rgba(62,207,142,0.12)" size={280} bottom={-80} left={-60}/>
          <div className="relative grid md:grid-cols-12 gap-8">

            <div className="md:col-span-7">
              <div className="flex items-center gap-4 mb-6">
                <ToolIcon tool={tool} size="w-14 h-14" rounded="rounded-2xl"/>
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-gold-400 font-semibold">
                    {style?.emoji} {t("Guide untuk gaya {style}", { style: t(style?.label || "") })}
                  </div>
                  <div className="font-display text-2xl font-semibold text-ink leading-tight">
                    {tool.name} · mode {style?.label?.toLowerCase()}
                  </div>
                </div>
              </div>

              <p className="text-ink-muted leading-relaxed mb-6 text-base border-l-2 pl-4" style={{borderColor:"var(--kraken-purple)","--tw-border-opacity":"0.5"}}>
                {guide.when}
              </p>

              <div className="text-[11px] uppercase tracking-wider text-gold-400 font-semibold mb-3">
                {t("Cara mulai · 3 langkah pertama")}
              </div>
              <ol className="space-y-3">
                {guide.steps.slice(0, 3).map((step, i) => (
                  <li key={i} className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full text-emerald-200 text-sm flex items-center justify-center font-semibold flex-shrink-0 mt-0.5" style={{background:"rgba(62,207,142,0.18)",border:"1px solid rgba(62,207,142,0.30)"}}>
                      {i + 1}
                    </span>
                    <span className="text-sm text-ink leading-relaxed">{step}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="md:col-span-5 flex flex-col">
              <div className="rounded-xl overflow-hidden flex-1 mb-4" style={{border:"1px solid rgba(var(--fg, 255,255,255),0.08)"}}>
                <div className="flex items-center justify-between px-4 py-2.5 border-b border-line" style={{background:"rgba(62,207,142,0.12)"}}>
                  <div className="text-[11px] uppercase tracking-wider text-gold-400 font-semibold flex items-center gap-1.5">
                    <Icon name="cpu" className="w-3 h-3"/> Starter prompt
                  </div>
                  <button
                    onClick={() => { navigator.clipboard.writeText(guide.starterPrompt); toast.push(t("Prompt tersalin ✓")); }}
                    className="text-[11px] text-gold-400 hover:text-gold-300 transition-colors px-2 py-1 rounded-md hover:bg-white/5">
                    {t("Salin")}
                  </button>
                </div>
                <div className="font-mono text-[12px] text-ink-muted leading-relaxed p-4 bg-night-900/50 overflow-hidden"
                  style={{display:"-webkit-box",WebkitLineClamp:6,WebkitBoxOrient:"vertical",overflow:"hidden"}}>
                  {guide.starterPrompt}
                </div>
              </div>

              <a href={`#/tools?id=${tool.id}`}
                onClick={(e)=>{e.preventDefault(); navigate(`/tools?id=${tool.id}`);}}
                className="btn btn-primary w-full text-sm py-3.5">
                ✨ {t("Tunjukkan cara mulai lengkap")} <Icon name="arrowRight" className="w-4 h-4"/>
              </a>
              <div className="mt-3 text-center text-xs text-ink-soft">
                {t("Guide lengkap tersedia untuk semua 6 gaya belajar")}
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
};

/* ============ STARTER PACK DASH CARD ============ */
const StarterPackDashCard = () => {
  const { session, profile } = useAuth();
  const toast = useToast();
  const handleCopy = () => {
    const pack = generateStarterPack(profile, session);
    navigator.clipboard.writeText(pack);
    toast.push(t("Starter Pack tersalin. Paste ke AI di awal chat."));
  };
  return (
    <button onClick={handleCopy} className="card-glass p-5 hov-lift text-left group w-full">
      <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-3.5 bg-gold-500/12 text-gold-300 group-hover:bg-gold-500/20 transition-colors">
        <Icon name="copy" className="w-5 h-5"/>
      </div>
      <div className="font-display text-base font-semibold text-ink mb-1.5">{t("Salin Starter Pack")}</div>
      <p className="text-xs text-ink-muted leading-relaxed">{t("Kenalkan dirimu ke AI di awal sesi. Jawaban jadi lebih tepat sasaran.")}</p>
    </button>
  );
};

/* ============ QUICK ACTION CARD ============ */
const QuickAction = ({ icon, title, desc, to, onClick, color = "violet" }) => {
  const handle = (e) => {
    e.preventDefault();
    if (onClick) onClick();
    else if (to) navigate(to);
  };
  const isGold = color === "gold";
  return (
    <a href={to ? "#" + to : "#"} onClick={handle}
      className="card-glass p-3 md:p-5 hov-lift block group"
      style={{ minHeight: 80, borderRadius: 16 }}>
      <div className={`w-8 h-8 md:w-10 md:h-10 rounded-xl flex items-center justify-center mb-2 md:mb-3.5 transition-colors ${isGold ? "bg-gold-500/12 text-gold-300 group-hover:bg-gold-500/20" : "text-emerald-300 group-hover:bg-emerald-500/20"}`} style={!isGold ? {background:"rgba(62,207,142,0.14)"} : {}}>
        <Icon name={icon} className="w-4 h-4 md:w-5 md:h-5"/>
      </div>
      <div className="font-display text-sm md:text-base font-semibold text-ink mb-0.5 md:mb-1.5">{title}</div>
      <p className="text-[11px] md:text-xs text-ink-muted leading-relaxed">{desc}</p>
    </a>
  );
};

window.DashboardPage = DashboardHomePage;
window.LibraryPage = LibraryPage;
