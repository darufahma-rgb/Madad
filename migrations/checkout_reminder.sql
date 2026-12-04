-- Pengingat email untuk tagihan yang dimulai tapi belum dibayar (api/_lib/checkout-reminder.js).
-- reminded_at: kapan pengingat dikirim, supaya satu tagihan paling banyak sekali diingatkan.
alter table public.payment_checkouts add column if not exists reminded_at timestamptz;
create index if not exists payment_checkouts_remind_idx
  on public.payment_checkouts (created_at) where status = 'pending' and reminded_at is null;
