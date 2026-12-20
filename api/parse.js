import { verifyToken } from './admin-auth.js';
import { requireMember, hasAiAccess } from './_lib/member.js';
import { resolveModels } from './_lib/models.js';
import { acceptsTemperature } from './_lib/ai.js';

const parseBody = (req) => new Promise((resolve) => {
  let body = '';
  req.setEncoding('utf8'); req.on('data', chunk => body += chunk);
  req.on('end', () => {
    try { resolve(JSON.parse(body || '{}')); }
    catch { resolve({}); }
  });
});

export default async function handler(req, res) {
  const { action } = req.query;
  if (action === 'soal')      return handleParseSoal(req, res);
  if (action === 'talkhisan') return handleParseTalkhisan(req, res);
  return res.status(400).json({ ok: false, error: 'Action tidak valid' });
}

/* Teks soal disimpan mulai dari blok [SOAL_ARAB] pertama. Semua yang sebelumnya — bagian [TAHUN_AKADEMIK],
   judul/omongan AI ("Hasil Ekstraksi…") — dibuang, karena halaman soal menampilkannya sebagai "SOAL 1".
   Skor yang kadang tertinggal di situ (mis. "[٤٠ درجة]") dipindah ke awal soal pertama. */
export const cleanSoalText = (hasil) => {
  const text = String(hasil || '').trim();
  const first = text.indexOf('[SOAL_ARAB]');
  if (first < 0) return text.replace(/\[TAHUN_AKADEMIK\][^\n]*\n?[^\n]*/, '').trim();
  const before = text.slice(0, first);
  let rest = text.slice(first);
  const score = before.match(/[\[(]\s*[٠-٩0-9]+\s*درج[ةه]\s*[\])]/);
  if (score) rest = rest.replace('[SOAL_ARAB]', `[SOAL_ARAB]\n**${score[0]}**`);
  return rest.trim();
};

/* ── PARSE SOAL ── */
async function handleParseSoal(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  if (!verifyToken((req.headers || {})['x-admin-token'])) {
    return res.status(401).json({ ok: false, error: 'Unauthorized' });
  }

  const { soal_id, foto_url } = await parseBody(req);
  if (!soal_id || !foto_url) return res.status(400).json({ ok: false });

  const openrouterKey = process.env.OPENROUTER_API_KEY;
  const supabaseUrl   = process.env.SUPABASE_URL;
  const serviceKey    = process.env.SUPABASE_SERVICE_ROLE_KEY;

  try {
    const filePath = foto_url.split('/storage/v1/object/soal-foto/')[1];
    if (!filePath) throw new Error('Path foto tidak valid');

    const signRes = await fetch(
      `${supabaseUrl}/storage/v1/object/sign/soal-foto/${filePath}`,
      {
        method: 'POST',
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ expiresIn: 60 })
      }
    );
    const signData = await signRes.json();
    if (!signData.signedURL) throw new Error('Gagal buat signed URL');

    const accessUrl = `${supabaseUrl}/storage/v1${signData.signedURL}`;
    const fotoRes   = await fetch(accessUrl);
    if (!fotoRes.ok) throw new Error('Gagal mengambil foto');

    const buffer   = await fotoRes.arrayBuffer();
    const base64   = Buffer.from(buffer).toString('base64');
    const mimeType = fotoRes.headers.get('content-type') || 'image/jpeg';

    const aiRes = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${openrouterKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://talqeeh.id',
        'X-Title': 'Talqeeh Bank Soal',
      },
      body: JSON.stringify({
        model: (await resolveModels()).vision,
        max_tokens: 4000,
        // Sebagian model (mis. Sonnet 5) menolak temperature.
        ...((await acceptsTemperature((await resolveModels()).vision)) ? { temperature: 0 } : {}),
        messages: [{
          role: 'user',
          content: [
            {
              type: 'image_url',
              image_url: { url: `data:${mimeType};base64,${base64}` }
            },
            {
              type: 'text',
              text: `Baca foto kertas soal ujian ini dengan teliti.

Tugas: Ekstrak soal-soal ujian yang ada di foto ini.

Langkah 1 - Cari tahun akademik di kertas (biasanya di header atas).

Langkah 2 - Temukan semua soal ujian. Soal biasanya ditandai dengan:
- السؤال الأول / الثاني / الثالث / الرابع
- Nomor: ١. ٢. ٣. atau 1. 2. 3.
- Kata perintah: اشرح، عرّف، بيّن، اذكر، قارن، وضّح، ما هو، ما هي

Langkah 3 - Tulis output dengan format ini persis:

[TAHUN_AKADEMIK]
2025/2026

[SOAL_ARAB]
(salin teks soal Arab persis seperti tertulis di foto)
[ARTI]
(terjemahkan soal ke bahasa Indonesia)

[SOAL_ARAB]
(soal berikutnya)
[ARTI]
(terjemahannya)

Catatan penting:
- Salin teks Arab PERSIS seperti di foto, jangan ubah apapun
- Satu nomor soal = satu blok [SOAL_ARAB], termasuk sub-pertanyaan (أ ب ج)
- Jika bagian tidak terbaca dengan jelas: tulis [...]
- Jika foto tidak mengandung soal ujian: tulis FOTO_TIDAK_TERBACA`
            }
          ]
        }]
      })
    });

    const aiData = await aiRes.json();

    if (aiData.error) throw new Error(aiData.error.message || 'OpenRouter error');

    const hasil = aiData.choices?.[0]?.message?.content || '';
    if (!hasil) throw new Error('AI tidak mengembalikan hasil');

    let tahunDariSoal = null;
    const tahunMatch  = hasil.match(/\[TAHUN_AKADEMIK\]\s*\n([^\n\[]+)/);
    if (tahunMatch) {
      const raw = tahunMatch[1].trim();
      if (raw && raw !== 'TIDAK_TERTERA') tahunDariSoal = raw;
    }

    const teksBersih = cleanSoalText(hasil);

    await fetch(`${supabaseUrl}/rest/v1/bank_soal?id=eq.${soal_id}`, {
      method: 'PATCH',
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        soal: teksBersih,
        ai_parsed: true,
        ...(tahunDariSoal ? { notes: `Tahun di kertas: ${tahunDariSoal}` } : {})
      })
    });

    return res.status(200).json({
      ok: true,
      teks: teksBersih,
      tahun_dari_soal: tahunDariSoal,
    });

  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
}

