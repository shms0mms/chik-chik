-- Безопасное объединение дубликатов клиентов (один номер = одна карточка).
-- Визиты НЕ удаляются — переносятся на «главную» карточку.
-- Запускать в Supabase → SQL Editor.

-- ============================================================
-- ШАГ 1. Только просмотр — что будет объединено
-- ============================================================
WITH ranked AS (
  SELECT
    c.id,
    c.branch_id,
    c.phone,
    c.name,
    c.created_at,
    COUNT(v.id) AS visit_count,
    ROW_NUMBER() OVER (
      PARTITION BY c.branch_id, c.phone
      ORDER BY
        COUNT(v.id) DESC,
        CASE WHEN COALESCE(TRIM(c.name), '') = '' THEN 1 ELSE 0 END,
        c.created_at ASC
    ) AS rn
  FROM clients c
  LEFT JOIN visits v ON v.client_id = c.id
  GROUP BY c.id, c.branch_id, c.phone, c.name, c.created_at
)
SELECT
  branch_id,
  phone,
  id,
  name,
  visit_count,
  created_at,
  CASE WHEN rn = 1 THEN 'ОСТАВИТЬ' ELSE 'УДАЛИТЬ (визиты перенесутся)' END AS action
FROM ranked
WHERE (branch_id, phone) IN (
  SELECT branch_id, phone
  FROM clients
  GROUP BY branch_id, phone
  HAVING COUNT(*) > 1
)
ORDER BY branch_id, phone, rn;

-- ============================================================
-- ШАГ 2. Объединение (выполнить после проверки шага 1)
-- ============================================================
BEGIN;

WITH dup_groups AS (
  SELECT branch_id, phone
  FROM clients
  GROUP BY branch_id, phone
  HAVING COUNT(*) > 1
),
ranked AS (
  SELECT
    c.id,
    c.branch_id,
    c.phone,
    ROW_NUMBER() OVER (
      PARTITION BY c.branch_id, c.phone
      ORDER BY
        (SELECT COUNT(*) FROM visits v WHERE v.client_id = c.id) DESC,
        CASE WHEN COALESCE(TRIM(c.name), '') = '' THEN 1 ELSE 0 END,
        c.created_at ASC
    ) AS rn
  FROM clients c
  INNER JOIN dup_groups d ON d.branch_id = c.branch_id AND d.phone = c.phone
),
keepers AS (
  SELECT branch_id, phone, id AS keeper_id
  FROM ranked
  WHERE rn = 1
),
dupes AS (
  SELECT r.id AS dupe_id, k.keeper_id
  FROM ranked r
  JOIN keepers k ON k.branch_id = r.branch_id AND k.phone = r.phone
  WHERE r.rn > 1
)
UPDATE visits v
SET client_id = d.keeper_id
FROM dupes d
WHERE v.client_id = d.dupe_id;

WITH dup_groups AS (
  SELECT branch_id, phone
  FROM clients
  GROUP BY branch_id, phone
  HAVING COUNT(*) > 1
),
ranked AS (
  SELECT
    c.id,
    c.branch_id,
    c.phone,
    ROW_NUMBER() OVER (
      PARTITION BY c.branch_id, c.phone
      ORDER BY
        (SELECT COUNT(*) FROM visits v WHERE v.client_id = c.id) DESC,
        CASE WHEN COALESCE(TRIM(c.name), '') = '' THEN 1 ELSE 0 END,
        c.created_at ASC
    ) AS rn
  FROM clients c
  INNER JOIN dup_groups d ON d.branch_id = c.branch_id AND d.phone = c.phone
),
dupes AS (
  SELECT r.id AS dupe_id
  FROM ranked r
  WHERE r.rn > 1
)
DELETE FROM clients c
USING dupes d
WHERE c.id = d.dupe_id;

COMMIT;

-- ============================================================
-- ШАГ 3. Уникальный индекс (после шага 2)
-- ============================================================
CREATE UNIQUE INDEX IF NOT EXISTS idx_clients_branch_phone_unique ON clients (branch_id, phone);
