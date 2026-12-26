-- ============================================================
-- 小星星学习岛 — 统一家长密码为 1234（含所有存量家庭与新家庭）
-- 幂等：可重复执行
-- ============================================================

ALTER TABLE public.ls_families
  ALTER COLUMN parent_code SET DEFAULT '1234';

UPDATE public.ls_families
   SET parent_code = '1234',
       failed_attempts = 0,
       locked_until = NULL
 WHERE parent_code <> '1234'
    OR failed_attempts <> 0
    OR locked_until IS NOT NULL;
