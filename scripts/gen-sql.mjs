// بيولّد supabase/setup.sql من القوالب الافتراضية في src/data.js
import { writeFileSync, readFileSync, mkdirSync } from 'node:fs';
import { DEFAULT_TEMPLATES, DEFAULT_SETTINGS, DEFAULT_SONGS } from '../src/data.js';

const ADMIN_EMAIL = 'mohamedghanemfs99@gmail.com';
const lit = (v) => `$j$${JSON.stringify(v)}$j$::jsonb`;
const str = (v) => `'${String(v ?? '').replace(/'/g, "''")}'`;

const templates = DEFAULT_TEMPLATES.map((t) =>
  `(${str(t.key)}, ${str(t.name)}, ${str(t.category)}, ${str(t.badge)}, ${str(t.description)}, ${t.sort}, ${lit(t.theme)}, ${lit(t.sections)}, ${lit(t.sample)})`
).join(',\n');
const songs = DEFAULT_SONGS.map((s) => `select ${str(s.title)}, ${str(s.file)}, ${s.size} where not exists (select 1 from public.songs where file_path = ${str(s.file)})`).join('\nunion all\n');
const settings = Object.entries(DEFAULT_SETTINGS).map(([k, v]) => `(${str(k)}, ${str(v)})`).join(', ');

