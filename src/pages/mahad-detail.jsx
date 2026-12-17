import React, { useState, useEffect, useRef, useCallback, useMemo, createContext, useContext } from 'react';
import { t } from '../i18n.js';
/* Talqeeh — Halaman Detail Maddah Ma'had
   URL: /#/mahad-maddah/[id]
*/

/* ── PromptCard — komponen terpisah agar useState tidak dipanggil di dalam .map() ── */
const loadSlotSharedTopik = (maddahId) => {
  try { const v = JSON.parse(localStorage.getItem(`talqeeh_prompt_slots_${maddahId}`) || "{}"); return v.topik || v.bab || ""; } catch { return ""; }
};

const MahadPromptCard = ({ p, maddah, resolvePrompt, formatEnabled, slotShared, setSlotShared, kind }) => {
  const toast = useToast();
  const [copied, setCopied] = useState(false);
  const [showFull, setShowFull] = useState(false);
  const resolved = p?.template ? resolvePrompt(p.template) : "";
  const slotState = usePromptSlots(resolved, slotShared, setSlotShared);
  const idPrefix = useMemo(() => "slot-" + Math.random().toString(36).slice(2, 8), []);

  if (!p || !p.template) return null;

  const tool = typeof AI_TOOLS !== "undefined"
    ? AI_TOOLS.find(x => x.id === p.targetAI) : null;
  const getTextToCopy = () => typeof withFormatInstruction !== "undefined"
    ? withFormatInstruction(slotState.finalText, formatEnabled) : slotState.finalText;
  const runLocked = slotState.missing.length > 0;

  return (
    <div className="card-glass-strong p-4 md:p-5">
      {/* Card header */}
      <div className="flex items-start justify-between gap-3 mb-3 flex-wrap">
        <div className="flex items-center gap-3 min-w-0">
          {tool && <ToolIcon tool={tool} size="w-9 h-9"/>}
          <div className="min-w-0">
            <div className="font-display text-sm font-semibold text-ink leading-snug">
              {p.title}
            </div>
            <div className="text-[11px] text-ink-soft mt-0.5">
              {t("Untuk: {name}", { name: tool?.name || p.targetAI })}
            </div>
          </div>
        </div>
        <div className="flex gap-2 flex-shrink-0 flex-wrap">
          <button
            onClick={guardSlots(slotState, idPrefix, toast, () => {
              navigator.clipboard.writeText(getTextToCopy());
              toast.push(t("Prompt tersalin. Paste ke {name}.", { name: tool?.name || "AI" }));
              setCopied(true);
            })}
            className="btn btn-ghost text-xs px-3 py-2.5 flex items-center justify-center gap-1.5"
            style={{minHeight:40}}>
            <Icon name="copy" className="w-3.5 h-3.5"/>
            {copied ? t("Tersalin ✓") : t("Salin")}
          </button>
          {runLocked ? (
            <button onClick={guardSlots(slotState, idPrefix, toast, () => {})}
              className="btn btn-ghost text-xs px-3 py-2.5 justify-center inline-flex items-center gap-1.5 opacity-60"
              style={{ minHeight: 40, borderColor: 'rgba(62,207,142,0.35)', color: 'var(--a-green, #a7f3d0)' }}>
              <Icon name="sparkles" className="w-3.5 h-3.5"/> {t("Jalankan di sini")}
            </button>
          ) : (
            <RunInTalqeehButton getText={getTextToCopy} title={`${maddah?.name || "Maddah"} — ${p.title}`} source="Maddah Ma'had"
              label={t("Jalankan di sini")} className="btn btn-ghost text-xs px-3 py-2.5 justify-center"/>
          )}
          {tool?.link && (
            <button
              onClick={guardSlots(slotState, idPrefix, toast, () => {
                navigator.clipboard.writeText(getTextToCopy());
                toast.push(t("Tersalin. Membuka {name}...", { name: tool.name }));
                setCopied(true);
                setTimeout(() => window.open(tool.link, "_blank"), 400);
              })}
              className="btn btn-primary text-xs px-3 py-2.5 flex items-center justify-center gap-1.5"
              style={{minHeight:40}}>
              {t("Buka {name}", { name: tool.name })}
              <Icon name="external" className="w-3 h-3"/>
            </button>
          )}
        </div>
      </div>

      <PromptSlotFields slotState={slotState} idPrefix={idPrefix}/>

      {/* Prompt preview */}
      <div className="p-3 rounded-xl mb-3"
        style={{background:"rgba(var(--fg, 255,255,255),0.03)", border:"1px solid rgba(var(--fg, 255,255,255),0.08)"}}>
        <p className={`text-xs text-ink-muted leading-relaxed whitespace-pre-wrap font-mono ${
          showFull ? "" : "line-clamp-4"
        }`}>
          {slotState.finalText}
        </p>
        <button onClick={() => setShowFull(!showFull)}
          className="text-[11px] text-violet-300 hover:text-violet-200 mt-2 block">
          {showFull ? t("Sembunyikan") + " ↑" : t("Lihat lengkap") + " ↓"}
        </button>
      </div>

      {/* Loop closer — simpan ke Kurasah */}
      {copied && (
        <div className="flex items-center justify-between gap-2 p-3 rounded-xl"
          style={{background:"rgba(201,168,106,0.07)", border:"1px solid rgba(201,168,106,0.18)"}}>
          <p className="text-xs text-ink-muted">
            <span className="text-gold-300 font-medium">{t("Dapat jawaban bagus?")}</span>
            {" "}{t("Simpan ke Kurasah!")}
          </p>
          <button
            onClick={() => {
              if (typeof loadNotes === "undefined") return;
              const newNote = {
                id: "note_" + Date.now(),
                title: maddah.name + " — " + p.title,
                body: "## Maddah\n" + maddah.name + "\n\n## Prompt\n" + p.title + "\n\n## " + t("Jawaban AI") + "\n\n*" + t("Paste di sini...") + "*\n\n## " + t("Catatanku") + "\n\n",
                tags: [maddah.category, "mahad"],
                source: { type: "mahad", id: maddah.id, label: maddah.name },
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
              };
              saveNotes([newNote, ...loadNotes()]);
              navigate("/kurasah?id=" + newNote.id);
              toast.push(t("Catatan dibuat!"));
            }}
            className="btn btn-ghost text-xs px-3 py-1.5 flex items-center gap-1.5
                       flex-shrink-0 border border-gold-500/30 text-gold-300 hover:bg-gold-500/10"
            style={{minHeight:36}}>
            <Icon name="notebook" className="w-3 h-3"/>
            {t("Simpan")}
          </button>
        </div>
      )}

      {(copied || loadPromptFb()[`mahad|${maddah.id}|${kind}|${p.title}`]) && (
        <PromptFeedback source="mahad" maddahId={maddah.id} kind={kind} title={p.title}/>
      )}
    </div>
  );
};

