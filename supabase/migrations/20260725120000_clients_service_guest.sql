ALTER TABLE clients
  ADD COLUMN IF NOT EXISTS participates_in_bonus BOOLEAN NOT NULL DEFAULT true;

-- Служебный клиент «гость» в каждом филиале (без бонусной программы)
INSERT INTO clients (name, phone, branch_id, participates_in_bonus)
SELECT 'Гость (без регистрации)', '88000000000', branch_id, false
FROM (VALUES ('vampilova'), ('shelekhov')) AS b(branch_id)
WHERE NOT EXISTS (
  SELECT 1 FROM clients c
  WHERE c.branch_id = b.branch_id AND c.phone = '88000000000'
);
