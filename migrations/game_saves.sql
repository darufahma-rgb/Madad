-- Game Talqeeh World (halaman #/seribu-menara): progres per akun (api/_lib/game-save.js) dan ajakan teman (api/_lib/game-ajak.js).
-- Jalankan sekali di Supabase SQL Editor. Aman dijalankan ulang.
-- Sebelum dijalankan, game tetap bisa dimainkan dan progresnya tersimpan di perangkat seperti biasa.
create table if not exists public.game_saves (
  member_code text primary key,
  rev         integer not null default 1 check (rev > 0),        -- naik satu tiap disimpan; dipakai untuk tahu ada perangkat lain yang lebih dulu menyimpan
  data        jsonb not null check (jsonb_typeof(data) = 'object'),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
-- Ajakan teman: tiap 3 teman baru yang masuk lewat tautan seorang pemain, ia boleh mengambil satu baju di game.
create table if not exists public.game_ajak (
  member_code text primary key,                                  -- yang mengajak
  kode        text not null unique check (kode ~ '^[a-z0-9]{8}$'),   -- isi tautannya; acak, bukan kode member
  created_at  timestamptz not null default now()
);
create table if not exists public.game_ajak_teman (
  member_code text primary key,                                  -- yang diajak; satu akun hanya dihitung sekali
  pengajak    text not null references public.game_ajak (member_code) on delete cascade,
  created_at  timestamptz not null default now()
);
create index if not exists game_ajak_teman_pengajak_idx on public.game_ajak_teman (pengajak);

-- Hanya server (service role) yang membaca/menulis: RLS aktif tanpa policy.
alter table public.game_saves enable row level security;
alter table public.game_ajak enable row level security;
alter table public.game_ajak_teman enable row level security;
revoke all on public.game_saves from anon, authenticated;
revoke all on public.game_ajak from anon, authenticated;
revoke all on public.game_ajak_teman from anon, authenticated;
-- Sejak 30 Oktober 2026 Supabase bisa tidak memberi izin otomatis untuk tabel baru, jadi izin server ditulis di sini.
grant select, insert, update, delete on public.game_saves, public.game_ajak, public.game_ajak_teman to service_role;

notify pgrst, 'reload schema';
