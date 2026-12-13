-- Forged Lore â€” core schema
-- Tables, constraints, indexes and timestamp triggers.

create schema if not exists extensions;
create extension if not exists pg_trgm with schema extensions;

-- â”€â”€â”€ Shared helpers â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- â”€â”€â”€ Enumerations â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
create type public.content_status as enum ('draft', 'published', 'archived');
create type public.inquiry_type as enum ('general', 'product', 'wholesale', 'distribution', 'custom_forging');
create type public.inquiry_status as enum ('new', 'read', 'in_progress', 'replied', 'completed', 'archived', 'spam');
create type public.delivery_status as enum ('pending', 'sent', 'failed', 'not_configured', 'skipped');
create type public.measure_unit as enum ('mm', 'cm', 'in', 'g', 'kg');

-- â”€â”€â”€ Roles & permissions â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
create table public.roles (
  key text primary key check (key ~ '^[a-z_]+$'),
  name text not null,
  description text not null default '',
  rank int not null default 0
);

create table public.permissions (
  key text primary key check (key ~ '^[a-z_]+\.[a-z_]+$'),
  description text not null default ''
);

create table public.role_permissions (
  role_key text not null references public.roles(key) on delete cascade,
  permission_key text not null references public.permissions(key) on delete cascade,
  primary key (role_key, permission_key)
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default '',
  is_active boolean not null default true,
  last_sign_in_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index profiles_email_key on public.profiles (lower(email));
create trigger profiles_updated_at before update on public.profiles for each row execute function public.set_updated_at();

-- One role per staff member keeps the permission model easy to reason about.
create table public.user_roles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  role_key text not null references public.roles(key),
  assigned_by uuid references public.profiles(id) on delete set null,
  assigned_at timestamptz not null default now()
);

-- â”€â”€â”€ Media library â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
create table public.media_assets (
  id uuid primary key default gen_random_uuid(),
  -- display copy (optimised WebP) in the public "media" bucket
  path text not null unique,
  -- untouched original upload in the private "media-originals" bucket
  original_path text,
  filename text not null,
  title text not null default '',
  alt_text text not null default '',
  mime_type text not null,
  original_mime_type text,
  width int check (width > 0),
  height int check (height > 0),
  size_bytes bigint not null default 0 check (size_bytes >= 0),
  original_size_bytes bigint,
  folder text not null default 'general',
  focal_x numeric(4,3) not null default 0.5 check (focal_x between 0 and 1),
  focal_y numeric(4,3) not null default 0.5 check (focal_y between 0 and 1),
  -- [{ "width": 640, "path": "..." }, ...]
  variants jsonb not null default '[]'::jsonb,
  is_placeholder boolean not null default false,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index media_assets_folder_idx on public.media_assets (folder) where deleted_at is null;
create index media_assets_search_idx on public.media_assets using gin ((filename || ' ' || alt_text || ' ' || title) extensions.gin_trgm_ops);
create trigger media_assets_updated_at before update on public.media_assets for each row execute function public.set_updated_at();

-- â”€â”€â”€ Categories â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references public.categories(id) on delete restrict,
  name text not null check (length(name) between 1 and 120),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description text not null default '',
  cover_media_id uuid references public.media_assets(id) on delete set null,
  display_order int not null default 0,
  is_published boolean not null default false,
  is_featured boolean not null default false,
  seo_title text,
  seo_description text,
  seo_image_id uuid references public.media_assets(id) on delete set null,
  noindex boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint categories_not_self_parent check (parent_id is null or parent_id <> id)
);
create index categories_parent_idx on public.categories (parent_id);
create index categories_public_idx on public.categories (is_published, display_order) where deleted_at is null;
create trigger categories_updated_at before update on public.categories for each row execute function public.set_updated_at();

-- Prevent circular parent chains (A â†’ B â†’ A).
create or replace function public.prevent_category_cycle()
returns trigger language plpgsql as $$
declare
  cursor_id uuid := new.parent_id;
  depth int := 0;
begin
  while cursor_id is not null loop
    if cursor_id = new.id then
      raise exception 'Circular category relationship is not allowed' using errcode = 'check_violation';
    end if;
    depth := depth + 1;
    if depth > 20 then
      raise exception 'Category nesting is too deep' using errcode = 'check_violation';
    end if;
    select parent_id into cursor_id from public.categories where id = cursor_id;
  end loop;
  return new;
end $$;
create trigger categories_no_cycle before insert or update of parent_id on public.categories
  for each row execute function public.prevent_category_cycle();

