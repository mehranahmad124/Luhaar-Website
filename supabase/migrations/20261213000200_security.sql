-- Forged Lore — roles, permissions, authorization helpers and Row Level Security.

-- ─── Seed roles & permissions ───────────────────────────────────────────────
insert into public.roles (key, name, description, rank) values
  ('super_admin', 'Super Administrator', 'Full access to every module, setting, user and permission.', 100),
  ('content_manager', 'Content Manager', 'Manages products, categories, media, homepage, pages, navigation and SEO.', 50),
  ('inquiry_manager', 'Inquiry Manager', 'Manages customer inquiries, correspondence and internal notes.', 40),
  ('viewer', 'Viewer', 'Read-only access to catalogue, content and analytics.', 10);

insert into public.permissions (key, description) values
  ('dashboard.read', 'View the dashboard'),
  ('products.read', 'View products'),
  ('products.write', 'Create and edit products'),
  ('products.publish', 'Publish, unpublish and archive products'),
  ('products.delete', 'Delete and restore products'),
  ('categories.read', 'View categories'),
  ('categories.write', 'Create and edit categories'),
  ('categories.delete', 'Delete categories'),
  ('media.read', 'View the media library'),
  ('media.write', 'Upload and edit media'),
  ('media.delete', 'Delete media'),
  ('inquiries.read', 'View customer inquiries'),
  ('inquiries.write', 'Update, assign, note and reply to inquiries'),
  ('inquiries.delete', 'Delete inquiries'),
  ('inquiries.export', 'Export inquiries'),
  ('homepage.read', 'View homepage configuration'),
  ('homepage.write', 'Edit and publish the homepage'),
  ('pages.read', 'View website pages'),
  ('pages.write', 'Create, edit and publish website pages'),
  ('pages.delete', 'Delete website pages'),
  ('navigation.read', 'View navigation menus'),
  ('navigation.write', 'Edit navigation menus'),
  ('seo.read', 'View SEO reports'),
  ('seo.write', 'Edit SEO settings and redirects'),
  ('analytics.read', 'View analytics'),
  ('users.manage', 'Invite users and change roles'),
  ('settings.read', 'View website settings'),
  ('settings.write', 'Edit website settings'),
  ('audit.read', 'View activity logs'),
  ('backup.manage', 'Export data and restore content');

insert into public.role_permissions (role_key, permission_key)
select 'super_admin', key from public.permissions;

insert into public.role_permissions (role_key, permission_key)
select 'content_manager', key from public.permissions where key in (
  'dashboard.read', 'products.read', 'products.write', 'products.publish', 'products.delete',
  'categories.read', 'categories.write', 'categories.delete', 'media.read', 'media.write', 'media.delete',
  'homepage.read', 'homepage.write', 'pages.read', 'pages.write', 'pages.delete',
  'navigation.read', 'navigation.write', 'seo.read', 'seo.write', 'analytics.read');

insert into public.role_permissions (role_key, permission_key)
select 'inquiry_manager', key from public.permissions where key in (
  'dashboard.read', 'products.read', 'categories.read', 'inquiries.read', 'inquiries.write', 'inquiries.export');

insert into public.role_permissions (role_key, permission_key)
select 'viewer', key from public.permissions where key in (
  'dashboard.read', 'products.read', 'categories.read', 'media.read', 'homepage.read', 'pages.read',
  'navigation.read', 'seo.read', 'analytics.read');

-- ─── Authorization helpers (used by RLS and by the application) ─────────────
create or replace function public.current_role_key()
returns text language sql stable security definer set search_path = public as $$
  select ur.role_key
  from public.user_roles ur
  join public.profiles p on p.id = ur.user_id
  where ur.user_id = auth.uid() and p.is_active
$$;

create or replace function public.has_permission(p_permission text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.role_permissions rp
    where rp.role_key = public.current_role_key() and rp.permission_key = p_permission
  )
$$;

create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = public as $$
  select public.current_role_key() is not null
$$;

create or replace function public.my_permissions()
returns setof text language sql stable security definer set search_path = public as $$
  select rp.permission_key from public.role_permissions rp where rp.role_key = public.current_role_key()
$$;

