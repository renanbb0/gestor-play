-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- SERVICES Table (Netflix, Disney+, etc.)
create table public.services (
  id uuid default uuid_generate_v4() primary key,
  name text not null,
  logo_url text,
  base_price numeric(10,2) not null,
  max_screens integer default 1, -- How many screens a typical account has
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- ACCOUNTS Table (Master accounts purchased by Admin)
create table public.accounts (
  id uuid default uuid_generate_v4() primary key,
  service_id uuid references public.services(id) on delete cascade not null,
  email_login text not null,
  password_current text not null,
  renewal_date date,
  technical_notes text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- PROFILES Table (The 1:N units sold to customers)
create table public.profiles (
  id uuid default uuid_generate_v4() primary key,
  account_id uuid references public.accounts(id) on delete cascade not null,
  profile_name text not null, -- "Tela 1", "Kids", etc.
  pin_code text,
  status text check (status in ('available', 'occupied', 'suspended')) default 'available',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- CUSTOMERS Table
create table public.customers (
  id uuid default uuid_generate_v4() primary key,
  name text not null,
  whatsapp text not null,
  email text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- SUBSCRIPTIONS Table (Linking Customer to a Profile)
create table public.subscriptions (
  id uuid default uuid_generate_v4() primary key,
  customer_id uuid references public.customers(id) on delete restrict not null,
  profile_id uuid references public.profiles(id) on delete restrict not null,
  start_date date default current_date not null,
  due_date date not null,
  payment_status text check (payment_status in ('paid', 'pending', 'overdue')) default 'pending',
  active boolean default true,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  
  -- Constraint: A profile can only have one active subscription at a time
  constraint unique_active_profile unique (profile_id, active)
);

-- RLS Policies (Simple for MVP: Admin access only logic, but we'll enable RLS)
alter table public.services enable row level security;
alter table public.accounts enable row level security;
alter table public.profiles enable row level security;
alter table public.customers enable row level security;
alter table public.subscriptions enable row level security;

-- Create policy to allow authenticated users (Admins) to do everything
create policy "Allow all for authenticated" on public.services for all using (auth.role() = 'authenticated');
create policy "Allow all for authenticated" on public.accounts for all using (auth.role() = 'authenticated');
create policy "Allow all for authenticated" on public.profiles for all using (auth.role() = 'authenticated');
create policy "Allow all for authenticated" on public.customers for all using (auth.role() = 'authenticated');
create policy "Allow all for authenticated" on public.subscriptions for all using (auth.role() = 'authenticated');
