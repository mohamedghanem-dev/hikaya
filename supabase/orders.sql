-- ====== Hikaya: العملاء والطلبات ======
-- الزائر يقدر يسجل طلب بس (insert) ومايقدرش يقرا حاجة. الأدمن بس يشوف ويعدل ويحذف.
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  name text not null default '' check (char_length(name) <= 60),
  phone text not null default '' check (char_length(phone) <= 20),
  template_key text not null default '' check (char_length(template_key) <= 60),
  occasion text not null default '' check (char_length(occasion) <= 60),
  notes text not null default '' check (char_length(notes) <= 1000),
  price numeric(10,2),
  paid boolean not null default false,
  status text not null default 'new' check (status in ('new','in_progress','delivered','canceled')),
  source text not null default 'site' check (source in ('site','whatsapp','instagram','tiktok','admin')),
  gift_id uuid references public.gifts(id) on delete set null,
  due_date date,
  created_at timestamptz not null default now()
);
create index if not exists orders_status_created_idx on public.orders (status, created_at desc);
create index if not exists gifts_template_idx on public.gifts (template_id);
alter table public.orders enable row level security;
drop policy if exists "orders insert" on public.orders;
drop policy if exists "orders admin" on public.orders;
create policy "orders insert" on public.orders for insert to anon, authenticated
  with check (status = 'new' and source = 'site' and paid = false and price is null and gift_id is null and notes = '');
create policy "orders admin" on public.orders for all using (public.is_admin()) with check (public.is_admin());