/* ── PARSE TALKHISAN ── */
async function handleParseTalkhisan(req, res) {
  if (req.method !== 'POST') return res.status(405).end();

  const { foto_base64, mime_type, pdf_pages } = await parseBody(req);
  const openrouterKey = process.env.OPENROUTER_API_KEY;
  const supabaseUrl   = process.env.SUPABASE_URL;
  const serviceKey    = process.env.SUPABASE_SERVICE_ROLE_KEY;

  // ── GUARDRAIL 1: Wajib member (identitas dari token login Google) ──
  let access;
  try { access = await requireMember(req); }
  catch { access = { ok: false }; }
  if (!access.ok) {
    return res.status(401).json({ ok: false, error: 'Fitur ini hanya untuk member Talqeeh.' });
  }
  const member_code = access.code;
  // Bedah Talkhisan adalah fitur Library (halaman Siap Imtihan terkunci untuk akun gratis) — tegakkan juga di server,
  // supaya akun gratis buatan massal tidak bisa memakai model AI mahal lewat endpoint ini.
  if (access.member?.tier === 'free') {
    return res.status(403).json({ ok: false, error: 'upgrade', message: 'Bedah Talkhisan khusus member Library.' });
  }
  // Upload PDF khusus pelanggan AI Partner; member Library tetap bisa memakai foto halaman.
  if (pdf_pages && !(await hasAiAccess(member_code))) {
    return res.status(403).json({ ok: false, error: 'upgrade', feature: 'pdf', message: 'Upload PDF khusus pelanggan AI Partner. Kamu tetap bisa upload foto halaman talkhisan.' });
  }

  // ── GUARDRAIL 2: Rate limit 3x per hari per member ──
  try {
    const today = new Date().toISOString().split('T')[0];
    const usageRes = await fetch(
      `${supabaseUrl}/rest/v1/parse_usage?member_code=eq.${encodeURIComponent(member_code)}&date=eq.${today}&select=count`,
      { headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` } }
    );
    const usageData = await usageRes.json();
    const currentCount = usageData?.[0]?.count || 0;

    if (currentCount >= 3) {
      return res.status(429).json({
        ok: false,
        error: 'rate_limit',
        message: 'Batas 3x parse per hari tercapai. Coba lagi besok.'
      });
    }

    if (Array.isArray(usageData) && usageData.length > 0) {
      await fetch(
        `${supabaseUrl}/rest/v1/parse_usage?member_code=eq.${encodeURIComponent(member_code)}&date=eq.${today}`,
        {
          method: 'PATCH',
          headers: {
            apikey: serviceKey,
            Authorization: `Bearer ${serviceKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ count: currentCount + 1 })
        }
      );
    } else {
      await fetch(`${supabaseUrl}/rest/v1/parse_usage`, {
        method: 'POST',
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
          'Content-Type': 'application/json',
          Prefer: 'return=minimal',
        },
        body: JSON.stringify({ member_code, date: today, count: 1 })
      });
    }
  } catch (err) {
    // Gagal memeriksa batas → tolak (jangan sampai batas harian terlewati saat database bermasalah).
    console.warn('[parse-talkhisan] rate limit check failed:', err.message);
    return res.status(503).json({ ok: false, error: 'Tidak bisa memeriksa batas pemakaian. Coba lagi sebentar.' });
  }

  // ── GUARDRAIL 3: Validasi PDF max 30 halaman (double check server side) ──
  if (pdf_pages && pdf_pages.length > 30) {
    return res.status(400).json({
      ok: false,
      error: `PDF melebihi batas 30 halaman (${pdf_pages.length} halaman diterima).`
    });
  }

  // ── GUARDRAIL 4: Tidak boleh ada input kosong ──
  if (!foto_base64 && (!pdf_pages || pdf_pages.length === 0)) {
    return res.status(400).json({ ok: false, error: 'Tidak ada input yang valid.' });
  }

  if (!openrouterKey) {
    return res.status(500).json({ ok: false, error: 'Konfigurasi server tidak lengkap.' });
  }

  try {
    if (foto_base64) {
      const aiRes = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${openrouterKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'https://talqeeh.id',
          'X-Title': 'Talqeeh Talkhisan',
        },
        body: JSON.stringify({
          model: (await resolveModels()).vision,
          max_tokens: 3000,
          // Sebagian model (mis. Sonnet 5) menolak temperature.
          ...((await acceptsTemperature((await resolveModels()).vision)) ? { temperature: 0 } : {}),
          messages: [{
            role: 'user',
            content: [
              {
                type: 'image_url',
                image_url: { url: `data:${mime_type};base64,${foto_base64}` }
              },
              {
                type: 'text',
                text: `Baca foto talkhisan (ringkasan materi ujian) ini dan ekstrak semua teks Arabnya.
- Salin teks Arab persis seperti tertulis, termasuk harakat jika ada
- Susun per poin sesuai struktur di foto
- Bagian tidak terbaca: tulis [...]
- Jika tidak ada teks Arab: tulis FOTO_TIDAK_TERBACA`
              }
            ]
          }]
        })
      });
      const data = await aiRes.json();
      if (data.error) throw new Error(data.error.message || 'OpenRouter error');
      const hasil = data.choices?.[0]?.message?.content || '';
      return res.status(200).json({ ok: true, teks: hasil });
    }

    if (pdf_pages && Array.isArray(pdf_pages) && pdf_pages.length > 0) {
      const BATCH_SIZE = 3;
      const results = [];

      for (let i = 0; i < pdf_pages.length; i += BATCH_SIZE) {
        const batch     = pdf_pages.slice(i, i + BATCH_SIZE);
        const batchText = batch.map((t, j) => `=== HALAMAN ${i + j + 1} ===\n${t}`).join('\n\n');

        const aiRes = await fetch('https://openrouter.ai/api/v1/chat/completions', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${openrouterKey}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': 'https://talqeeh.id',
          },
          body: JSON.stringify({
            model: (await resolveModels()).arabic,
            max_tokens: 2000,
            // Sebagian model (mis. Sonnet 5) menolak temperature.
            ...((await acceptsTemperature((await resolveModels()).arabic)) ? { temperature: 0 } : {}),
            messages: [{
              role: 'user',
              content: `Rapikan teks Arab dari halaman talkhisan berikut. Pertahankan SEMUA teks Arab persis seperti aslinya. Hapus header/footer yang tidak relevan.\n\n${batchText}`
            }]
          })
        });

        const data  = await aiRes.json();
        const hasil = data.choices?.[0]?.message?.content || '';
        if (hasil && hasil.trim() !== '[HALAMAN KOSONG]') results.push(hasil);

        if (i + BATCH_SIZE < pdf_pages.length) {
          await new Promise(r => setTimeout(r, 500));
        }
      }

      const finalTeks = results.join('\n\n');
      if (!finalTeks.trim()) {
        return res.status(200).json({ ok: false, error: 'PDF tidak mengandung teks Arab. Coba upload sebagai foto.' });
      }
      return res.status(200).json({ ok: true, teks: finalTeks });
    }

    return res.status(400).json({ ok: false, error: 'Tidak ada input yang valid' });

  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
}