-- â”€â”€â”€ Products â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
create table public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 160),
  sku text not null check (sku ~ '^[A-Za-z0-9][A-Za-z0-9._-]{0,47}$'),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  primary_category_id uuid references public.categories(id) on delete restrict,
  short_description text not null default '',
  description text not null default '',
  craftsmanship_notes text not null default '',
  care_instructions text not null default '',
  customization_available boolean not null default false,
  customization_notes text not null default '',
  status public.content_status not null default 'draft',
  is_featured boolean not null default false,
  is_new_arrival boolean not null default false,
  featured_order int not null default 0,
  display_order int not null default 0,
  published_at timestamptz,
  seo_title text,
  seo_description text,
  canonical_url text,
  seo_image_id uuid references public.media_assets(id) on delete set null,
  noindex boolean not null default false,
  search_document tsvector,
  created_by uuid references public.profiles(id) on delete set null,
  updated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create unique index products_sku_key on public.products (upper(sku));
create index products_public_idx on public.products (status, published_at desc) where deleted_at is null;
create index products_category_idx on public.products (primary_category_id);
create index products_featured_idx on public.products (featured_order) where is_featured and deleted_at is null;
create index products_search_idx on public.products using gin (search_document);
create index products_name_trgm_idx on public.products using gin (name extensions.gin_trgm_ops);
create trigger products_updated_at before update on public.products for each row execute function public.set_updated_at();

-- Additional (sub)category memberships.
create table public.product_categories (
  product_id uuid not null references public.products(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete cascade,
  primary key (product_id, category_id)
);
create index product_categories_category_idx on public.product_categories (category_id);

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  media_id uuid not null references public.media_assets(id) on delete restrict,
  position int not null default 0,
  is_primary boolean not null default false,
  unique (product_id, media_id)
);
create index product_images_product_idx on public.product_images (product_id, position);
create index product_images_media_idx on public.product_images (media_id);
create unique index product_images_one_primary on public.product_images (product_id) where is_primary;

-- â”€â”€â”€ Specifications (admin-definable, category-specific) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
create table public.specification_definitions (
  id uuid primary key default gen_random_uuid(),
  key text not null unique check (key ~ '^[a-z][a-z0-9_]{1,47}$'),
  label text not null,
  value_type text not null check (value_type in ('text', 'number')),
  -- which units an administrator may choose for numeric values
  unit_kind text not null default 'none' check (unit_kind in ('none', 'length', 'weight')),
  is_filterable boolean not null default false,
  display_order int not null default 0,
  created_at timestamptz not null default now()
);

