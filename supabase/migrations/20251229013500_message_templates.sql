create table if not exists message_templates (
  id uuid default gen_random_uuid() primary key,
  title text not null,
  content text not null,
  type text default 'whatsapp',
  created_at timestamptz default now()
);

-- RLS Policies (Open for now as user is single-tenant admin)
alter table message_templates enable row level security;

create policy "Enable all access for authenticated users"
on message_templates for all
to anon, authenticated
using (true)
with check (true);
