import React, { useState, useEffect } from 'react';
import { AiInline } from '../components/AiRichText.jsx';
import { plainAi } from '../components/aiMarkdown.js';
import SoalTeks from '../components/SoalTeks.jsx';
import { pecahPenjelasan, barisJawaban } from '../soal-jawaban.js';
import { t } from '../i18n.js';

/* Prompt jawaban soal bank soal — satu format untuk Soal Detail, Siap Imtihan, dan Admin.
   Tujuannya jawaban yang bisa langsung ditulis di lembar ujian: Arab fushah yang mudah dihafal + terjemah Indonesia.
   Formatnya sejalan dengan DRAFT_SYSTEM di api/admin-bank-soal.js (jawaban resmi yang diperiksa asatidz). */
const JAWABAN_RULES = `Aturan:
- Jawab tepat sesuai kata perintah soal: عرّف = definisi; بيّن/وضّح/اشرح = penjelasan; اذكر/عدّد = sebutkan poin; علّل = alasan; قارن/فرّق = perbandingan poin per poin; صح أو خطأ = jawab per nomor, yang salah diberi تصويب singkat; اختر = pilihan + alasan singkat; أكمل = isian saja. Jangan menambah hal yang tidak ditanya.
- Soal banyak nomor (pilihan ganda/benar-salah/isian): satu baris Arab per nomor + terjemah singkat, tanpa uraian panjang.
- Panjang sesuai bobot nilai dan waktu ujian: ≤10 nilai ±3–5 kalimat; 15–25 nilai ±2 paragraf pendek; ≥30 nilai ±3–4 paragraf.
- Bahasa Arab yang mudah dihafal: kalimat pendek, kosakata baku kitab muqarrar, tanpa gaya berbunga. Harakat pada istilah kunci, ayat, hadits, dan kata yang rawan salah baca.
- Terjemah Indonesia natural dan mudah dipahami (bukan kata per kata); istilah teknis tetap Arab dengan arti di dalam kurung.
- Ikuti manhaj muqarrar Al-Azhar untuk maddah ini: akidah Asy'ari-Maturidi; fiqh sesuai madzhab maddah (mis. "Fiqh Syafi'i" → Syafi'i); soal muqaranah/khilaf → sebut pendapat madzhab lalu tarjih. Istilah dipakai sesuai maknanya di ilmu tersebut.
- Jangan mengarang ayat, hadits, nama ulama, kitab, atau angka. Kalau tidak yakin redaksinya, tulis maknanya saja dan tandai (perlu dicek).`;

const buildJawabanPrompt = ({ maddah, fakultas, tingkat, tahun, fashl, nomor, arab, arti } = {}) => {
  const info = [
    `Mata kuliah : ${maddah || '[maddah]'}`,
    fakultas ? `Fakultas    : ${fakultas}` : '',
    tingkat ? `Tingkat     : ${tingkat}` : '',
    `Tahun/Fashl : ${tahun || '[tahun]'} · ${fashl === 'awwal' ? 'Fashl Awwal' : 'Fashl Tsani'}`,
    nomor ? `Nomor soal  : ${nomor}` : '',
  ].filter(Boolean).join('\n');
  return `Aku mahasiswa Al-Azhar yang sedang bersiap ujian tahriri. Bantu aku menyiapkan jawaban yang bisa langsung kutulis di lembar ujian.

${info}

Soal (teks Arab):
${arab || '[teks Arab soal]'}
${arti ? `\nTerjemahan soal:\n${arti}\n` : ''}
Tulis dengan format ini:

## ✍️ Jawaban ujian
Jawaban dalam bahasa Arab fushah, siap ditulis di lembar jawaban. Tiap paragraf/poin Arab di baris sendiri diawali "> ", lalu terjemah Indonesianya di baris berikutnya diawali "↳ ".
Susunan: satu kalimat pembuka (ta'rif atau inti jawaban) → poin bernomor (أولًا، ثانيًا …) sesuai yang diminta soal → dalil bila yakin → kesimpulan/tarjih singkat bila diminta.

## 🔑 Kata kunci wajib
3–5 istilah Arab berharakat yang harus muncul di jawaban — arti singkat.

## ⚠️ Catatan
1–2 poin: apa yang dicari dosen atau kesalahan yang sering terjadi.

${JAWABAN_RULES}`;
};

