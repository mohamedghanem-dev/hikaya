-- ====== Hikaya v5: كود تعديل العميل بيبان في لوحة التحكم ======
-- الصق الملف ده في Supabase ← SQL Editor ← Run (ينفع يتشغل أكتر من مرة، بعد v4.sql)

alter table public.gifts add column if not exists edit_code_plain text;

create or replace function public.admin_set_edit_code(p_gift uuid, p_code text)
returns void language plpgsql security definer set search_path = public as $$
declare v text := nullif(trim(coalesce(p_code, '')), '');
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  update public.gifts
     set edit_hash = case when v is null then null
                          else encode(sha256(convert_to(p_gift::text || 'edit:' || v, 'UTF8')), 'hex') end,
         edit_code_plain = v,
         edit_fail = 0,
         edit_locked_until = null
   where id = p_gift;
  delete from public.edit_sessions where gift_id = p_gift;
end $$;

revoke execute on function public.admin_set_edit_code(uuid, text) from public, anon;
grant execute on function public.admin_set_edit_code(uuid, text) to authenticated;
