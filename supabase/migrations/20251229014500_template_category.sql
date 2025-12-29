-- Add 'category' column if not exists (idempotent check not super easy in plain SQL without plpgsql block, using alter table directly)
-- Assuming clean slate or accept error if exists. Better to use a specific migration.
 
alter table message_templates add column if not exists category text default 'Cobrança';
