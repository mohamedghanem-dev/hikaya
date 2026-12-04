-- ====== Hikaya v3: كود عميل دائم (اختياري لكل هدية) ======
-- الصق الملف ده في Supabase ← SQL Editor ← Run (ينفع يتشغل أكتر من مرة، بعد v2.sql)

alter table public.gifts add column if not exists edit_forever boolean not null default false;

-- الأدمن يحدد نوع كود العميل: دائم ولا عادي (٨ ساعات)
create or replace function public.admin_set_edit_forever(p_gift uuid, p_forever boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  update public.gifts set edit_forever = coalesce(p_forever, false) where id = p_gift;
  -- لو اتلغى "الدائم" اقفل الجلسات الطويلة الموجودة (العميل يدخل تاني بالكود)
  if not coalesce(p_forever, false) then
    delete from public.edit_sessions where gift_id = p_gift;
  end if;
end $$;

-- دخول العميل: نفس v2 بس الهدية الدائمة بتاخد جلسة مفتوحة (٥٠ سنة) والعادية ٨ ساعات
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
  insert into public.edit_sessions (token, gift_id, expires_at)
    values (tok, g.id, case when g.edit_forever then now() + interval '50 years' else now() + interval '8 hours' end);
  return jsonb_build_object('ok', true, 'token', tok, 'forever', g.edit_forever);
end $$;

revoke execute on function public.admin_set_edit_forever(uuid, boolean) from public, anon;
grant execute on function public.admin_set_edit_forever(uuid, boolean) to authenticated;
