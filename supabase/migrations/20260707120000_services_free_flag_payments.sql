-- Флаг «считать в программу 6-я бесплатная» + убрать СБП (как наличные)

ALTER TABLE services
  ADD COLUMN IF NOT EXISTS counts_toward_free BOOLEAN NOT NULL DEFAULT true;

-- Существующие стрижки участвуют в бонусной программе
UPDATE services
SET counts_toward_free = true
WHERE name ILIKE '%стриж%' OR name ILIKE '%бород%';

-- Переводы СБП → наличные, затем удалить способ оплаты
DO $$
DECLARE
  cash_id UUID;
  sbp_id UUID;
BEGIN
  SELECT id INTO cash_id FROM payment_methods WHERE name = 'Наличные' LIMIT 1;
  SELECT id INTO sbp_id FROM payment_methods
    WHERE name ILIKE '%сбп%' OR name ILIKE '%перевод%'
    LIMIT 1;

  IF cash_id IS NOT NULL AND sbp_id IS NOT NULL AND cash_id <> sbp_id THEN
    UPDATE visits SET payment_method_id = cash_id WHERE payment_method_id = sbp_id;
  END IF;

  DELETE FROM payment_methods
  WHERE name ILIKE '%сбп%' OR name ILIKE '%перевод%';
END $$;

NOTIFY pgrst, 'reload schema';
