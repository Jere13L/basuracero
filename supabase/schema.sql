-- ============================================================================
-- Basura Cero Argentina — Esquema SQL para Supabase (PostgreSQL)
-- Ejecutar en el SQL Editor de Supabase cuando se conecte la base de datos.
-- ============================================================================

-- 1. Proveedores (Cooperativas y Empresas Recicladoras)
create table if not exists public.providers (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid references auth.users(id) on delete set null,
  name text not null,
  type text not null check (type in ('Cooperativa', 'Empresa')),
  zone text not null,
  city text not null,
  address text,
  lat double precision,
  lng double precision,
  whatsapp text not null,
  email text unique not null,
  logistics text not null default 'Retiro en planta',
  billing text not null default 'Factura A / C',
  plan text not null check (plan in ('Mensual', 'Trimestral', 'Semestral', 'Anual')),
  status text not null default 'pending' check (status in ('pending', 'active', 'paused')),
  expires_at timestamptz,
  schedule text,
  min_volume text,
  description text,
  views_count integer not null default 0,
  whatsapp_clicks integer not null default 0,
  created_at timestamptz not null default now()
);

-- 2. Materiales publicados por cada proveedor
create table if not exists public.materials (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers(id) on delete cascade,
  category text not null,
  name text not null,
  format text not null,
  monthly_capacity text,
  photo_urls text[] default '{}',
  created_at timestamptz not null default now()
);

-- 3. Demandas industriales (Empresas que buscan comprar materiales)
create table if not exists public.demands (
  id uuid primary key default gen_random_uuid(),
  company_name text not null,
  category text not null,
  material_needed text not null,
  monthly_volume text not null,
  zone text not null,
  whatsapp text not null,
  notes text,
  status text not null default 'active' check (status in ('active', 'closed')),
  created_at timestamptz not null default now()
);

-- Habilitar Row Level Security (RLS)
alter table public.providers enable row level security;
alter table public.materials enable row level security;
alter table public.demands enable row level security;

-- Políticas públicas de lectura (solo proveedores activos)
create policy "Lectura publica de proveedores activos"
  on public.providers for select
  using (status = 'active');

create policy "Lectura publica de materiales de proveedores activos"
  on public.materials for select
  using (
    exists (
      select 1 from public.providers p
      where p.id = materials.provider_id and p.status = 'active'
    )
  );

create policy "Lectura publica de demandas activas"
  on public.demands for select
  using (status = 'active');