const sql = `-- ====== Hikaya: إعداد قاعدة البيانات ======
-- الصق الملف ده كله في Supabase ← SQL Editor ← Run (ينفع يتشغل أكتر من مرة)

create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.admins enable row level security;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

create table if not exists public.settings (
  key text primary key,
  value text not null default ''
);

create table if not exists public.templates (
  id uuid primary key default gen_random_uuid(),
  key text unique not null,
  name text not null,
  category text not null default 'love' check (category in ('love','friends','wedding','birthday','holiday')),
  badge text not null default '',
  description text not null default '',
  sort int not null default 0,
  is_active boolean not null default true,
  theme jsonb not null default '{}'::jsonb,
  sections jsonb not null default '[]'::jsonb,
  sample jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.songs (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  file_path text not null,
  size_bytes bigint not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.gifts (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null default '',
  template_id uuid references public.templates(id) on delete restrict,
  song_id uuid references public.songs(id) on delete set null,
  content jsonb not null default '{}'::jsonb,
  status text not null default 'draft' check (status in ('draft','published')),
  passcode_hash text,
  created_at timestamptz not null default now()
);

-- لو القاعدة قديمة: نضيف تصنيف الأعياد
alter table public.templates drop constraint if exists templates_category_check;
alter table public.templates add constraint templates_category_check check (category in ('love','friends','wedding','birthday','holiday'));

-- حماية الباسورد من التخمين: بعد ٥ محاولات غلط الهدية بتتقفل ١٠ دقايق
alter table public.gifts add column if not exists fail_count int not null default 0;
alter table public.gifts add column if not exists locked_until timestamptz;

-- الصلاحيات (RLS)
alter table public.settings enable row level security;
alter table public.templates enable row level security;
alter table public.songs enable row level security;
alter table public.gifts enable row level security;

drop policy if exists "settings read" on public.settings;
drop policy if exists "settings admin" on public.settings;
create policy "settings read" on public.settings for select using (true);
create policy "settings admin" on public.settings for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "templates read" on public.templates;
drop policy if exists "templates admin" on public.templates;
create policy "templates read" on public.templates for select using (is_active or public.is_admin());
create policy "templates admin" on public.templates for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "songs read" on public.songs;
drop policy if exists "songs admin" on public.songs;
create policy "songs read" on public.songs for select using (true);
create policy "songs admin" on public.songs for all using (public.is_admin()) with check (public.is_admin());

-- الهدايا: الأدمن بس. الزوار بيفتحوها من خلال الدالة get_gift (بتراعي الباسورد)
drop policy if exists "gifts admin" on public.gifts;
create policy "gifts admin" on public.gifts for all using (public.is_admin()) with check (public.is_admin());

create or replace function public.get_gift(p_slug text, p_pass text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare g public.gifts; t public.templates; s public.songs;
begin
  select * into g from public.gifts where slug = lower(p_slug) and status = 'published';
  if not found then return null; end if;
  if g.passcode_hash is not null then
    if g.locked_until is not null and g.locked_until > now() then
      return jsonb_build_object('locked', true, 'wrong', false, 'throttled', true);
    end if;
    if p_pass is null then
      return jsonb_build_object('locked', true, 'wrong', false);
    end if;
    if g.passcode_hash <> encode(sha256(convert_to(g.id::text || p_pass, 'UTF8')), 'hex') then
      update public.gifts
         set fail_count = case when fail_count + 1 >= 5 then 0 else fail_count + 1 end,
             locked_until = case when fail_count + 1 >= 5 then now() + interval '10 minutes' else locked_until end
       where id = g.id;
      return jsonb_build_object('locked', true, 'wrong', true);
    end if;
    update public.gifts set fail_count = 0, locked_until = null where id = g.id and (fail_count > 0 or locked_until is not null);
  end if;
  select * into t from public.templates where id = g.template_id;
  select * into s from public.songs where id = g.song_id;
  return jsonb_build_object(
    'locked', false,
    'title', g.title,
    'content', g.content,
    'template', case when t.id is null then null else jsonb_build_object('key', t.key, 'name', t.name, 'theme', t.theme, 'sections', t.sections) end,
    'song', case when s.id is null then null else jsonb_build_object('title', s.title, 'path', s.file_path) end
  );
end $$;

create or replace function public.admin_set_passcode(p_gift uuid, p_pass text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  update public.gifts
     set passcode_hash = case when coalesce(p_pass, '') = '' then null
                              else encode(sha256(convert_to(p_gift::text || p_pass, 'UTF8')), 'hex') end
   where id = p_gift;
end $$;

grant execute on function public.get_gift(text, text) to anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;
revoke execute on function public.admin_set_passcode(uuid, text) from public, anon;
grant execute on function public.admin_set_passcode(uuid, text) to authenticated;

-- التخزين: الصور والأغاني (الملفات ليها لينكات عامة، والرفع والحذف للأدمن بس)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('music', 'music', true, 10485760, array['audio/mpeg','audio/mp3']),
  ('gift-media', 'gift-media', true, 2097152, array['image/webp','image/jpeg','image/png'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "hikaya media admin" on storage.objects;
create policy "hikaya media admin" on storage.objects for all to authenticated
  using (bucket_id in ('music','gift-media') and public.is_admin())
  with check (bucket_id in ('music','gift-media') and public.is_admin());

-- الأدمن: الإيميل ده بس (غيّره لو عايز)
create or replace function public.handle_admin_signup() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if lower(new.email) = ${str(ADMIN_EMAIL)} then
    insert into public.admins (user_id) values (new.id) on conflict do nothing;
  end if;
  return new;
end $$;
drop trigger if exists on_auth_user_created_admin on auth.users;
create trigger on_auth_user_created_admin after insert on auth.users
  for each row execute function public.handle_admin_signup();

insert into public.admins (user_id)
  select id from auth.users where lower(email) = ${str(ADMIN_EMAIL)}
on conflict do nothing;

-- البيانات الأولية
insert into public.settings (key, value) values ${settings}
on conflict (key) do nothing;

insert into public.templates (key, name, category, badge, description, sort, theme, sections, sample) values
${templates}
on conflict (key) do update set name = excluded.name, category = excluded.category, badge = excluded.badge, description = excluded.description,
  sort = excluded.sort, theme = excluded.theme, sections = excluded.sections, sample = excluded.sample;

-- الأغاني الجاهزة (ملفاتها في public/music)
insert into public.songs (title, file_path, size_bytes)
${songs};
`;

mkdirSync(new URL('../supabase/', import.meta.url), { recursive: true });
const ordersSql = readFileSync(new URL('../supabase/orders.sql', import.meta.url), 'utf8');
writeFileSync(new URL('../supabase/setup.sql', import.meta.url), sql + '\n' + ordersSql);
console.log('supabase/setup.sql written:', sql.length, 'chars');