const CopyPromptButton = ({ label, onCopy, EM, variant = 'outline' }) => {
  const [copied, setCopied] = React.useState(false);
  const handleClick = () => {
    onCopy();
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };
  const isSolid = variant === 'solid';
  return (
    <button
      onClick={handleClick}
      style={{
        display: 'flex', alignItems: 'center', gap: 6,
        padding: '7px 14px', borderRadius: 9,
        fontSize: 12, fontWeight: 700, cursor: 'pointer',
        transition: 'all 0.15s',
        ...(isSolid ? {
          background: copied ? 'rgba(62,207,142,0.25)' : EM,
          color: copied ? EM : '#000',
          border: `1px solid ${copied ? 'rgba(62,207,142,0.4)' : EM}`,
        } : {
          background: copied ? 'rgba(62,207,142,0.12)' : 'rgba(var(--fg, 255,255,255),0.04)',
          color: copied ? EM : '#aaa',
          border: `1px solid ${copied ? 'rgba(62,207,142,0.3)' : 'rgba(var(--fg, 255,255,255),0.1)'}`,
        }),
      }}
    >
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        {copied
          ? <polyline points="20 6 9 17 4 12"/>
          : <><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></>
        }
      </svg>
      {copied ? t('Tersalin ✓') : label}
    </button>
  );
};

/* Terjemah jawaban + kata kunci + cara hafal + rujukan, dari satu teks penjelasan. */
const TerjemahJawaban = ({ teks }) => {
  // Di layar lebar terjemah duduk di samping jawaban; di HP dilipat supaya jawabannya dulu yang terbaca.
  const [lebar] = useState(() => !!window.matchMedia?.('(min-width: 900px)').matches);
  return (
    <details className="sj-terjemah" open={lebar}>
      <summary>{t('Terjemah jawaban')}</summary>
      <SoalTeks lines={barisJawaban(teks)} fontSize={13} lineHeight={1.55}/>
    </details>
  );
};

const BekalHafal = ({ p }) => (
  <div className="sj-bekal">
    {p.kunci.length > 0 && (
      <dl className="sj-kunci" aria-label={t('Kata kunci')}>
        {p.kunci.map((k, i) => (
          <div key={i}><dt dir="rtl" lang="ar">{k.ar}</dt><dd><AiInline text={k.arti}/></dd></div>
        ))}
      </dl>
    )}
    {p.hafal && <p className="sj-hafal"><b>{t('Cara hafal')}</b> <AiInline text={p.hafal}/></p>}
    {(p.catatan || p.rujukan) && (
      <p className="sj-kecil">
        {p.catatan && <span><AiInline text={p.catatan}/></span>}
        {p.rujukan && <span>{t('Rujukan')}: <AiInline text={p.rujukan}/></span>}
      </p>
    )}
  </div>
);

