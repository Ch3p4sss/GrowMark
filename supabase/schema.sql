-- ============================================================================
-- GrowMark MVP — Esquema SQL inicial para Supabase (PostgreSQL + Storage + RLS)
-- Moneda: Soles peruanos (S/) | Idioma: Español (Perú)
-- ============================================================================

create extension if not exists "pgcrypto";

-- Función reutilizable para actualizar updated_at automáticamente
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ============================================================================
-- FASE 1: Perfil de Marca (brand_profiles)
-- ============================================================================
create table if not exists public.brand_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  business_name text not null check (char_length(trim(business_name)) >= 2),
  industry text not null check (char_length(trim(industry)) >= 2),
  logo_url text,
  primary_color text not null default '#0B6B57' check (primary_color ~ '^#[0-9A-Fa-f]{6}$'),
  secondary_color text not null default '#E87A48' check (secondary_color ~ '^#[0-9A-Fa-f]{6}$'),
  whatsapp_number text not null check (whatsapp_number ~ '^[0-9]{9,15}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists set_brand_profiles_updated_at on public.brand_profiles;
create trigger set_brand_profiles_updated_at
before update on public.brand_profiles
for each row execute function public.handle_updated_at();

-- ============================================================================
-- FASE 2: Diagnóstico Rápido (business_diagnostics)
-- ============================================================================
create table if not exists public.business_diagnostics (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brand_profiles(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  monthly_budget_pen numeric(10, 2) not null default 0 check (monthly_budget_pen >= 0),
  main_goal text not null,
  target_audience text not null,
  posting_frequency text not null,
  ai_summary text,
  created_at timestamptz not null default now()
);

create index if not exists idx_business_diagnostics_brand_id
  on public.business_diagnostics(brand_id);

-- ============================================================================
-- FASE 2: Generador de Copys con IA (US19) y Calendario Mensual (content_items)
-- ============================================================================
create table if not exists public.content_items (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brand_profiles(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  product_or_promo text not null,
  price_pen numeric(10, 2) check (price_pen is null or price_pen >= 0),
  tone text not null default 'cercano',
  proposals jsonb not null default '[]'::jsonb,
  selected_copy text check (selected_copy is null or char_length(selected_copy) <= 2200),
  selected_hashtags text[] not null default '{}',
  scheduled_date date,
  status text not null default 'borrador' check (status in ('borrador', 'listo', 'copiado')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_content_items_brand_scheduled
  on public.content_items(brand_id, scheduled_date);

drop trigger if exists set_content_items_updated_at on public.content_items;
create trigger set_content_items_updated_at
before update on public.content_items
for each row execute function public.handle_updated_at();

-- ============================================================================
-- FASE 3: Enlaces Directos a WhatsApp — US30 (whatsapp_links)
-- ============================================================================
create table if not exists public.whatsapp_links (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brand_profiles(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  label text not null,
  prefilled_message text not null,
  wa_me_url text not null check (wa_me_url ~ '^https://wa\.me/[0-9]{9,15}'),
  created_at timestamptz not null default now()
);

create index if not exists idx_whatsapp_links_brand_id
  on public.whatsapp_links(brand_id);

-- ============================================================================
-- FASE 3: Zona de Entrega en Mapa — US28 (delivery_zones, radio 5 km a 25 km)
-- ============================================================================
create table if not exists public.delivery_zones (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null unique references public.brand_profiles(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  zone_name text not null default 'Mi zona de entrega',
  center_lat double precision not null check (center_lat between -90 and 90),
  center_lng double precision not null check (center_lng between -180 and 180),
  radius_km integer not null check (radius_km >= 5 and radius_km <= 25),
  updated_at timestamptz not null default now()
);

drop trigger if exists set_delivery_zones_updated_at on public.delivery_zones;
create trigger set_delivery_zones_updated_at
before update on public.delivery_zones
for each row execute function public.handle_updated_at();

-- ============================================================================
-- FASE 4: Métricas Manuales y Semáforo ROI — US35 (roi_records)
-- ============================================================================
create table if not exists public.roi_records (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brand_profiles(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  period_month date not null,
  investment_pen numeric(10, 2) not null check (investment_pen >= 0),
  orders_count integer not null default 0 check (orders_count >= 0),
  revenue_pen numeric(10, 2) not null check (revenue_pen >= 0),
  roi_percentage numeric(8, 2) generated always as (
    case
      when investment_pen > 0 then round(((revenue_pen - investment_pen) / investment_pen) * 100, 2)
      else 0
    end
  ) stored,
  roi_status text not null check (roi_status in ('rentable', 'equilibrio', 'perdida')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (brand_id, period_month)
);

create index if not exists idx_roi_records_brand_period
  on public.roi_records(brand_id, period_month desc);

drop trigger if exists set_roi_records_updated_at on public.roi_records;
create trigger set_roi_records_updated_at
before update on public.roi_records
for each row execute function public.handle_updated_at();

-- ============================================================================
-- ROW LEVEL SECURITY (RLS): Cada usuario solo accede a sus propios datos
-- ============================================================================
alter table public.brand_profiles enable row level security;
alter table public.business_diagnostics enable row level security;
alter table public.content_items enable row level security;
alter table public.whatsapp_links enable row level security;
alter table public.delivery_zones enable row level security;
alter table public.roi_records enable row level security;

-- Políticas para brand_profiles
create policy "Usuarios gestionan su propio perfil de marca"
  on public.brand_profiles
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Políticas para business_diagnostics
create policy "Usuarios gestionan sus propios diagnósticos"
  on public.business_diagnostics
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Políticas para content_items
create policy "Usuarios gestionan sus propios contenidos"
  on public.content_items
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Políticas para whatsapp_links
create policy "Usuarios gestionan sus propios enlaces de WhatsApp"
  on public.whatsapp_links
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Políticas para delivery_zones
create policy "Usuarios gestionan su propia zona de entrega"
  on public.delivery_zones
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Políticas para roi_records
create policy "Usuarios gestionan sus propios registros de ROI"
  on public.roi_records
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ============================================================================
-- SUPABASE STORAGE: Bucket brand-logos (PNG/JPG máx. 5 MB)
-- ============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'brand-logos',
  'brand-logos',
  true,
  5242880,
  array['image/png', 'image/jpeg']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Lectura pública de logos
create policy "Logos públicos para lectura"
  on storage.objects
  for select
  using (bucket_id = 'brand-logos');

-- Subida/actualización/borrado restringido a la carpeta del propio usuario (<user_id>/archivo)
create policy "Usuarios suben su propio logo"
  on storage.objects
  for insert
  with check (
    bucket_id = 'brand-logos'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Usuarios actualizan su propio logo"
  on storage.objects
  for update
  using (
    bucket_id = 'brand-logos'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Usuarios eliminan su propio logo"
  on storage.objects
  for delete
  using (
    bucket_id = 'brand-logos'
    and auth.uid()::text = (storage.foldername(name))[1]
  );