-- Create a profile row whenever Supabase Auth creates a user (invitations).
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', ''))
  on conflict (id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Never allow the last active super administrator to be removed or demoted.
create or replace function public.protect_last_super_admin()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  remaining int;
begin
  if (tg_op = 'DELETE' and old.role_key = 'super_admin')
     or (tg_op = 'UPDATE' and old.role_key = 'super_admin' and new.role_key <> 'super_admin') then
    select count(*) into remaining from public.user_roles ur join public.profiles p on p.id = ur.user_id
      where ur.role_key = 'super_admin' and p.is_active and ur.user_id <> old.user_id;
    if remaining = 0 then
      raise exception 'At least one active super administrator is required' using errcode = 'check_violation';
    end if;
  end if;
  return coalesce(new, old);
end $$;
create trigger user_roles_protect_super_admin before update or delete on public.user_roles
  for each row execute function public.protect_last_super_admin();

create or replace function public.protect_last_super_admin_profile()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  remaining int;
begin
  if old.is_active and not new.is_active and exists (select 1 from public.user_roles where user_id = old.id and role_key = 'super_admin') then
    select count(*) into remaining from public.user_roles ur join public.profiles p on p.id = ur.user_id
      where ur.role_key = 'super_admin' and p.is_active and ur.user_id <> old.id;
    if remaining = 0 then
      raise exception 'At least one active super administrator is required' using errcode = 'check_violation';
    end if;
  end if;
  return new;
end $$;
create trigger profiles_protect_super_admin before update of is_active on public.profiles
  for each row execute function public.protect_last_super_admin_profile();

-- Audit logs are append-only.
create or replace function public.audit_logs_immutable()
returns trigger language plpgsql as $$
begin
  raise exception 'Audit logs cannot be modified or deleted';
end $$;
create trigger audit_logs_no_update before update or delete on public.audit_logs
  for each row execute function public.audit_logs_immutable();

-- ─── Public visibility predicates ───────────────────────────────────────────
create or replace function public.is_public_product(p_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.products
    where id = p_id and status = 'published' and deleted_at is null
      and (published_at is null or published_at <= now())
  )
$$;

-- Media metadata for ids already referenced by public content.
create or replace function public.get_public_media(p_ids uuid[])
returns table (id uuid, path text, alt_text text, width int, height int, focal_x numeric, focal_y numeric, variants jsonb, is_placeholder boolean)
language sql stable security definer set search_path = public as $$
  select m.id, m.path, m.alt_text, m.width, m.height, m.focal_x, m.focal_y, m.variants, m.is_placeholder
  from public.media_assets m
  where m.id = any(p_ids) and m.deleted_at is null
$$;

-- ─── Rate limiting ──────────────────────────────────────────────────────────
-- Fixed-window counter. Returns true when the request is allowed.
create or replace function public.check_rate_limit(p_key text, p_max int, p_window_seconds int)
returns boolean language plpgsql security definer set search_path = public as $$
declare
  current_count int;
begin
  insert into public.rate_limits as rl (key, count, window_start)
  values (p_key, 1, now())
  on conflict (key) do update set
    count = case when rl.window_start < now() - make_interval(secs => p_window_seconds) then 1 else rl.count + 1 end,
    window_start = case when rl.window_start < now() - make_interval(secs => p_window_seconds) then now() else rl.window_start end
  returning count into current_count;
  return current_count <= p_max;
end $$;
revoke all on function public.check_rate_limit(text, int, int) from public, anon, authenticated;

-- ─── Enable RLS everywhere ──────────────────────────────────────────────────
alter table public.roles enable row level security;
alter table public.permissions enable row level security;
alter table public.role_permissions enable row level security;
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.media_assets enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_categories enable row level security;
alter table public.product_images enable row level security;
alter table public.specification_definitions enable row level security;
alter table public.specification_definition_categories enable row level security;
alter table public.product_specifications enable row level security;
alter table public.tags enable row level security;
alter table public.product_tags enable row level security;
alter table public.pages enable row level security;
alter table public.page_revisions enable row level security;
alter table public.homepage_sections enable row level security;
alter table public.homepage_revisions enable row level security;
alter table public.inquiries enable row level security;
alter table public.inquiry_attachments enable row level security;
alter table public.inquiry_notes enable row level security;
alter table public.inquiry_correspondence enable row level security;
alter table public.navigation_menus enable row level security;
alter table public.navigation_items enable row level security;
alter table public.site_settings enable row level security;
alter table public.seo_redirects enable row level security;
alter table public.audit_logs enable row level security;
alter table public.analytics_events enable row level security;
alter table public.rate_limits enable row level security;

-- Roles & permissions: staff can read the matrix; changes happen through migrations only.
create policy "staff read roles" on public.roles for select to authenticated using (public.is_staff());
create policy "staff read permissions" on public.permissions for select to authenticated using (public.is_staff());
create policy "staff read role permissions" on public.role_permissions for select to authenticated using (public.is_staff());

-- Profiles
create policy "staff read profiles" on public.profiles for select to authenticated using (public.is_staff() or id = auth.uid());
create policy "self update profile" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
create policy "admins manage profiles" on public.profiles for update to authenticated
  using (public.has_permission('users.manage')) with check (public.has_permission('users.manage'));
-- Users may not toggle their own active flag.
revoke update on public.profiles from authenticated;
grant update (full_name) on public.profiles to authenticated;

-- User roles
create policy "staff read user roles" on public.user_roles for select to authenticated using (public.is_staff() or user_id = auth.uid());
create policy "admins insert user roles" on public.user_roles for insert to authenticated with check (public.has_permission('users.manage'));
create policy "admins update user roles" on public.user_roles for update to authenticated
  using (public.has_permission('users.manage')) with check (public.has_permission('users.manage'));
create policy "admins delete user roles" on public.user_roles for delete to authenticated using (public.has_permission('users.manage'));

-- Media metadata (public visitors use get_public_media)
create policy "staff read media" on public.media_assets for select to authenticated using (public.has_permission('media.read') or public.has_permission('products.read'));
create policy "staff insert media" on public.media_assets for insert to authenticated with check (public.has_permission('media.write'));
create policy "staff update media" on public.media_assets for update to authenticated using (public.has_permission('media.write')) with check (public.has_permission('media.write'));
create policy "staff delete media" on public.media_assets for delete to authenticated using (public.has_permission('media.delete'));

-- Categories
create policy "public read categories" on public.categories for select to anon, authenticated using (is_published and deleted_at is null);
create policy "staff read categories" on public.categories for select to authenticated using (public.has_permission('categories.read'));
create policy "staff insert categories" on public.categories for insert to authenticated with check (public.has_permission('categories.write'));
create policy "staff update categories" on public.categories for update to authenticated using (public.has_permission('categories.write')) with check (public.has_permission('categories.write'));
create policy "staff delete categories" on public.categories for delete to authenticated using (public.has_permission('categories.delete'));

-- Products
create policy "public read products" on public.products for select to anon, authenticated
  using (status = 'published' and deleted_at is null and (published_at is null or published_at <= now()));
create policy "staff read products" on public.products for select to authenticated using (public.has_permission('products.read'));
create policy "staff insert products" on public.products for insert to authenticated with check (public.has_permission('products.write'));
create policy "staff update products" on public.products for update to authenticated using (public.has_permission('products.write')) with check (public.has_permission('products.write'));
create policy "staff delete products" on public.products for delete to authenticated using (public.has_permission('products.delete'));

-- Product child tables share one pattern.
do $$
declare
  t text;
begin
  foreach t in array array['product_categories', 'product_images', 'product_specifications', 'product_tags'] loop
    execute format('create policy "public read %1$s" on public.%1$I for select to anon, authenticated using (public.is_public_product(product_id))', t);
    execute format('create policy "staff read %1$s" on public.%1$I for select to authenticated using (public.has_permission(''products.read''))', t);
    execute format('create policy "staff write %1$s" on public.%1$I for all to authenticated using (public.has_permission(''products.write'')) with check (public.has_permission(''products.write''))', t);
  end loop;
end $$;

-- Specification definitions & tags are non-sensitive vocabulary.
create policy "public read spec definitions" on public.specification_definitions for select to anon, authenticated using (true);
create policy "staff write spec definitions" on public.specification_definitions for all to authenticated
  using (public.has_permission('products.write')) with check (public.has_permission('products.write'));
create policy "public read spec categories" on public.specification_definition_categories for select to anon, authenticated using (true);
create policy "staff write spec categories" on public.specification_definition_categories for all to authenticated
  using (public.has_permission('products.write')) with check (public.has_permission('products.write'));
create policy "public read tags" on public.tags for select to anon, authenticated using (true);
create policy "staff write tags" on public.tags for all to authenticated
  using (public.has_permission('products.write')) with check (public.has_permission('products.write'));

-- Pages
create policy "public read pages" on public.pages for select to anon, authenticated
  using (status = 'published' and deleted_at is null and (published_at is null or published_at <= now()));
create policy "staff read pages" on public.pages for select to authenticated using (public.has_permission('pages.read'));
create policy "staff insert pages" on public.pages for insert to authenticated with check (public.has_permission('pages.write'));
create policy "staff update pages" on public.pages for update to authenticated using (public.has_permission('pages.write')) with check (public.has_permission('pages.write'));
create policy "staff delete pages" on public.pages for delete to authenticated using (public.has_permission('pages.delete'));
create policy "staff read page revisions" on public.page_revisions for select to authenticated using (public.has_permission('pages.read'));
create policy "staff insert page revisions" on public.page_revisions for insert to authenticated with check (public.has_permission('pages.write'));

-- Homepage
create policy "staff read homepage sections" on public.homepage_sections for select to authenticated using (public.has_permission('homepage.read'));
create policy "staff write homepage sections" on public.homepage_sections for all to authenticated
  using (public.has_permission('homepage.write')) with check (public.has_permission('homepage.write'));
create policy "public read homepage revisions" on public.homepage_revisions for select to anon, authenticated using (true);
create policy "staff insert homepage revisions" on public.homepage_revisions for insert to authenticated with check (public.has_permission('homepage.write'));

-- Inquiries: public submissions are inserted server-side after validation (service role).
create policy "staff read inquiries" on public.inquiries for select to authenticated using (public.has_permission('inquiries.read'));
create policy "staff update inquiries" on public.inquiries for update to authenticated using (public.has_permission('inquiries.write')) with check (public.has_permission('inquiries.write'));
create policy "staff delete inquiries" on public.inquiries for delete to authenticated using (public.has_permission('inquiries.delete'));
create policy "staff read inquiry attachments" on public.inquiry_attachments for select to authenticated using (public.has_permission('inquiries.read'));
create policy "staff read inquiry notes" on public.inquiry_notes for select to authenticated using (public.has_permission('inquiries.read'));
create policy "staff insert inquiry notes" on public.inquiry_notes for insert to authenticated
  with check (public.has_permission('inquiries.write') and author_id = auth.uid());
create policy "staff read correspondence" on public.inquiry_correspondence for select to authenticated using (public.has_permission('inquiries.read'));
create policy "staff insert correspondence" on public.inquiry_correspondence for insert to authenticated with check (public.has_permission('inquiries.write'));
create policy "staff update correspondence" on public.inquiry_correspondence for update to authenticated using (public.has_permission('inquiries.write')) with check (public.has_permission('inquiries.write'));

-- Navigation
create policy "public read menus" on public.navigation_menus for select to anon, authenticated using (true);
create policy "public read nav items" on public.navigation_items for select to anon, authenticated using (is_visible);
create policy "staff read nav items" on public.navigation_items for select to authenticated using (public.has_permission('navigation.read'));
create policy "staff write nav items" on public.navigation_items for all to authenticated
  using (public.has_permission('navigation.write')) with check (public.has_permission('navigation.write'));

-- Settings
create policy "public read public settings" on public.site_settings for select to anon, authenticated using (is_public);
create policy "staff read settings" on public.site_settings for select to authenticated using (public.has_permission('settings.read'));
create policy "staff write settings" on public.site_settings for all to authenticated
  using (public.has_permission('settings.write')) with check (public.has_permission('settings.write'));

-- Redirects (destinations are public information by nature)
create policy "public read active redirects" on public.seo_redirects for select to anon, authenticated using (is_active);
create policy "staff read redirects" on public.seo_redirects for select to authenticated using (public.has_permission('seo.read'));
create policy "staff write redirects" on public.seo_redirects for all to authenticated
  using (public.has_permission('seo.write')) with check (public.has_permission('seo.write'));

-- Audit logs: readable by authorised staff; written by the server only.
create policy "staff read audit logs" on public.audit_logs for select to authenticated using (public.has_permission('audit.read'));

-- Analytics: written by the server only.
create policy "staff read analytics" on public.analytics_events for select to authenticated using (public.has_permission('analytics.read'));

-- rate_limits: no policies → only the service role (server) can touch it.
