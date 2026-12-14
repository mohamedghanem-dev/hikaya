-- ====== Hikaya v4: العميل يغيّر باسورد الهدية من الإعدادات + الباسورد يبان في لوحة التحكم ======
-- الصق الملف ده في Supabase ← SQL Editor ← Run (ينفع يتشغل أكتر من مرة، بعد v3.sql)

-- نسخة مقروءة من باسورد الهدية عشان تبان في لوحة التحكم (جدول الهدايا للأدمن بس)
alter table public.gifts add column if not exists passcode_plain text;
alter table public.gifts add column if not exists passcode_changed_at timestamptz;

-- الأدمن: نفس الدالة القديمة + بيسجل النص عشان يبان في اللوحة
create or replace function public.admin_set_passcode(p_gift uuid, p_pass text)
returns void language plpgsql security definer set search_path = public as $$
declare v text := nullif(trim(coalesce(p_pass, '')), '');
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  update public.gifts
     set passcode_hash = case when v is null then null
                              else encode(sha256(convert_to(p_gift::text || v, 'UTF8')), 'hex') end,
         passcode_plain = v,
         passcode_changed_at = case when v is null then null else now() end,
         fail_count = 0,
         locked_until = null
   where id = p_gift;
end $$;

-- العميل (اللي معاه كود التعديل) يغيّر باسورد هديته من الإعدادات
create or replace function public.edit_set_passcode(p_token text, p_pass text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare g public.gifts; v text := nullif(trim(coalesce(p_pass, '')), '');
begin
  select gi.* into g from public.gifts gi join public.edit_sessions s on s.gift_id = gi.id
   where s.token = p_token and s.expires_at > now();
  if not found then raise exception 'session expired'; end if;
  if length(v) > 40 then raise exception 'password too long'; end if;
  update public.gifts
     set passcode_hash = case when v is null then null
                              else encode(sha256(convert_to(g.id::text || v, 'UTF8')), 'hex') end,
         passcode_plain = v,
         passcode_changed_at = case when v is null then null else now() end,
         fail_count = 0,
         locked_until = null
   where id = g.id;
  return jsonb_build_object('ok', true, 'has_passcode', v is not null);
end $$;

revoke execute on function public.edit_set_passcode(text, text) from public;
grant execute on function public.edit_set_passcode(text, text) to anon, authenticated;

-- edit_get: نفس القديمة + الباسورد الحالي ولو فيه باسورد أصلا (عشان العميل يشوفه ويغيّره)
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
    'passcode', g.passcode_plain,
    'has_passcode', g.passcode_hash is not null,
    'forever', g.edit_forever,
    'songs', coalesce((select jsonb_agg(jsonb_build_object('id', so.id, 'title', so.title, 'path', so.file_path, 'size', so.size_bytes, 'mine', so.gift_id is not null) order by so.gift_id is null, so.title)
                         from public.songs so where so.gift_id is null or so.gift_id = g.id), '[]'::jsonb));
end $$;

grant execute on function public.edit_get(text) to anon, authenticated;
