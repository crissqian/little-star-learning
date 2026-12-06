-- ============================================================
-- 小星星学习岛 — 补全云端同步接口（前端实际调用的 7 个 RPC）
--
-- 背景：线上库里 families / family_state / backups 三张表都在，
--       但前端调用的 load_state / save_state / create_family /
--       snapshot / check_parent / list_backups / restore_backup
--       一个都不存在（全部返回 PGRST202），导致 App 每次启动都
--       静默回落到本地缓存，云端从未写入过任何数据。
--
-- 本文件只新建函数 + 授权，不动表结构、不动任何数据。
-- 所有函数 SECURITY DEFINER，绕过 RLS，行为与前端 syncEngine.ts 对齐。
--
-- 执行：Supabase Dashboard → SQL Editor → 整段粘贴 → Run
-- 回滚：见文件末尾 DROP 语句（默认注释掉）
-- ============================================================

-- ------------------------------------------------------------
-- 1. load_state(p_code) → { ok, rev, payload }
--    前端 initState 用它拿云端状态；拿不到就走 create_family。
-- ------------------------------------------------------------
create or replace function public.load_state(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_rev int;
  v_payload jsonb;
begin
  if p_code is null or length(trim(p_code)) = 0 then
    return jsonb_build_object('ok', false, 'err', 'bad_code');
  end if;

  select rev, payload into v_rev, v_payload
  from family_state
  where family_code = p_code;

  if not found then
    return jsonb_build_object('ok', false, 'err', 'not_found');
  end if;

  return jsonb_build_object('ok', true, 'rev', v_rev, 'payload', v_payload);
end;
$$;

-- ------------------------------------------------------------
-- 2. create_family(p_code, p_child) → { ok, err }
--    家庭码已存在时返回 code_taken，前端据此转为「加载已有家庭」。
-- ------------------------------------------------------------
create or replace function public.create_family(p_code text, p_child text default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_code is null or length(trim(p_code)) = 0 then
    return jsonb_build_object('ok', false, 'err', 'bad_code');
  end if;

  if exists (select 1 from families where family_code = p_code) then
    return jsonb_build_object('ok', false, 'err', 'code_taken');
  end if;

  insert into families (family_code)
  values (p_code)
  on conflict (family_code) do nothing;

  insert into family_state (family_code, payload, rev, updated_at)
  values (p_code, '{}'::jsonb, 0, now())
  on conflict (family_code) do nothing;

  return jsonb_build_object('ok', true, 'rev', 0);
end;
$$;

-- ------------------------------------------------------------
-- 3. save_state(p_code, p_payload, p_rev, p_device) → { ok, rev[, payload] }
--    乐观锁：p_rev 与服务器 rev 一致才写入并 +1；
--    不一致则返回服务器 rev + payload，前端判定「云端赢」。
--    p_device 仅用于日志语义，表里没有该列，忽略。
-- ------------------------------------------------------------
create or replace function public.save_state(
  p_code text,
  p_payload jsonb,
  p_rev int,
  p_device text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_rev int;
  v_payload jsonb;
begin
  if p_code is null or length(trim(p_code)) = 0 then
    return jsonb_build_object('ok', false, 'err', 'bad_code');
  end if;

  -- 保证外键父行存在
  insert into families (family_code)
  values (p_code)
  on conflict (family_code) do nothing;

  select rev, payload into v_rev, v_payload
  from family_state
  where family_code = p_code
  for update;

  if not found then
    insert into family_state (family_code, payload, rev, updated_at)
    values (p_code, coalesce(p_payload, '{}'::jsonb), 1, now());
    return jsonb_build_object('ok', true, 'rev', 1);
  end if;

  if v_rev <> coalesce(p_rev, -1) then
    return jsonb_build_object('ok', false, 'err', 'conflict', 'rev', v_rev, 'payload', v_payload);
  end if;

  update family_state
     set payload = coalesce(p_payload, '{}'::jsonb),
         rev = v_rev + 1,
         updated_at = now()
   where family_code = p_code;

  return jsonb_build_object('ok', true, 'rev', v_rev + 1);
end;
$$;

-- ------------------------------------------------------------
-- 4. snapshot(p_code) → { ok, rev }
--    把当前状态存一条快照，顺手清掉 30 天前的。
-- ------------------------------------------------------------
create or replace function public.snapshot(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_rev int;
  v_payload jsonb;
begin
  select rev, payload into v_rev, v_payload
  from family_state
  where family_code = p_code;

  if not found then
    return jsonb_build_object('ok', false, 'err', 'not_found');
  end if;

  insert into backups (family_code, payload, rev)
  values (p_code, v_payload, v_rev);

  delete from backups
  where family_code = p_code
    and created_at < now() - interval '30 days';

  return jsonb_build_object('ok', true, 'rev', v_rev);
end;
$$;

-- ------------------------------------------------------------
-- 5. check_parent(p_code, p_pin) → boolean
--    连续错 5 次锁 10 分钟；永不返回 parent_code 本身。
-- ------------------------------------------------------------
create or replace function public.check_parent(p_code text, p_pin text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_parent text;
  v_failed int;
  v_locked timestamptz;
begin
  select parent_code, failed_attempts, locked_until
    into v_parent, v_failed, v_locked
  from families
  where family_code = p_code;

  if not found then
    return false;
  end if;

  if v_locked is not null and v_locked > now() then
    return false;
  end if;

  if p_pin is not null and p_pin = v_parent then
    update families
       set failed_attempts = 0, locked_until = null
     where family_code = p_code;
    return true;
  end if;

  v_failed := coalesce(v_failed, 0) + 1;

  update families
     set failed_attempts = v_failed,
         locked_until = case
           when v_failed >= 5 then now() + interval '10 minutes'
           else null
         end
   where family_code = p_code;

  return false;
end;
$$;

-- ------------------------------------------------------------
-- 6. list_backups(p_code) → table(id, created_at, rev)
-- ------------------------------------------------------------
create or replace function public.list_backups(p_code text)
returns table (id uuid, created_at timestamptz, rev int)
language sql
security definer
set search_path = public
as $$
  select b.id, b.created_at, b.rev
  from backups b
  where b.family_code = p_code
  order by b.created_at desc
  limit 30;
$$;

-- ------------------------------------------------------------
-- 7. restore_backup(p_code, p_backup_id) → { ok, rev }
--    把指定快照写回当前状态，rev 继续 +1（不倒退版本号）。
-- ------------------------------------------------------------
create or replace function public.restore_backup(p_code text, p_backup_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_payload jsonb;
  v_cur int;
begin
  select payload into v_payload
  from backups
  where id = p_backup_id and family_code = p_code;

  if not found then
    return jsonb_build_object('ok', false, 'err', 'not_found');
  end if;

  select rev into v_cur
  from family_state
  where family_code = p_code
  for update;

  if not found then
    insert into family_state (family_code, payload, rev, updated_at)
    values (p_code, v_payload, 1, now());
    return jsonb_build_object('ok', true, 'rev', 1);
  end if;

  update family_state
     set payload = v_payload,
         rev = v_cur + 1,
         updated_at = now()
   where family_code = p_code;

  return jsonb_build_object('ok', true, 'rev', v_cur + 1);
end;
$$;

-- ------------------------------------------------------------
-- 授权：anon 必须能调用，否则前端还是 PGRST202 / 权限错误
-- ------------------------------------------------------------
grant execute on function public.load_state(text)                    to anon, authenticated;
grant execute on function public.create_family(text, text)           to anon, authenticated;
grant execute on function public.save_state(text, jsonb, int, text)  to anon, authenticated;
grant execute on function public.snapshot(text)                      to anon, authenticated;
grant execute on function public.check_parent(text, text)            to anon, authenticated;
grant execute on function public.list_backups(text)                  to anon, authenticated;
grant execute on function public.restore_backup(text, uuid)          to anon, authenticated;

-- 让 PostgREST 立刻刷新函数缓存，省得等几十秒
notify pgrst, 'reload schema';

-- ------------------------------------------------------------
-- 回滚（需要时手动取消注释执行）
-- ------------------------------------------------------------
-- drop function if exists public.load_state(text);
-- drop function if exists public.create_family(text, text);
-- drop function if exists public.save_state(text, jsonb, int, text);
-- drop function if exists public.snapshot(text);
-- drop function if exists public.check_parent(text, text);
-- drop function if exists public.list_backups(text);
-- drop function if exists public.restore_backup(text, uuid);
