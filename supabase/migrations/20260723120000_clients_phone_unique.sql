CREATE UNIQUE INDEX IF NOT EXISTS idx_clients_branch_phone_unique ON clients (branch_id, phone);