const MahadDetailPage = () => {
  const { session, profile } = useAuth();
  const toast = useToast();

  const path     = window.location.hash.slice(1);
  const idMatch  = path.match(/^\/mahad-maddah\/([^?\/]+)/);
  const maddahId = idMatch ? idMatch[1] : null;
  const maddah   = maddahId && typeof getMahadMaddahById !== "undefined"
    ? getMahadMaddahById(maddahId) : null;

  const [activeKind, setActiveKind] = useState("pahami");
  const [slotShared, setSlotShared] = useSlotShared(maddahId || "none");
  const [topikInput, setTopikInputRaw] = useState(() => loadSlotSharedTopik(maddahId));
  // Topik juga mengisi kolom Bab/Topik/Tema di prompt yang memakai [SEBUTKAN].
  const setTopikInput = (v) => { setTopikInputRaw(v); ["bab", "topik", "tema", "materi"].forEach(k => setSlotShared(k, v)); };
  const [formatEnabled, setFormatEnabled] = useState(() => typeof getFormatPref !== "undefined" ? getFormatPref() : true);

  if (!session) { navigate("/"); return null; }

  if (!maddah) {
    return (
      <div className="page-enter min-h-screen flex flex-col items-center justify-center gap-4 p-8">
        <div className="text-ink-muted text-center">{t("Maddah tidak ditemukan.")}</div>
        <button onClick={() => navigate("/mahad-maddah")}
          className="btn btn-ghost text-sm px-4 py-2">
          ← {t("Kembali ke Maddah Ma'had")}
        </button>
      </div>
    );
  }

  if (isMaddahLocked(maddah.id, session, profile)) {
    return <FreeMaddahGate maddah={maddah} backPath="/mahad-maddah" backLabel="Maddah Ma'had"/>;
  }

  // Resolver bersama (juga mengisi [METODE]); tingkat Ma'had memakai label level apa adanya bila tidak ada di daftar.
  const resolvePrompt = (template) => {
    if (!template) return "";
    const tingkat = (typeof TINGKATAN_LABEL !== "undefined" && TINGKATAN_LABEL[profile?.level]) || profile?.level || "thalib";
    return resolveAdaptivePrompt(
      template.replace(/\[TINGKATAN\]/g, tingkat).replace(/\[TOPIK\]/g, topikInput || "[TOPIK]"),
      profile, maddah.name);
  };

  const hasTopikPlaceholder = Object.values(maddah.prompts || {})
    .flat()
    .some(p => p?.template?.includes("[TOPIK]"));

  const MAHAD_KINDS = [
    { id: "pahami",  label: t("Pahami"),     icon: "lightbulb" },
    { id: "hafal",   label: t("nilai|Hafalan"),    icon: "refresh"   },
    { id: "latihan", label: t("Latihan"),    icon: "target"    },
    { id: "ujian",   label: t("Siap Ujian"), icon: "list"      },
  ];

  const activePrompts = Array.isArray(maddah.prompts?.[activeKind])
    ? maddah.prompts[activeKind].filter(p => p && p.template) : [];

  const totalPrompts = Object.values(maddah.prompts || {}).reduce(
    (s, arr) => s + (Array.isArray(arr) ? arr.length : 0), 0
  );

  const levelLabel = typeof TINGKATAN_LABEL !== "undefined"
    ? (t(TINGKATAN_LABEL[profile?.level]) || profile?.level) : profile?.level;

  return (
    <div className="page-enter mobile-page-wrap">

      {/* Header ringkas — supaya template prompt langsung terlihat */}
      <section className="relative pt-3 md:pt-7 pb-4 md:pb-5 overflow-hidden">
        <GlowBlob color="rgba(62,207,142,0.18)" size={500} top={-150} right={-100}/>
        <div className="container-x relative">
          <button onClick={() => navigate("/mahad-maddah")}
            className="text-sm text-ink-soft hover:text-ink inline-flex items-center gap-2 mb-3"
            style={{minHeight:40}}>
            <Icon name="arrowLeft" className="w-4 h-4"/> Maddah Ma'had
          </button>

          <div className="flex items-end justify-between flex-wrap gap-x-4 gap-y-1">
            <div className="flex items-baseline gap-x-3 gap-y-1 flex-wrap min-w-0">
              <h1 className="font-display text-2xl md:text-3xl font-semibold text-ink">{maddah.name}</h1>
              <span className="arabic-display text-gold-300 text-2xl md:text-3xl" style={{direction:"rtl"}}>{maddah.nameArabic}</span>
            </div>
            <span className={`text-[11px] px-3 py-1 rounded-full border flex-shrink-0 ${
              maddah.category === "agama"
                ? "bg-gold-500/10 text-gold-300 border-gold-500/20"
                : "bg-violet-500/10 text-violet-300 border-violet-500/20"
            }`}>
              {maddah.category === "agama" ? t("Maddah Agama") : t("Maddah Umum")}
            </span>
          </div>

          {maddah.description && (
            <p className="text-sm md:text-base text-ink-muted leading-relaxed max-w-3xl mt-2 line-clamp-2">
              {maddah.description}
            </p>
          )}
        </div>
      </section>

      <MaddahGuide
        kitabUtama={Array.isArray(maddah.kitabUtama) ? maddah.kitabUtama : []}
        recommendedAI={Array.isArray(maddah.recommendedAI) ? maddah.recommendedAI : []}
        tutorial={maddah.tutorial}
        onStarterPack={() => {
          const pack = typeof generateStarterPack !== "undefined" ? generateStarterPack(profile, session) : "";
          navigator.clipboard.writeText(pack);
          toast.push(t("Starter Pack tersalin. Paste ke AI di awal chat."));
        }}/>

      {/* Topik Utama */}
      {maddah.topikUtama?.length > 0 && (
        <section className="container-x mb-7">
          <h2 className="text-xs uppercase tracking-[0.22em] text-gold-400 mb-2 inline-flex items-center gap-2">
            <span className="w-6 h-px bg-gold-500/70"/>{t("Topik yang Tersedia")}
          </h2>
          {/* Mobile: geser horizontal. Desktop: wrap biasa */}
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-2 -mx-4 px-4 md:mx-0 md:px-0 md:flex-wrap">
            {maddah.topikUtama.map((tp, i) => {
              const label = tp.includes(" — ") ? tp.split(" — ")[1] : tp;
              const isActive = topikInput === label;
              return (
                <button key={i}
                  onClick={() => setTopikInput(isActive ? "" : label)}
                  className={`flex-shrink-0 text-[11px] px-3 py-1.5 rounded-lg border transition-colors whitespace-nowrap ${
                    isActive
                      ? "bg-violet-500/20 border-violet-500/40 text-violet-200"
                      : "bg-white/5 border-line text-ink-muted hover:text-ink hover:bg-white/8"
                  }`}
                  style={{minHeight: 32}}>
                  {tp}
                </button>
              );
            })}
          </div>
          <p className="text-[11px] text-ink-soft mt-1.5 md:hidden">
            ← {t("Geser untuk lihat semua topik")}
          </p>

          {/* Input manual topik */}
          <div className="mt-3 flex gap-2 items-center">
            <input
              type="text"
              value={topikInput}
              onChange={e => setTopikInput(e.target.value)}
              placeholder={t("Atau ketik topik sendiri, mis. Qira'ah Jahriyyah…")}
              className="flex-1 text-sm px-3 py-2 rounded-xl text-ink placeholder:text-ink-soft outline-none focus:ring-1 focus:ring-violet-500/50"
              style={{background:"rgba(var(--fg, 255,255,255),0.05)", border:"1px solid rgba(var(--fg, 255,255,255),0.10)", minHeight:40}}
            />
            {topikInput && (
              <button onClick={() => setTopikInput("")}
                className="text-xs text-ink-soft hover:text-ink px-2 py-1 rounded-lg"
                style={{minHeight:40}}>
                ✕
              </button>
            )}
          </div>
          {topikInput ? (
            <p className="text-[11px] text-violet-300 mt-1.5">
              ✓ {t("Topik \"{topic}\" akan otomatis masuk ke semua prompt di bawah", { topic: topikInput })}
            </p>
          ) : (
            <p className="text-[11px] text-ink-soft mt-1.5">
              {t("Pilih atau ketik topik di atas — prompt akan otomatis menyesuaikan")}
            </p>
          )}
        </section>
      )}

      {/* Prompts Section */}
      <section className="container-x mb-10">
        <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
          <h2 className="text-xs uppercase tracking-[0.22em] text-gold-400 inline-flex items-center gap-2">
            <span className="w-6 h-px bg-gold-500/70"/>{t("Template Prompt ({n})", { n: totalPrompts })}
          </h2>
          <div className="flex items-center gap-3 flex-wrap">
            <span className="text-[11px] text-ink-soft">✦ {t("Disesuaikan untuk {level}", { level: levelLabel })}</span>
            {typeof FormatToggle !== "undefined" && (
              <FormatToggle enabled={formatEnabled} onChange={v => { setFormatEnabled(v); if (typeof setFormatPref !== "undefined") setFormatPref(v); }}/>
            )}
          </div>
        </div>

        {/* Kind tabs */}
        <div className="sticky top-[var(--app-header-h)] z-20 -mx-4 md:mx-0 mb-5"
          style={{background:"rgba(var(--surf, 10,5,20),0.92)", backdropFilter:"blur(16px)", borderBottom:"1px solid rgba(var(--fg, 255,255,255),0.07)"}}>
          <div className="flex gap-2 px-4 md:px-0 py-3 overflow-x-auto no-scrollbar">
            {MAHAD_KINDS.map(kind => {
              const count = Array.isArray(maddah.prompts?.[kind.id])
                ? maddah.prompts[kind.id].length : 0;
              if (count === 0) return null;
              return (
                <button key={kind.id}
                  onClick={() => setActiveKind(kind.id)}
                  className={`flex-shrink-0 px-3 md:px-4 py-2 text-xs md:text-sm font-medium
                    transition-colors flex items-center gap-1.5 rounded-xl border ${
                    activeKind === kind.id
                      ? "text-violet-200 border-violet-500/35 bg-violet-500/20"
                      : "bg-white/4 text-ink-muted border-white/8 hover:bg-white/7"
                  }`}
                  style={{minHeight:36}}>
                  <Icon name={kind.icon} className="w-3.5 h-3.5"/>
                  {kind.label}
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                    activeKind === kind.id ? "bg-violet-500/30" : "bg-white/8"
                  }`}>{count}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Prompt cards */}
        <div className="space-y-4">
          {activePrompts.map((p, i) => (
            <MahadPromptCard key={`${activeKind}-${i}`} p={p} maddah={maddah} resolvePrompt={resolvePrompt} formatEnabled={formatEnabled} kind={activeKind}
              slotShared={slotShared} setSlotShared={setSlotShared}/>
          ))}

          {activePrompts.length === 0 && (
            <div className="text-center py-10 text-ink-soft text-sm">
              {t("Belum ada prompt untuk kategori ini.")}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

window.MahadDetailPage = MahadDetailPage;
