import React, { useState, useEffect } from 'react';
import { t } from '../i18n.js';
import { parseSoalLines, countSoalBlocks } from '../soal-format.js';

/* ── Helper: strip markdown dari teks Arab (untuk prompt & cuplikan) ── */
const cleanArab = (teks) => {
  if (!teks) return '';
  return teks
    .replace(/\r/g, '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/\[([^\]]*)\]/g, '$1')
    .replace(/#{1,6}\s*/g, '')
    .replace(/\n{2,}/g, '\n')
    .trim();
};

/* ── Teks soal berformat: judul tebal, isi tipis, nilai jadi label kecil ── */
const SoalTeks = ({ text, rtl }) => {
  const lines = parseSoalLines(text);
  const base = rtl
    ? { fontSize: 17, lineHeight: 2, fontFamily: '"Scheherazade New","Noto Naskh Arabic","Traditional Arabic",serif' }
    : { fontSize: 14, lineHeight: 1.7 };
  const Marks = ({ marks }) => marks.map((m, i) => (
    <span key={i} style={{
      display: 'inline-block', marginInlineStart: 8, padding: '0 8px', borderRadius: 99,
      fontSize: rtl ? 13 : 11, lineHeight: rtl ? '22px' : '20px', fontWeight: 600, verticalAlign: 'middle',
      color: 'var(--a-green, #3ecf8e)', background: 'rgba(62,207,142,0.1)', fontFamily: 'inherit',
    }}>{m}</span>
  ));
  return (
    <div dir={rtl ? 'rtl' : 'ltr'} style={{ ...base, textAlign: rtl ? 'right' : 'left' }}>
      {lines.map((l, i) => {
        if (l.type === 'heading') return (
          <div key={i} style={{ fontWeight: 700, color: 'var(--t-1, #fff)', fontSize: rtl ? 18 : 14.5, marginTop: i ? (rtl ? 12 : 14) : 0, marginBottom: 2 }}>
            {l.text}<Marks marks={l.marks} />
          </div>
        );
        if (l.type === 'item') return (
          <div key={i} style={{ display: 'flex', gap: 8, fontWeight: 400, color: 'var(--t-2, #cfcac0)', paddingInlineStart: rtl ? 6 : 4, marginTop: rtl ? 0 : 3 }}>
            <span style={{ fontWeight: 700, color: 'var(--a-green, #3ecf8e)', flexShrink: 0, minWidth: rtl ? 22 : 18 }}>{l.marker}</span>
            <span>{l.text}<Marks marks={l.marks} /></span>
          </div>
        );
        return (
          <div key={i} style={{ fontWeight: 400, color: 'var(--t-2, #cfcac0)', marginTop: rtl ? 0 : 3 }}>
            {l.text}<Marks marks={l.marks} />
          </div>
        );
      })}
    </div>
  );
};

/* ── Tombol salin prompt (state sendiri, jangan pakai hook di dalam map) ── */
const SalinButton = ({ getText }) => {
  const [copied, setCopied] = React.useState(false);
  return (
    <button
      onClick={() => {
        navigator.clipboard.writeText(getText());
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      }}
      style={{
        display: 'flex', alignItems: 'center', gap: 6,
        padding: '6px 14px', borderRadius: 8,
        fontSize: 12, fontWeight: 700, cursor: 'pointer',
        transition: 'all 0.2s',
        border: copied ? '1px solid rgba(62,207,142,0.5)' : '1px solid rgba(62,207,142,0.25)',
        background: copied ? 'rgba(62,207,142,0.15)' : 'rgba(62,207,142,0.06)',
        color: copied ? '#3ecf8e' : '#aaa',
      }}
    >
      {copied ? t('✅ Tersalin') : t('📋 Salin Prompt Jawaban')}
    </button>
  );
};

const getFirstSoal = (raw) => {
  if (!raw) return '';
  let s = raw.includes('[SOAL_ARAB]')
    ? (raw.split('[SOAL_ARAB]').slice(1).filter(b => b.trim())[0] || '').split('[ARTI]')[0]
    : raw.split('\n').find(l => l.trim()) || '';
  return cleanArab(s).slice(0, 120);
};

/* ── Modal detail soal ── */
const SoalModal = ({ group, onClose }) => {
  const [progress, setProgress] = React.useState({});
  const isMember = !!(typeof window !== 'undefined' && window.isPaidMember?.());

  React.useEffect(() => {
    if (!group || !isMember) return;
    window.sbLoadSoalProgress?.().then(map => { if (map) setProgress(map); });
  }, [group?.key]);

  const markSoal = (soalKey, status) => {
    setProgress(p => ({ ...p, [soalKey]: status }));
    window.sbSaveSoalProgress?.(soalKey, status).catch(() => {});
  };

  if (!group) return null;
  const EM = '#3ecf8e';

  const allSoal = group.soalList || [];
  const allBlocks = allSoal.flatMap((soal, si) => {
    const blocks = soal.soal?.includes('[SOAL_ARAB]')
      ? soal.soal.split('[SOAL_ARAB]').slice(1).filter(b => b.trim()).map(b => {
          const parts = b.split('[ARTI]');
          return {
            raw: parts[0]?.trim() || '',
            arab: cleanArab(parts[0]?.trim()),
            arti: parts[1]?.replace(/^---\s*/m, '').trim() || '',
          };
        })
      : [{ raw: soal.soal?.trim() || '', arab: cleanArab(soal.soal?.trim()), arti: '' }];
    return blocks.map((block, bi) => ({ si, bi, soal, block, blocksLength: blocks.length }));
  });
  const groupSoalKeys = allBlocks.map(({ soal, bi }) => `${soal.id}-${bi}`);
  const pahamCount = groupSoalKeys.filter(k => progress[k] === 'paham').length;

  const buildPrompt = (arab, arti, nomor) =>
`Aku mahasiswa Al-Azhar mempersiapkan jawaban ujian.

Mata kuliah : ${group.maddah_nama}
Tahun / Fashl: ${group.tahun} · ${group.fashl === 'awwal' ? 'Fashl Awwal' : 'Fashl Tsani'}
Nomor soal  : ${nomor}

Soal:
${arab}
${arti ? `\nTerjemahan: ${arti}` : ''}

Bantu aku menyusun jawaban ideal:
1. Ta'rif — definisi istilah kunci (Arab + terjemah + harakat)
2. Jawaban inti — gaya imtihan Al-Azhar, padat, terstruktur
3. Dalil — teks Arab (harakat) + terjemah + sumber
4. Poin penguat — 2-3 hal yang biasanya dituntut dosen
5. Yang sering keliru — kesalahan umum mahasiswa

Bahasa pengantar: Indonesia akademik. Istilah teknis tetap Arab.`;

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, zIndex: 9999,
        background: 'rgba(0,0,0,0.85)',
        backdropFilter: 'blur(8px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: '16px',
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          width: '100%', maxWidth: 680,
          maxHeight: '88vh',
          background: '#0e0e0e',
          borderRadius: 20,
          border: '1px solid rgba(62,207,142,0.2)',
          boxShadow: '0 40px 120px rgba(0,0,0,0.8)',
          display: 'flex', flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Modal Header */}
        <div style={{
          padding: '18px 24px',
          borderBottom: '1px solid rgba(var(--fg, 255,255,255),0.07)',
          background: 'rgba(62,207,142,0.04)',
          display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start',
          flexShrink: 0,
        }}>
          <div>
            <div style={{ fontSize: 10, color: EM, fontWeight: 700, letterSpacing: 1.5, marginBottom: 6 }}>
              {t('BANK SOAL IMTIHAN')}
            </div>
            <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--t-1, #fff)', marginBottom: 4 }}>
              {group.maddah_nama}
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <span style={{
                fontSize: 11, color: 'var(--t-3, #888)',
                background: 'rgba(var(--fg, 255,255,255),0.05)',
                padding: '3px 10px', borderRadius: 99,
                border: '1px solid rgba(var(--fg, 255,255,255),0.08)',
              }}>
                {group.tahun}
              </span>
              <span style={{
                fontSize: 11, color: 'var(--t-3, #888)',
                background: 'rgba(var(--fg, 255,255,255),0.05)',
                padding: '3px 10px', borderRadius: 99,
                border: '1px solid rgba(var(--fg, 255,255,255),0.08)',
              }}>
                {group.fashl === 'awwal' ? 'Fashl Awwal' : 'Fashl Tsani'}
              </span>
              <span style={{
                fontSize: 11, color: EM,
                background: 'rgba(62,207,142,0.1)',
                padding: '3px 10px', borderRadius: 99,
                border: '1px solid rgba(62,207,142,0.2)',
                fontWeight: 700,
              }}>
                {t('{n} soal', { n: allBlocks.length })}
              </span>
              {isMember && pahamCount > 0 && (
                <span style={{
                  fontSize: 11, color: 'var(--a-amber, #ffb84d)',
                  background: 'rgba(255,184,77,0.1)',
                  padding: '3px 10px', borderRadius: 99,
                  border: '1px solid rgba(255,184,77,0.2)',
                  fontWeight: 700,
                }}>
                  {t('{a}/{b} paham', { a: pahamCount, b: groupSoalKeys.length })}
                </span>
              )}
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              width: 36, height: 36, borderRadius: 10,
              border: '1px solid rgba(var(--fg, 255,255,255),0.1)',
              background: 'rgba(var(--fg, 255,255,255),0.05)',
              color: 'var(--t-3, #888)', cursor: 'pointer', fontSize: 18,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              flexShrink: 0,
            }}
          >×</button>
        </div>

        {/* Modal Body */}
        <div style={{ overflowY: 'auto', flex: 1, padding: '24px' }}>
          {allBlocks.map(({ si, bi, soal, block, blocksLength }, idx) => {
              const nomor = idx + 1;

              const soalKey = `${soal.id}-${bi}`;
              const soalStatus = progress[soalKey];

              return (
                <div key={soalKey} style={{
                  marginBottom: 28,
                  paddingBottom: 28,
                  borderBottom: (si < allSoal.length - 1 || bi < blocksLength - 1)
                    ? '1px solid rgba(var(--fg, 255,255,255),0.06)' : 'none',
                }}>
                  {/* Nomor soal */}
                  <div style={{
                    display: 'flex', justifyContent: 'space-between',
                    alignItems: 'center', marginBottom: 14, gap: 12,
                    flexWrap: 'wrap',
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{
                        width: 28, height: 28, borderRadius: 8,
                        background: 'rgba(62,207,142,0.15)',
                        border: '1px solid rgba(62,207,142,0.3)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: 13, fontWeight: 800, color: 'var(--a-green, #3ecf8e)',
                        flexShrink: 0,
                      }}>{nomor}</div>
                      <span style={{ fontSize: 11, color: 'var(--t-4, #555)', fontWeight: 600, letterSpacing: 0.5 }}>
                        {t('SOAL {nomor}', { nomor })}
                      </span>
                      {soalStatus === 'paham' && (
                        <span style={{ fontSize: 11, color: 'var(--a-green, #3ecf8e)' }}>{t('✅ Paham')}</span>
                      )}
                      {soalStatus === 'belum' && (
                        <span style={{ fontSize: 11, color: 'var(--a-amber, #ffb84d)' }}>{t('🤔 Masih bingung')}</span>
                      )}
                    </div>

                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {/* Minta jawaban langsung ke AI Partner (Tanya AI): soal terkirim otomatis, jawaban mulai ditulis */}
                    <button
                      data-ask-ai
                      onClick={() => window.askAiForSoal?.(
                        window.buildJawabanPrompt
                          ? window.buildJawabanPrompt({ maddah: group.maddah_nama, fakultas: group.fakultas, tingkat: group.tingkat, tahun: group.tahun, fashl: group.fashl, nomor, arab: block.arab, arti: block.arti })
                          : buildPrompt(block.arab, block.arti, nomor),
                        { title: t('Jawaban Soal {nomor} — {maddah}', { nomor, maddah: group.maddah_nama }), source: 'Bank Soal' },
                      )}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 6,
                        padding: '6px 14px', borderRadius: 8,
                        fontSize: 12, fontWeight: 800, cursor: 'pointer',
                        border: '1px solid rgba(62,207,142,0.6)', background: '#3ecf8e', color: '#04140c',
                      }}
                    >
                      {t('✨ Jawab di AI Partner')}
                    </button>
                    {/* Tombol salin prompt */}
                    <SalinButton getText={() => buildPrompt(block.arab, block.arti, nomor)} />
                    </div>
                  </div>

                  {/* Soal Arab */}
                  {block.raw && (
                    <div style={{
                      background: 'rgba(var(--fg, 255,255,255),0.03)',
                      border: '1px solid rgba(var(--fg, 255,255,255),0.08)',
                      borderRadius: 12, padding: '16px 20px',
                      marginBottom: 14,
                    }}>
                      <SoalTeks text={block.raw} rtl />
                    </div>
                  )}

                  {/* Arti / Terjemahan — dirender sebagai markdown */}
                  {block.arti && (
                    <div style={{
                      borderLeft: '3px solid rgba(62,207,142,0.35)',
                      paddingLeft: 16,
                      paddingTop: 4,
                      paddingBottom: 4,
                    }}>
                      <div style={{
                        fontSize: 10, fontWeight: 700, color: 'var(--a-green, #3ecf8e)',
                        letterSpacing: 1, marginBottom: 10,
                      }}>
                        {t('TERJEMAHAN')}
                      </div>
                      <SoalTeks text={block.arti} />
                    </div>
                  )}

                  {/* Self-check — cuma buat member (butuh member_code buat sync) */}
                  {isMember && (
                    <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
                      <button
                        onClick={() => markSoal(soalKey, 'paham')}
                        style={{
                          padding: '6px 14px', borderRadius: 8,
                          fontSize: 12, fontWeight: 700, cursor: 'pointer',
                          border: soalStatus === 'paham' ? '1px solid rgba(62,207,142,0.6)' : '1px solid rgba(var(--fg, 255,255,255),0.1)',
                          background: soalStatus === 'paham' ? 'rgba(62,207,142,0.15)' : 'rgba(var(--fg, 255,255,255),0.04)',
                          color: soalStatus === 'paham' ? '#3ecf8e' : '#888',
                        }}
                      >{t('✅ Paham')}</button>
                      <button
                        onClick={() => markSoal(soalKey, 'belum')}
                        style={{
                          padding: '6px 14px', borderRadius: 8,
                          fontSize: 12, fontWeight: 700, cursor: 'pointer',
                          border: soalStatus === 'belum' ? '1px solid rgba(255,184,77,0.6)' : '1px solid rgba(var(--fg, 255,255,255),0.1)',
                          background: soalStatus === 'belum' ? 'rgba(255,184,77,0.15)' : 'rgba(var(--fg, 255,255,255),0.04)',
                          color: soalStatus === 'belum' ? '#ffb84d' : '#888',
                        }}
                      >{t('🤔 Masih Bingung')}</button>
                    </div>
                  )}
                </div>
              );
          })}

          {/* CTA login */}
          <div style={{
            marginTop: 8, padding: '20px',
            background: 'rgba(62,207,142,0.05)',
            border: '1px solid rgba(62,207,142,0.18)',
            borderRadius: 14, textAlign: 'center',
          }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--t-1, #fff)', marginBottom: 6 }}>
              {t('🔒 Jawaban lengkap ada di paket Library')}
            </div>
            <div style={{ fontSize: 13, color: 'var(--t-3, #888)', marginBottom: 16, lineHeight: 1.6 }}>
              {t('Prompt jawaban lengkap, arti soal, dan semua soal dari maddah lainnya terbuka untuk member — sekali bayar {harga}, berlaku selamanya.', { harga: LIBRARY_PRICE })}
            </div>
            <button
              onClick={() => window.dispatchEvent(new CustomEvent('talqeeh:open-join', { detail: { plan: 'library' } }))}
              style={{
                display: 'inline-block', padding: '11px 28px', borderRadius: 11,
                background: '#3ecf8e', color: '#000', border: 'none', cursor: 'pointer',
                fontWeight: 800, fontSize: 14,
              }}>
              {t('Gabung Member →')}
            </button>
            <div style={{ fontSize: 12, color: 'var(--t-3, #777)', marginTop: 12 }}>
              {t('Sudah member?')}{' '}
              <button onClick={() => window.dispatchEvent(new CustomEvent('talqeeh:open-login'))}
                style={{ color: 'var(--a-green, #3ecf8e)', background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline', fontSize: 12 }}>
                {t('Masuk dengan Google')}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ── Halaman utama ── */
export default function BankSoalPublikPage() {
  const [soalList, setSoalList] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [filter, setFilter]     = useState({ tahun: '', maddah: '' });
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    fetch('/api/config')
      .then(r => r.json())
      .then(({ supabaseUrl, supabaseAnonKey }) => {
        if (!supabaseUrl) { setLoading(false); return; }
        return fetch(
          `${supabaseUrl}/rest/v1/bank_soal?status=eq.approved&select=id,maddah_nama,fakultas,tingkat,tahun,fashl,soal,arti_soal&order=approved_at.desc&limit=200`,
          { headers: { apikey: supabaseAnonKey, Authorization: `Bearer ${supabaseAnonKey}` } }
        );
      })
      .then(r => r?.json())
      .then(data => {
        if (Array.isArray(data)) setSoalList(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const tahunList  = [...new Set(soalList.map(s => s.tahun).filter(Boolean))].sort().reverse();
  const maddahList = [...new Set(
    soalList
      .filter(s => !filter.tahun || s.tahun === filter.tahun)
      .map(s => s.maddah_nama).filter(Boolean)
  )].sort();

  const filtered = soalList.filter(s =>
    (!filter.tahun  || s.tahun === filter.tahun) &&
    (!filter.maddah || s.maddah_nama === filter.maddah)
  );

  /* Group by fakultas + tingkat + maddah + tahun + fashl — maddah yang sama di fakultas lain tetap paket terpisah */
  const groups = Object.values(
    filtered.reduce((acc, soal) => {
      const key = `${soal.fakultas}|${soal.tingkat || ''}|${soal.maddah_nama}|${soal.tahun}|${soal.fashl}`;
      if (!acc[key]) acc[key] = {
        key, maddah_nama: soal.maddah_nama,
        fakultas: soal.fakultas, tingkat: soal.tingkat, tahun: soal.tahun,
        fashl: soal.fashl, count: 0, soalList: [],
      };
      acc[key].count += countSoalBlocks(soal.soal);
      acc[key].soalList.push(soal);
      return acc;
    }, {})
  );

  const EM = '#3ecf8e';

  // Yang dibuka gratis adalah kelompok soal (maddah + tahun + fashl), bukan butir soal.
  // Anggota berbayar (bukan akun gratis) membuka semua paket; selain itu hanya 2 paket pertama.
  const paidMember = !!window.isPaidMember?.();
  const MAX_FREE = paidMember ? Infinity : 2;
  const freePacks = Math.min(MAX_FREE, groups.length);

  /* Label fakultas */
  const fakultasLabel = (f) => {
    const map = {
      ushuluddin: 'Ushuluddin',
      syariah: 'Syariah',
      lughah: "Lughah 'Arabiyah",
      dirasat: 'Dirasat Islamiyah',
      'dirasat-banin': 'Dirasat Islamiyah Banin',
      dakwah: 'Dakwah',
      umum: t('Umum'),
    };
    return map[f?.toLowerCase()] || f || t('Umum');
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-0, #0c0c0c)' }}>
      {/* Hero header */}
      <div style={{
        padding: '48px 24px 32px',
        textAlign: 'center',
        borderBottom: '1px solid rgba(var(--fg, 255,255,255),0.06)',
        background: 'linear-gradient(to bottom, rgba(62,207,142,0.06), transparent)',
      }}>
        <div style={{
          fontSize: 11, fontWeight: 700, letterSpacing: 2,
          color: EM, marginBottom: 12,
        }}>
          {t('BANK SOAL IMTIHAN')}
        </div>
        <h1 style={{
          fontSize: 'clamp(28px,5vw,42px)', fontWeight: 800,
          color: 'var(--t-1, #fff)', margin: '0 0 10px',
          fontFamily: '"DM Sans",sans-serif', lineHeight: 1.15,
        }}>
          {t('Soal Ujian Al-Azhar')}
        </h1>
        <p style={{
          fontSize: 15, color: 'var(--t-3, #888)', margin: '0 auto 24px',
          maxWidth: 480, lineHeight: 1.7,
        }}>
          {t('Koleksi soal tahriri dari Masisir untuk Masisir.')}<br/>
          {paidMember ? t('Semua paket soal terbuka untukmu sebagai member Talqeeh.') : t('{n} paket soal pertama bisa dilihat gratis — sisanya untuk member Talqeeh.', { n: MAX_FREE })}
        </p>

        {/* Filter */}
        <div style={{
          display: 'flex', gap: 10, justifyContent: 'center',
          flexWrap: 'wrap', maxWidth: 560, margin: '0 auto',
        }}>
          <select
            value={filter.tahun}
            onChange={e => setFilter(f => ({ ...f, tahun: e.target.value, maddah: '' }))}
            style={{
              padding: '9px 14px', borderRadius: 10, fontSize: 13,
              border: '1px solid rgba(var(--fg, 255,255,255),0.12)',
              background: 'var(--bg-3, #1a1a1a)', color: filter.tahun ? '#fff' : '#666',
              minWidth: 140, cursor: 'pointer',
            }}
          >
            <option value="">{t('Semua Tahun')}</option>
            {tahunList.map(th => <option key={th} value={th}>{th}</option>)}
          </select>

          <select
            value={filter.maddah}
            onChange={e => setFilter(f => ({ ...f, maddah: e.target.value }))}
            style={{
              padding: '9px 14px', borderRadius: 10, fontSize: 13,
              border: '1px solid rgba(var(--fg, 255,255,255),0.12)',
              background: 'var(--bg-3, #1a1a1a)', color: filter.maddah ? '#fff' : '#666',
              minWidth: 200, cursor: 'pointer',
            }}
          >
            <option value="">{t('Semua Maddah')}</option>
            {maddahList.map(m => <option key={m} value={m}>{m}</option>)}
          </select>

          {(filter.tahun || filter.maddah) && (
            <button
              onClick={() => setFilter({ tahun: '', maddah: '' })}
              style={{
                padding: '9px 14px', borderRadius: 10, fontSize: 13,
                border: '1px solid rgba(var(--fg, 255,255,255),0.1)',
                background: 'transparent', color: 'var(--t-4, #666)', cursor: 'pointer',
              }}
            >{t('✕ Reset')}</button>
          )}
        </div>
      </div>

      {/* Content */}
      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '32px 24px 80px' }}>

        {/* Summary */}
        {!loading && groups.length > 0 && (
          <div style={{
            fontSize: 12, color: 'var(--t-4, #555)', marginBottom: 20,
            display: 'flex', alignItems: 'center', gap: 6,
          }}>
            <span style={{
              display: 'inline-block', width: 6, height: 6,
              borderRadius: '50%', background: EM,
            }}/>
            {paidMember ? t('{n} soal dalam {p} paket · semua terbuka', { n: filtered.length, p: groups.length }) : t('{n} soal dalam {p} paket · {g} paket gratis · {m} paket untuk member', { n: filtered.length, p: groups.length, g: freePacks, m: groups.length - freePacks })}
          </div>
        )}

        {/* Grid */}
        {loading ? (
          <div
            className="bank-soal-grid"
            style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14 }}
          >
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} style={{
                height: 140, borderRadius: 14,
                background: 'rgba(var(--fg, 255,255,255),0.03)',
                border: '1px solid rgba(var(--fg, 255,255,255),0.06)',
                animation: 'pulse 1.5s ease-in-out infinite',
              }}/>
            ))}
          </div>
        ) : groups.length === 0 ? (
          <div style={{
            textAlign: 'center', padding: '64px 20px',
            color: 'var(--t-4, #555)', fontSize: 14,
          }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>📭</div>
            {t('Belum ada soal untuk filter ini.')}
          </div>
        ) : (
          <>
            {(() => {
              const visibleGroups = groups.slice(0, MAX_FREE);
              const lockedGroups  = groups.slice(MAX_FREE);
              return (
                <>
                  <div className="bank-soal-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14 }}>
                    {/* Paket soal gratis — bisa diklik normal */}
                    {visibleGroups.map(group => (
                      <div
                        key={group.key}
                        onClick={() => setSelected(group)}
                        style={{
                          borderRadius: 14, padding: '18px 18px 16px',
                          background: 'var(--bg-1, #111)',
                          border: '1px solid rgba(var(--fg, 255,255,255),0.08)',
                          cursor: 'pointer',
                          transition: 'all 0.18s ease',
                          display: 'flex', flexDirection: 'column',
                          position: 'relative', overflow: 'hidden',
                        }}
                        onMouseEnter={e => {
                          e.currentTarget.style.border = '1px solid rgba(62,207,142,0.4)';
                          e.currentTarget.style.transform = 'translateY(-2px)';
                        }}
                        onMouseLeave={e => {
                          e.currentTarget.style.border = '1px solid rgba(var(--fg, 255,255,255),0.08)';
                          e.currentTarget.style.transform = 'translateY(0)';
                        }}
                      >
                        <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--t-4, #555)', marginBottom: 10, textTransform: 'uppercase' }}>
                          {fakultasLabel(group.fakultas)}{group.tingkat ? ` · ${t('Tingkat {n}', { n: group.tingkat })}` : ''}
                        </div>
                        <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--t-1, #fff)', lineHeight: 1.35, marginBottom: 6, flex: 1 }}>
                          {group.maddah_nama}
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--t-4, #666)', marginBottom: 14 }}>
                          {group.tahun} · {group.fashl === 'awwal' ? 'Fashl Awwal' : 'Fashl Tsani'}
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 12, borderTop: '1px solid rgba(var(--fg, 255,255,255),0.06)' }}>
                          <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--a-green, #3ecf8e)', display: 'flex', alignItems: 'center', gap: 5 }}>
                            <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#3ecf8e', display: 'inline-block' }}/>
                            {t('{n} soal', { n: group.count })}
                          </span>
                          <span style={{ fontSize: 11, color: 'var(--t-4, #444)' }}>{t('Lihat →')}</span>
                        </div>
                      </div>
                    ))}

                    {/* Soal yang di-lock */}
                    {lockedGroups.map(group => (
                      <div
                        key={group.key}
                        onClick={() => {
                          document.getElementById('cta-login')?.scrollIntoView({ behavior: 'smooth' });
                        }}
                        style={{
                          borderRadius: 14, padding: '18px 18px 16px',
                          background: 'rgba(var(--fg, 255,255,255),0.02)',
                          border: '1px solid rgba(var(--fg, 255,255,255),0.05)',
                          cursor: 'pointer',
                          display: 'flex', flexDirection: 'column',
                          position: 'relative', overflow: 'hidden',
                          filter: 'saturate(0)',
                          opacity: 0.5,
                          transition: 'all 0.18s ease',
                        }}
                        onMouseEnter={e => {
                          e.currentTarget.style.opacity = '0.7';
                          e.currentTarget.style.border = '1px solid rgba(62,207,142,0.2)';
                        }}
                        onMouseLeave={e => {
                          e.currentTarget.style.opacity = '0.5';
                          e.currentTarget.style.border = '1px solid rgba(var(--fg, 255,255,255),0.05)';
                        }}
                      >
                        {/* Lock overlay */}
                        <div style={{
                          position: 'absolute', top: 10, right: 10,
                          width: 24, height: 24, borderRadius: 6,
                          background: 'rgba(var(--fg, 255,255,255),0.06)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: 12,
                        }}>🔒</div>

                        <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--t-4, #444)', marginBottom: 10, textTransform: 'uppercase' }}>
                          {fakultasLabel(group.fakultas)}{group.tingkat ? ` · ${t('Tingkat {n}', { n: group.tingkat })}` : ''}
                        </div>
                        <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--t-3, #888)', lineHeight: 1.35, marginBottom: 6, flex: 1 }}>
                          {group.maddah_nama}
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--t-4, #444)', marginBottom: 14 }}>
                          {group.tahun} · {group.fashl === 'awwal' ? 'Fashl Awwal' : 'Fashl Tsani'}
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 12, borderTop: '1px solid rgba(var(--fg, 255,255,255),0.04)' }}>
                          <span style={{ fontSize: 12, color: 'var(--t-4, #555)' }}>
                            {t('{n} soal', { n: group.count })}
                          </span>
                          <span style={{ fontSize: 11, color: 'var(--a-green, #3ecf8e)', fontWeight: 600 }}>
                            {t('Untuk member →')}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Banner lock — muncul setelah paket gratis */}
                  {lockedGroups.length > 0 && (
                    <div id="cta-login" style={{
                      marginTop: 24, padding: '24px 28px',
                      background: 'rgba(62,207,142,0.05)',
                      border: '1px solid rgba(62,207,142,0.2)',
                      borderRadius: 16, textAlign: 'center',
                    }}>
                      <div style={{ fontSize: 20, marginBottom: 8 }}>🔒</div>
                      <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--t-1, #fff)', marginBottom: 6 }}>
                        {t('{n} paket soal lainnya hanya untuk member', { n: lockedGroups.length })}
                      </div>
                      <div style={{ fontSize: 13, color: 'var(--t-3, #888)', marginBottom: 20, lineHeight: 1.6 }}>
                        {t('Kamu sudah lihat {n} paket soal gratis. Semua soal lengkap dengan prompt jawabannya ada di paket Library — sekali bayar, berlaku selamanya.', { n: MAX_FREE })}
                      </div>
                      <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
                        <button onClick={() => window.dispatchEvent(new CustomEvent('talqeeh:open-join', { detail: { plan: 'library' } }))} style={{
                          padding: '11px 24px', borderRadius: 11, border: 'none',
                          background: '#3ecf8e', color: '#000',
                          fontWeight: 800, fontSize: 14, cursor: 'pointer',
                        }}>
                          {t('Gabung Member →')}
                        </button>
                        <button onClick={() => window.dispatchEvent(new CustomEvent('talqeeh:open-login'))} style={{
                          padding: '11px 24px', borderRadius: 11,
                          border: '1px solid rgba(var(--fg, 255,255,255),0.12)',
                          background: 'rgba(var(--fg, 255,255,255),0.04)',
                          color: 'var(--t-2, #ccc)', fontWeight: 600, fontSize: 14,
                          cursor: 'pointer',
                        }}>
                          {t('Sudah member? Masuk')}
                        </button>
                      </div>
                    </div>
                  )}
                </>
              );
            })()}
          </>
        )}

        {/* CTA submit soal */}
        <div style={{
          marginTop: 48, padding: '28px 32px',
          background: 'rgba(255,200,50,0.05)',
          border: '1px solid rgba(255,200,50,0.15)',
          borderRadius: 16,
          display: 'flex', justifyContent: 'space-between',
          alignItems: 'center', gap: 20, flexWrap: 'wrap',
        }}>
          <div>
            <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--t-1, #fff)', marginBottom: 4 }}>
              {t('Punya soal imtihan tahun lalu?')}
            </div>
            <div style={{ fontSize: 13, color: 'var(--t-3, #888)' }}>
              {t('Submit semua maddah di satu fashl: dapat Library gratis (belum member) atau voucher makan siang (member). Submit sebagian: dapat diskon paket Library.')}
            </div>
          </div>
          <a href="#/submit-soal" style={{
            padding: '11px 24px', borderRadius: 11,
            background: '#ffc832', color: '#000',
            fontWeight: 800, fontSize: 14, textDecoration: 'none',
            whiteSpace: 'nowrap', flexShrink: 0,
          }}>
            {t('📸 Submit Soal →')}
          </a>
        </div>
      </div>

      {/* Modal */}
      {selected && <SoalModal group={selected} onClose={() => setSelected(null)}/>}

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 0.4; }
          50% { opacity: 0.7; }
        }
        @media (max-width: 900px) {
          .bank-soal-grid { grid-template-columns: repeat(2, 1fr) !important; }
        }
        @media (max-width: 560px) {
          .bank-soal-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}

window.BankSoalPublikPage = BankSoalPublikPage;
