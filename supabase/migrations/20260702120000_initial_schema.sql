-- Чик Чик: облачная схема PostgreSQL (Supabase)

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  price NUMERIC(10, 2) NOT NULL CHECK (price >= 0)
);

CREATE TABLE IF NOT EXISTS employees (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  branch_id TEXT NOT NULL CHECK (branch_id IN ('vampilova', 'shelekhov'))
);

CREATE TABLE IF NOT EXISTS payment_methods (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL,
  branch_id TEXT NOT NULL CHECK (branch_id IN ('vampilova', 'shelekhov')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS visits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  service_id UUID NOT NULL REFERENCES services(id) ON DELETE RESTRICT,
  employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE RESTRICT,
  payment_method_id UUID REFERENCES payment_methods(id) ON DELETE SET NULL,
  branch_id TEXT NOT NULL CHECK (branch_id IN ('vampilova', 'shelekhov')),
  price NUMERIC(10, 2) NOT NULL DEFAULT 0,
  free BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_clients_branch ON clients(branch_id);
CREATE INDEX IF NOT EXISTS idx_visits_branch ON visits(branch_id);
CREATE INDEX IF NOT EXISTS idx_visits_client ON visits(client_id);
CREATE INDEX IF NOT EXISTS idx_visits_created ON visits(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_employees_branch ON employees(branch_id);

ALTER TABLE services ENABLE ROW LEVEL SECURITY;
ALTER TABLE employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_methods ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE visits ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "services_auth" ON services;
DROP POLICY IF EXISTS "employees_auth" ON employees;
DROP POLICY IF EXISTS "payment_methods_auth" ON payment_methods;
DROP POLICY IF EXISTS "clients_auth" ON clients;
DROP POLICY IF EXISTS "visits_auth" ON visits;

CREATE POLICY "services_auth" ON services FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "employees_auth" ON employees FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "payment_methods_auth" ON payment_methods FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "clients_auth" ON clients FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "visits_auth" ON visits FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Начальные данные (только если таблицы пустые)
INSERT INTO services (name, price)
SELECT v.name, v.price
FROM (VALUES
  ('Мужская стрижка', 800),
  ('Женская стрижка', 1500),
  ('Стрижка машинкой', 500),
  ('Стрижка бороды', 400),
  ('Детская стрижка', 600)
) AS v(name, price)
WHERE NOT EXISTS (SELECT 1 FROM services LIMIT 1);

INSERT INTO employees (name, branch_id)
SELECT v.name, v.branch_id
FROM (VALUES
  ('Анна', 'vampilova'),
  ('Игорь', 'vampilova'),
  ('Марина', 'shelekhov'),
  ('Олег', 'shelekhov')
) AS v(name, branch_id)
WHERE NOT EXISTS (SELECT 1 FROM employees LIMIT 1);

INSERT INTO payment_methods (name)
SELECT v.name
FROM (VALUES
  ('Наличные'),
  ('Карта'),
  ('Перевод (СБП)')
) AS v(name)
WHERE NOT EXISTS (SELECT 1 FROM payment_methods LIMIT 1);

-- Обновить кэш PostgREST после создания таблиц
NOTIFY pgrst, 'reload schema';
