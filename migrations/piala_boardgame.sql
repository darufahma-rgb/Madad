-- Piala Talqeeh Boardgame (halaman /piala, server api/_lib/piala.js).
-- Jalankan sekali di Supabase SQL Editor. Aman dijalankan ulang.
-- Isi soalnya dimasukkan dengan berkas terpisah yang tidak ditaruh di repo, karena memuat kunci jawaban.

-- Bacaan, soal, dan kunci jawabannya. Satu baris per maddah, ditambah satu baris final per jurusan (id: final-syariah, ...).
create table if not exists public.piala_materi (
  musim       text not null,
  id          text not null,
  jurusan     text not null,
  isi         jsonb not null,                    -- { judul, maddah, ringkas, soal }
  updated_at  timestamptz not null default now(),
  primary key (musim, id)
);

create table if not exists public.piala_peserta (
  musim         text not null,
  member_code   text not null,
  nama          text not null default '',
  jurusan       text not null,
  tingkat       smallint not null check (tingkat between 1 and 4),
  poin          integer not null default 0,
  benar         integer not null default 0,
  jawab         integer not null default 0,
  poin_at       timestamptz,                     -- kapan poinnya terakhir bertambah, untuk nilai seri
  gugur         boolean not null default false,
  final_poin    integer not null default 0,
  final_urutan  smallint check (final_urutan between 1 and 4),
  juara         smallint check (juara between 1 and 4),
  daftar_at     timestamptz not null default now(),
  primary key (musim, member_code)
);

-- Satu baris per soal per peserta. Percobaan pertamanya disimpan, jadi soal yang sama tidak bisa memberi poin dua kali.
create table if not exists public.piala_jawaban (
  musim        text not null,
  member_code  text not null,
  babak        text not null check (babak in ('kualifikasi', 'final')),
  soal         text not null,                    -- '<id materi>:<nomor>'
  benar        boolean not null,
  poin         integer not null default 0,
  hari         date not null,                    -- terakhir dihitung, tanggal Kairo
  at           timestamptz not null default now(),
  primary key (musim, member_code, babak, soal)
);
create index if not exists piala_jawaban_hari_idx on public.piala_jawaban (musim, member_code, babak, hari);

-- Hanya server (service role) yang membaca dan menulis: RLS aktif tanpa policy.
alter table public.piala_materi enable row level security;
alter table public.piala_peserta enable row level security;
alter table public.piala_jawaban enable row level security;
revoke all on public.piala_materi, public.piala_peserta, public.piala_jawaban from anon, authenticated;
grant select, insert, update, delete on public.piala_materi, public.piala_peserta, public.piala_jawaban to service_role;

/* Mencatat satu jawaban. Baris pesertanya dikunci, jadi dua jawaban yang datang bersamaan tetap dihitung satu per satu.
   status: 'baru' (percobaan pertama), 'ulang' (di hari lain sesudah salah), 'sudah' (pernah benar, atau hari ini sudah salah;
   tidak ada poin lagi), 'jatah_habis' (belum dicatat, kuncinya tidak boleh dikirim), 'bukan_peserta'. */
create or replace function public.piala_catat(
  p_musim text, p_kode text, p_babak text, p_soal text, p_benar boolean, p_hari date, p_pertama integer, p_ulang integer, p_maks integer
) returns jsonb
language plpgsql security invoker set search_path = ''
as $$
declare
  v_orang public.piala_peserta;
  v_lama  public.piala_jawaban;
  v_pakai integer;
  v_poin  integer := 0;
  v_status text;
begin
  select * into v_orang from public.piala_peserta where musim = p_musim and member_code = p_kode for update;
  if not found or v_orang.gugur then return jsonb_build_object('status', 'bukan_peserta'); end if;
  select count(*) into v_pakai from public.piala_jawaban where musim = p_musim and member_code = p_kode and babak = p_babak and hari = p_hari;
  select * into v_lama from public.piala_jawaban where musim = p_musim and member_code = p_kode and babak = p_babak and soal = p_soal;

  if v_lama.soal is not null and (v_lama.benar or v_lama.hari >= p_hari or p_ulang <= 0) then
    v_status := 'sudah';
  elsif v_pakai >= p_maks then
    -- Soal yang pernah salah boleh tetap diulang sebagai latihan; yang belum pernah dijawab menunggu besok.
    v_status := case when v_lama.soal is null then 'jatah_habis' else 'sudah' end;
  else
    v_status := case when v_lama.soal is null then 'baru' else 'ulang' end;
    v_poin := case when not p_benar then 0 when v_status = 'baru' then p_pertama else p_ulang end;
    insert into public.piala_jawaban (musim, member_code, babak, soal, benar, poin, hari)
      values (p_musim, p_kode, p_babak, p_soal, p_benar, v_poin, p_hari)
      on conflict (musim, member_code, babak, soal) do update set benar = excluded.benar, poin = excluded.poin, hari = excluded.hari, at = now();
    v_pakai := v_pakai + 1;
    if p_babak = 'final' then
      update public.piala_peserta set final_poin = final_poin + v_poin where musim = p_musim and member_code = p_kode returning * into v_orang;
    else
      update public.piala_peserta set poin = poin + v_poin, benar = benar + (case when p_benar then 1 else 0 end),
        jawab = jawab + (case when v_status = 'baru' then 1 else 0 end), poin_at = case when v_poin > 0 then now() else poin_at end
        where musim = p_musim and member_code = p_kode returning * into v_orang;
    end if;
  end if;
  return jsonb_build_object('status', v_status, 'poin', v_poin, 'sisa', greatest(0, p_maks - v_pakai),
    'total', case when p_babak = 'final' then v_orang.final_poin else v_orang.poin end);
end $$;
revoke all on function public.piala_catat(text, text, text, text, boolean, date, integer, integer, integer) from public, anon, authenticated;
grant execute on function public.piala_catat(text, text, text, text, boolean, date, integer, integer, integer) to service_role;

notify pgrst, 'reload schema';