-- If a definition has no rows here it applies to every category.
create table public.specification_definition_categories (
  definition_id uuid not null references public.specification_definitions(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete cascade,
  primary key (definition_id, category_id)
);

create table public.product_specifications (
  product_id uuid not null references public.products(id) on delete cascade,
  definition_id uuid not null references public.specification_definitions(id) on delete cascade,
  value_text text,
  value_number numeric(12,3),
  unit public.measure_unit,
  primary key (product_id, definition_id),
  constraint product_specifications_has_value check (value_text is not null or value_number is not null)
);
create index product_specifications_filter_idx on public.product_specifications (definition_id, lower(value_text));

-- â”€â”€â”€ Tags â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
create table public.tags (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);
create table public.product_tags (
  product_id uuid not null references public.products(id) on delete cascade,
  tag_id uuid not null references public.tags(id) on delete cascade,
  primary key (product_id, tag_id)
);
create index product_tags_tag_idx on public.product_tags (tag_id);

-- Keep products.search_document in sync (name, SKU, descriptions, category, tags, text specs).
create or replace function public.refresh_product_search(p_product_id uuid)
returns void language sql security definer set search_path = public as $$
  update public.products p set search_document =
      setweight(to_tsvector('simple', coalesce(p.name, '') || ' ' || coalesce(p.sku, '')), 'A')
   || setweight(to_tsvector('english', coalesce((select string_agg(t.name, ' ') from public.product_tags pt join public.tags t on t.id = pt.tag_id where pt.product_id = p.id), '')), 'B')
   || setweight(to_tsvector('english', coalesce((select c.name from public.categories c where c.id = p.primary_category_id), '')), 'B')
   || setweight(to_tsvector('english', coalesce((select string_agg(ps.value_text, ' ') from public.product_specifications ps where ps.product_id = p.id and ps.value_text is not null), '')), 'C')
   || setweight(to_tsvector('english', coalesce(p.short_description, '')), 'C')
   || setweight(to_tsvector('english', coalesce(p.description, '')), 'D')
  where p.id = p_product_id;
$$;

create or replace function public.products_search_trigger()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.refresh_product_search(new.id);
  return null;
end $$;
create trigger products_search_refresh after insert or update of name, sku, short_description, description, primary_category_id
  on public.products for each row execute function public.products_search_trigger();

create or replace function public.product_child_search_trigger()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.refresh_product_search(coalesce(new.product_id, old.product_id));
  return null;
end $$;
create trigger product_tags_search_refresh after insert or delete on public.product_tags
  for each row execute function public.product_child_search_trigger();
create trigger product_specs_search_refresh after insert or update or delete on public.product_specifications
  for each row execute function public.product_child_search_trigger();

-- â”€â”€â”€ Pages & revisions â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
create table public.pages (
  id uuid primary key default gen_random_uuid(),
  -- system pages (about, craftsmanship, custom_forging, contact, faq, privacy_policy) have a key
  system_key text unique check (system_key ~ '^[a-z_]+$'),
  title text not null check (length(title) between 1 and 160),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*(/[a-z0-9]+(-[a-z0-9]+)*)*$'),
  excerpt text not null default '',
  body text not null default '',
  -- structured sections: [{ "heading": "", "body": "", "media_id": null }] (FAQ uses heading = question)
  sections jsonb not null default '[]'::jsonb check (jsonb_typeof(sections) = 'array'),
  featured_media_id uuid references public.media_assets(id) on delete set null,
  gallery_media_ids uuid[] not null default '{}',
  status public.content_status not null default 'draft',
  published_at timestamptz,
  show_in_sitemap boolean not null default true,
  seo_title text,
  seo_description text,
  seo_image_id uuid references public.media_assets(id) on delete set null,
  noindex boolean not null default false,
  created_by uuid references public.profiles(id) on delete set null,
  updated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index pages_public_idx on public.pages (status) where deleted_at is null;
create trigger pages_updated_at before update on public.pages for each row execute function public.set_updated_at();

create table public.page_revisions (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references public.pages(id) on delete cascade,
  snapshot jsonb not null,
  note text not null default '',
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index page_revisions_page_idx on public.page_revisions (page_id, created_at desc);

-- â”€â”€â”€ Homepage â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
-- Working (draft) set of homepage sections edited in the admin portal.
create table public.homepage_sections (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('hero', 'collections', 'introduction', 'featured_products', 'craftsmanship', 'custom_forging')),
  position int not null default 0,
  is_enabled boolean not null default true,
  content jsonb not null default '{}'::jsonb check (jsonb_typeof(content) = 'object'),
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);
create unique index homepage_sections_type_key on public.homepage_sections (type);
create trigger homepage_sections_updated_at before update on public.homepage_sections for each row execute function public.set_updated_at();

-- Immutable published snapshots; the public homepage renders the newest one.
create table public.homepage_revisions (
  id uuid primary key default gen_random_uuid(),
  sections jsonb not null check (jsonb_typeof(sections) = 'array'),
  note text not null default '',
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index homepage_revisions_created_idx on public.homepage_revisions (created_at desc);

-- â”€â”€â”€ Inquiries â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
create sequence public.inquiry_reference_seq;

create table public.inquiries (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default ('FL-' || to_char(now(), 'YYMMDD') || '-' || lpad(nextval('public.inquiry_reference_seq')::text, 5, '0')),
  full_name text not null check (length(full_name) between 1 and 120),
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  company text,
  country text not null check (length(country) between 2 and 80),
  phone text,
  inquiry_type public.inquiry_type not null default 'general',
  product_id uuid references public.products(id) on delete set null,
  product_name text,
  product_reference text,
  quantity text,
  message text not null check (length(message) between 1 and 5000),
  status public.inquiry_status not null default 'new',
  is_read boolean not null default false,
  assigned_to uuid references public.profiles(id) on delete set null,
  notification_status public.delivery_status not null default 'pending',
  notification_error text,
  acknowledgment_status public.delivery_status not null default 'skipped',
  submission_fingerprint text,
  source_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index inquiries_status_idx on public.inquiries (status, created_at desc) where deleted_at is null;
create index inquiries_country_idx on public.inquiries (country);
create index inquiries_product_idx on public.inquiries (product_id);
create index inquiries_fingerprint_idx on public.inquiries (submission_fingerprint, created_at desc);
create index inquiries_search_idx on public.inquiries using gin ((full_name || ' ' || email || ' ' || coalesce(company, '') || ' ' || reference) extensions.gin_trgm_ops);
create trigger inquiries_updated_at before update on public.inquiries for each row execute function public.set_updated_at();

create table public.inquiry_attachments (
  id uuid primary key default gen_random_uuid(),
  inquiry_id uuid not null references public.inquiries(id) on delete cascade,
  path text not null unique,
  filename text not null,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes > 0),
  created_at timestamptz not null default now()
);
create index inquiry_attachments_inquiry_idx on public.inquiry_attachments (inquiry_id);

create table public.inquiry_notes (
  id uuid primary key default gen_random_uuid(),
  inquiry_id uuid not null references public.inquiries(id) on delete cascade,
  author_id uuid references public.profiles(id) on delete set null,
  body text not null check (length(body) between 1 and 5000),
  created_at timestamptz not null default now()
);
create index inquiry_notes_inquiry_idx on public.inquiry_notes (inquiry_id, created_at);

create table public.inquiry_correspondence (
  id uuid primary key default gen_random_uuid(),
  inquiry_id uuid not null references public.inquiries(id) on delete cascade,
  direction text not null default 'outbound' check (direction in ('outbound', 'inbound')),
  subject text not null,
  body text not null,
  sent_by uuid references public.profiles(id) on delete set null,
  delivery_status public.delivery_status not null default 'pending',
  provider_message_id text,
  error text,
  created_at timestamptz not null default now()
);
create index inquiry_correspondence_inquiry_idx on public.inquiry_correspondence (inquiry_id, created_at);

-- â”€â”€â”€ Navigation â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
create table public.navigation_menus (
  id uuid primary key default gen_random_uuid(),
  key text not null unique check (key ~ '^[a-z_]+$'),
  name text not null
);

create table public.navigation_items (
  id uuid primary key default gen_random_uuid(),
  menu_id uuid not null references public.navigation_menus(id) on delete cascade,
  parent_id uuid references public.navigation_items(id) on delete cascade,
  label text not null check (length(label) between 1 and 60),
  url text not null check (url ~ '^(/|https://|mailto:|tel:)' and url !~* '^\s*(javascript|data|vbscript):'),
  -- special marker: when true the item's dropdown is populated from published categories
  auto_categories boolean not null default false,
  open_in_new_tab boolean not null default false,
  position int not null default 0,
  is_visible boolean not null default true
);
create index navigation_items_menu_idx on public.navigation_items (menu_id, position);

-- â”€â”€â”€ Settings â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
create table public.site_settings (
  key text primary key check (key ~ '^[a-z_]+$'),
  value jsonb not null,
  -- only public settings are readable by anonymous visitors
  is_public boolean not null default false,
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);
create trigger site_settings_updated_at before update on public.site_settings for each row execute function public.set_updated_at();

-- â”€â”€â”€ SEO redirects â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
create table public.seo_redirects (
  id uuid primary key default gen_random_uuid(),
  source_path text not null unique check (source_path ~ '^/[^\s]*$' and source_path !~ '^/admin'),
  destination_path text not null check (destination_path ~ '^(/[^\s]*|https://[^\s]+)$'),
  status_code int not null default 301 check (status_code in (301, 302, 307, 308)),
  is_active boolean not null default true,
  hits int not null default 0,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint seo_redirects_not_self check (source_path <> destination_path)
);

-- Reject redirect chains that would loop back to the source.
create or replace function public.prevent_redirect_loop()
returns trigger language plpgsql as $$
declare
  cursor_path text := new.destination_path;
  hops int := 0;
begin
  while cursor_path is not null loop
    if cursor_path = new.source_path then
      raise exception 'Redirect loop detected' using errcode = 'check_violation';
    end if;
    hops := hops + 1;
    exit when hops > 10;
    select destination_path into cursor_path from public.seo_redirects
      where source_path = cursor_path and is_active and id <> new.id;
  end loop;
  return new;
end $$;
create trigger seo_redirects_no_loop before insert or update on public.seo_redirects
  for each row execute function public.prevent_redirect_loop();

-- â”€â”€â”€ Audit logs â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles(id) on delete set null,
  actor_email text,
  action text not null,
  resource_type text not null,
  resource_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index audit_logs_created_idx on public.audit_logs (created_at desc);
create index audit_logs_resource_idx on public.audit_logs (resource_type, resource_id);

-- â”€â”€â”€ Analytics (cookieless, first-party) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
create table public.analytics_events (
  id bigint generated always as identity primary key,
  occurred_at timestamptz not null default now(),
  event_type text not null check (event_type in ('pageview', 'inquiry')),
  path text not null,
  referrer_host text,
  country text,
  device text check (device in ('mobile', 'tablet', 'desktop', 'bot', 'unknown')),
  -- daily-rotating salted hash; cannot be reversed to an IP address
  visitor_hash text,
  product_id uuid references public.products(id) on delete set null,
  category_id uuid references public.categories(id) on delete set null
);
create index analytics_events_time_idx on public.analytics_events (occurred_at desc);
create index analytics_events_product_idx on public.analytics_events (product_id, occurred_at) where product_id is not null;
create index analytics_events_category_idx on public.analytics_events (category_id, occurred_at) where category_id is not null;

-- â”€â”€â”€ Rate limiting (works on serverless; no external service needed) â”€â”€â”€â”€â”€â”€â”€â”€
create table public.rate_limits (
  key text primary key,
  count int not null default 0,
  window_start timestamptz not null default now()
);
