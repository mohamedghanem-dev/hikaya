-- ====== Hikaya v2: صفحة تحكم لكل عميل (/g/<slug>/admin) ======
-- الصق الملف ده في Supabase ← SQL Editor ← Run (ينفع يتشغل أكتر من مرة، بعد setup.sql)

alter table public.gifts add column if not exists edit_hash text;
alter table public.gifts add column if not exists edit_fail int not null default 0;
alter table public.gifts add column if not exists edit_locked_until timestamptz;
alter table public.songs add column if not exists gift_id uuid references public.gifts(id) on delete cascade;

-- جلسات التعديل (٨ ساعات) وتصاريح الرفع (١٥ دقيقة). مفيش policies = مفيش وصول مباشر، الدوال بس
create table if not exists public.edit_sessions (
  token text primary key,
  gift_id uuid not null references public.gifts(id) on delete cascade,
  expires_at timestamptz not null
);
alter table public.edit_sessions enable row level security;
create table if not exists public.upload_slots (
  path text primary key,
  gift_id uuid not null references public.gifts(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.upload_slots enable row level security;

-- الأدمن بيعمل كود تعديل للهدية (بيتخزن مشفّر، ومينفعش يتقرا تاني)
create or replace function public.admin_set_edit_code(p_gift uuid, p_code text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  update public.gifts
     set edit_hash = case when coalesce(p_code, '') = '' then null
                          else encode(sha256(convert_to(p_gift::text || 'edit:' || p_code, 'UTF8')), 'hex') end,
         edit_fail = 0, edit_locked_until = null
   where id = p_gift;
  delete from public.edit_sessions where gift_id = p_gift;
end $$;

-- دخول العميل: كود غلط ٥ مرات = قفل ١٠ دقايق
create or replace function public.edit_login(p_slug text, p_code text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare g public.gifts; tok text;
begin
  select * into g from public.gifts where slug = lower(p_slug);
  if not found or g.edit_hash is null then return jsonb_build_object('ok', false); end if;
  if g.edit_locked_until is not null and g.edit_locked_until > now() then
    return jsonb_build_object('ok', false, 'throttled', true);
  end if;
  if g.edit_hash <> encode(sha256(convert_to(g.id::text || 'edit:' || coalesce(p_code, ''), 'UTF8')), 'hex') then
    update public.gifts
       set edit_fail = case when edit_fail + 1 >= 5 then 0 else edit_fail + 1 end,
           edit_locked_until = case when edit_fail + 1 >= 5 then now() + interval '10 minutes' else edit_locked_until end
     where id = g.id;
    return jsonb_build_object('ok', false, 'wrong', true);
  end if;
  update public.gifts set edit_fail = 0, edit_locked_until = null where id = g.id and (edit_fail > 0 or edit_locked_until is not null);
  delete from public.edit_sessions where expires_at < now();
  delete from public.upload_slots where created_at < now() - interval '2 days';
  tok := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
  insert into public.edit_sessions (token, gift_id, expires_at) values (tok, g.id, now() + interval '8 hours');
  return jsonb_build_object('ok', true, 'token', tok);
end $$;

create or replace function public.edit_get(p_token text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare g public.gifts; t public.templates;
begin
  select gi.* into g from public.gifts gi join public.edit_sessions s on s.gift_id = gi.id
   where s.token = p_token and s.expires_at > now();
  if not found then raise exception 'session expired'; end if;
  select * into t from public.templates where id = g.template_id;
  return jsonb_build_object(
    'id', g.id, 'slug', g.slug, 'title', g.title, 'status', g.status, 'content', g.content, 'song_id', g.song_id,
    'template', jsonb_build_object('key', t.key, 'name', t.name, 'theme', t.theme, 'sections', t.sections),
    'songs', coalesce((select jsonb_agg(jsonb_build_object('id', so.id, 'title', so.title, 'path', so.file_path, 'size', so.size_bytes, 'mine', so.gift_id is not null) order by so.gift_id is null, so.title)
                         from public.songs so where so.gift_id is null or so.gift_id = g.id), '[]'::jsonb));
end $$;

create or replace function public.edit_save(p_token text, p_title text, p_content jsonb, p_song_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare g public.gifts;
begin
  select gi.* into g from public.gifts gi join public.edit_sessions s on s.gift_id = gi.id
   where s.token = p_token and s.expires_at > now();
  if not found then raise exception 'session expired'; end if;
  if length(coalesce(p_content, '{}'::jsonb)::text) > 60000 then raise exception 'content too large'; end if;
  if p_song_id is not null and not exists (select 1 from public.songs where id = p_song_id and (gift_id is null or gift_id = g.id)) then
    raise exception 'bad song';
  end if;
  update public.gifts set title = left(coalesce(p_title, ''), 120), content = coalesce(p_content, '{}'::jsonb), song_id = p_song_id where id = g.id;
end $$;

-- تصريح رفع: بيرجّع مسار الملف المسموح بس (حد أقصى ٦٠ رفعة في اليوم للهدية)
create or replace function public.edit_slot(p_token text, p_kind text)
returns text language plpgsql security definer set search_path = public as $$
declare g public.gifts; p text;
begin
  select gi.* into g from public.gifts gi join public.edit_sessions s on s.gift_id = gi.id
   where s.token = p_token and s.expires_at > now();
  if not found then raise exception 'session expired'; end if;
  if p_kind not in ('webp', 'jpg', 'mp3') then raise exception 'bad kind'; end if;
  if (select count(*) from public.upload_slots where gift_id = g.id and created_at > now() - interval '1 day') >= 60 then
    raise exception 'upload limit reached';
  end if;
  p := g.id::text || '/' || gen_random_uuid()::text || '.' || p_kind;
  insert into public.upload_slots (path, gift_id) values (p, g.id);
  return p;
end $$;

create or replace function public.edit_slot_ok(p_name text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.upload_slots where path = p_name and created_at > now() - interval '15 minutes');
$$;

-- أغنية العميل (أقصى ٣ أغاني لكل هدية)
create or replace function public.edit_add_song(p_token text, p_title text, p_path text, p_size bigint)
returns uuid language plpgsql security definer set search_path = public as $$
declare g public.gifts; sid uuid;
begin
  select gi.* into g from public.gifts gi join public.edit_sessions s on s.gift_id = gi.id
   where s.token = p_token and s.expires_at > now();
  if not found then raise exception 'session expired'; end if;
  if p_path not like g.id::text || '/%.mp3' then raise exception 'bad path'; end if;
  if (select count(*) from public.songs where gift_id = g.id) >= 3 then raise exception 'song limit reached'; end if;
  insert into public.songs (title, file_path, size_bytes, gift_id)
    values (left(coalesce(nullif(trim(p_title), ''), 'أغنيتي'), 80), p_path, least(coalesce(p_size, 0), 10485760), g.id) returning id into sid;
  return sid;
end $$;

grant execute on function public.edit_login(text, text) to anon, authenticated;
grant execute on function public.edit_get(text) to anon, authenticated;
grant execute on function public.edit_save(text, text, jsonb, uuid) to anon, authenticated;
grant execute on function public.edit_slot(text, text) to anon, authenticated;
grant execute on function public.edit_slot_ok(text) to anon, authenticated;
grant execute on function public.edit_add_song(text, text, text, bigint) to anon, authenticated;
revoke execute on function public.admin_set_edit_code(uuid, text) from public, anon;
grant execute on function public.admin_set_edit_code(uuid, text) to authenticated;

-- الرفع بتصريح (العميل من غير حساب) + حد حجم الصور 512KB
drop policy if exists "hikaya media slot" on storage.objects;
create policy "hikaya media slot" on storage.objects for insert to anon, authenticated
  with check (bucket_id in ('music', 'gift-media') and public.edit_slot_ok(name));
update storage.buckets set file_size_limit = 524288 where id = 'gift-media';