const SoalDetailPage = () => {
  const { session } = useAuth();
  const toast = useToast();

  // Akun gratis diperlakukan seperti pengunjung: jawaban lengkap khusus member Library.
  const isMember = !!window.isPaidMember?.();

  const path    = window.location.hash.slice(1);
  const idMatch = path.match(/^\/soal-detail\/([^?]+)/);
  const soalId  = idMatch ? idMatch[1] : null;

  const [soal, setSoal]         = useState(null);
  const [loading, setLoading]   = useState(true);
  const [notFound, setNotFound] = useState(false);

  const EM = '#3ecf8e';

  useEffect(() => {
    if (!soalId) { setNotFound(true); setLoading(false); return; }
    (async () => {
      try {
        const cfg = await fetch('/api/config').then(r => r.json());
        const supabaseUrl = cfg.supabaseUrl || '';
        const anonKey     = cfg.supabaseAnonKey || '';
        if (!supabaseUrl || !anonKey) { setNotFound(true); setLoading(false); return; }
        const r = await fetch(
          `${supabaseUrl}/rest/v1/bank_soal?id=eq.${encodeURIComponent(soalId)}&status=eq.approved&select=id,fakultas,maddah_nama,tingkat,tahun,fashl,soal,arti_soal,jawaban,penjelasan`,
          { headers: { apikey: anonKey, Authorization: `Bearer ${anonKey}` } }
        );
        const data = await r.json();
        if (Array.isArray(data) && data.length > 0) {
          setSoal(data[0]);
        } else {
          setNotFound(true);
        }
      } catch {
        setNotFound(true);
      } finally {
        setLoading(false);
      }
    })();
  }, [soalId]);

  const soalBlocks = React.useMemo(() => {
    if (!soal?.soal) return [];
    if (soal.soal.includes('[SOAL_ARAB]')) {
      // Mulai dari penanda pertama: teks sebelumnya (sisa judul AI dsb.) bukan soal.
      return soal.soal.split('[SOAL_ARAB]').slice(1).filter(b => b.trim()).map(block => {
        const parts = block.split('[ARTI]');
        return { arab: parts[0]?.trim() || '', arti: parts[1]?.trim() || '' };
      });
    }
    return [{ arab: soal.soal.trim(), arti: '' }];
  }, [soal?.soal]);

  if (!session) { navigate('/'); return null; }

  const buildPromptJawaban = (nomorSoal, arabSoal, artiSoal) => (soal ? buildJawabanPrompt({
    maddah: soal.maddah_nama, fakultas: soal.fakultas, tingkat: soal.tingkat, tahun: soal.tahun, fashl: soal.fashl,
    nomor: nomorSoal, arab: arabSoal, arti: artiSoal,
  }) : '');

  const jawabanArr = Array.isArray(soal?.jawaban)    ? soal.jawaban    : [];
  const artiArr    = Array.isArray(soal?.arti_soal)  ? soal.arti_soal  : [];
  const penjArr    = Array.isArray(soal?.penjelasan) ? soal.penjelasan : [];
  const totalSoal  = Math.max(soalBlocks.length, jawabanArr.length, 1);

  if (loading) {
    return (
      <div className="page-enter">
        <div className="container-x py-20 text-center">
          <div style={{ fontSize: 13, color: 'var(--t-4, #666)' }}>{t('Memuat soal...')}</div>
        </div>
      </div>
    );
  }

  if (notFound || !soal) {
    return (
      <div className="page-enter">
        <div className="container-x py-20 text-center">
          <div className="arabic-display text-gold-300 text-3xl mb-4" style={{ direction: 'rtl' }}>تَلْقِيح</div>
          <p className="text-ink-muted mb-2">{t('Soal tidak ditemukan.')}</p>
          <button
            onClick={() => navigate('/siap-imtihan')}
            className="btn btn-ghost text-sm px-4 py-2">
            {t('← Kembali ke Siap Imtihan')}
          </button>
        </div>
      </div>
    );
  }

  const fashlStr = soal.fashl === 'awwal' ? 'Fashl Awwal' : 'Fashl Tsani';

  const fakultas = (typeof FACULTIES !== 'undefined' ? FACULTIES : []).find(f => f.id === soal.fakultas)?.label || soal.fakultas;
  const adaKosong = Array.from({ length: totalSoal }).some((_, i) => !jawabanArr[i]);
  const latihan = (
    <div className="sj-latihan">
      <div>
        <b>{t('Mau latihan lengkap?')}</b>
        {' '}{t('Salin semua prompt sekaligus lalu paste ke AI.')}
      </div>
      <CopyPromptButton
        label={t('Salin Semua Prompt')}
        onCopy={() => {
          const allPrompts = Array.from({ length: totalSoal }).map((_, i) => {
            const block = soalBlocks[i] || { arab: '', arti: '' };
            const arti  = artiArr[i]    || block.arti || '';
            return `${'='.repeat(40)}\n${buildPromptJawaban(i + 1, block.arab, arti)}`;
          }).join('\n\n');
          navigator.clipboard.writeText(allPrompts);
          toast?.push?.(t('Semua prompt tersalin — paste ke AI'));
        }}
        EM={EM}
        variant={adaKosong ? 'solid' : 'outline'}
      />
    </div>
  );

  return (
    <div className="page-enter">

      {/* ── Header ── */}
      <section className="relative pt-4 md:pt-8 pb-4 md:pb-5 overflow-hidden">
        <GlowBlob color="rgba(62,207,142,0.18)" size={500} top={-150} right={-100}/>
        <div className="container-x relative">
          <button
            onClick={() => navigate('/siap-imtihan')}
            className="text-sm text-ink-soft hover:text-ink inline-flex items-center gap-2 mb-2"
            style={{ minHeight: 40 }}>
            {t('← Siap Imtihan')}
          </button>
          <h1 className="font-display text-2xl md:text-3xl font-semibold text-ink">
            {soal.maddah_nama}
          </h1>
          <div className="text-sm text-ink-muted mt-1">
            {[fakultas, soal.tingkat && t('Tingkat {n}', { n: soal.tingkat }), soal.tahun, fashlStr, t('{n} soal', { n: totalSoal })].filter(Boolean).join(' · ')}
          </div>
        </div>
      </section>

      {/* ── Daftar Soal ── */}
      <section className="container-x pb-20">
        {adaKosong && latihan}

        <div className="space-y-4">
          {Array.from({ length: totalSoal }).map((_, i) => {
            const block   = soalBlocks[i] || { arab: '', arti: '' };
            const jawaban = jawabanArr[i] || '';
            const arti    = artiArr[i]    || block.arti || '';
            const penj    = isMember ? (penjArr[i] || '') : '';
            const bagian  = pecahPenjelasan(penj);
            const blurJawaban = !isMember && !!jawaban;
            const previewWord = blurJawaban
              ? jawaban.split(' ').slice(0, Math.min(60, Math.max(4, Math.floor(jawaban.split(' ').length * 0.28)))).join(' ') + '…'
              : '';
            const salinPrompt = () => {
              navigator.clipboard.writeText(buildPromptJawaban(i + 1, block.arab, arti));
              toast?.push?.(t('Prompt Soal {nomor} tersalin — paste ke AI', { nomor: i + 1 }));
            };

            return (
              <article key={i} className="card-glass sj-kartu" aria-label={t('SOAL {nomor}', { nomor: i + 1 })}>
                <div className="sj-soal">
                  <span className="sj-nomor" aria-hidden="true">{i + 1}</span>
                  <div className="sj-soal-isi">
                    {block.arab && <SoalTeks text={block.arab} rtl fontSize={16} lineHeight={1.75}/>}
                    {arti && (
                      <details className="sj-arti" open={!block.arab}>
                        <summary>{t('Arti soal')}</summary>
                        <SoalTeks text={arti} fontSize={13} lineHeight={1.6}/>
                      </details>
                    )}
                  </div>
                </div>

                {blurJawaban && (
                  <div className="sj-kunci-member">
                    <div dir="rtl" lang="ar" aria-hidden="true" className="sj-buram">{previewWord}</div>
                    <div className="sj-gembok">
                      <b>{t('Jawaban lengkap untuk member')}</b>
                      <button onClick={() => window.dispatchEvent(new CustomEvent('talqeeh:open-join', { detail: { plan: 'library' } }))}>
                        {t('Gabung Member →')}
                      </button>
                    </div>
                  </div>
                )}

                {jawaban && isMember && (
                  <>
                    <div className={bagian ? 'sj-dua' : undefined}>
                      <div className="sj-jawaban" lang="ar">
                        <SoalTeks rtl lines={barisJawaban(plainAi(jawaban))} fontSize="var(--sj-arab)" lineHeight={1.82}/>
                      </div>
                      {bagian && <TerjemahJawaban teks={bagian.terjemah}/>}
                    </div>
                    {bagian ? <BekalHafal p={bagian}/> : penj && (
                      <div className="sj-lama"><AiInline text={penj}/></div>
                    )}
                    <div className="sj-aksi">
                      <RunInTalqeehButton autoSend
                        getText={() => `${buildPromptJawaban(i + 1, block.arab, arti)}\n\nJawaban resmi dari bank soal (jadikan acuan, jelaskan lebih dalam bila perlu):\n${jawaban}`}
                        title={t('Tanya soal {nomor}', { nomor: i + 1 })} source="Bank Soal"
                        label={t('✨ Tanya AI Partner soal ini')} className="text-xs px-3 py-2 rounded-lg border justify-center"/>
                    </div>
                  </>
                )}

                {!jawaban && (
                  <div className="sj-kosong">
                    <p>{t('Jawaban belum tersedia — gunakan prompt di bawah untuk dapat jawaban dari AI sekarang.')}</p>
                    <div className="sj-aksi">
                      <RunInTalqeehButton autoSend
                        getText={() => buildPromptJawaban(i + 1, block.arab, arti)}
                        title={t('Jawaban Soal {nomor}', { nomor: i + 1 })} source="Bank Soal"
                        label={t('✨ Jawab Soal {nomor} di AI Partner', { nomor: i + 1 })}
                        className="text-xs px-3 py-2 rounded-lg border justify-center"/>
                      <CopyPromptButton label={t('Salin prompt')} onCopy={salinPrompt} EM={EM}/>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>

        {!adaKosong && latihan}
      </section>
    </div>
  );
};

Object.assign(window, { SoalDetailPage, buildJawabanPrompt, JAWABAN_RULES });
