-- Forged Lore â€” storage buckets, storage policies and query functions.

-- â”€â”€â”€ Storage buckets â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
-- media            public   optimised display copies (WebP variants)
-- media-originals  private  untouched original photographs (preserved for re-processing)
-- inquiry-files    private  customer attachments (never public)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('media', 'media', true, 26214400, array['image/webp', 'image/jpeg', 'image/png', 'image/avif', 'image/svg+xml', 'image/x-icon']),
  ('media-originals', 'media-originals', false, 52428800, array['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('inquiry-files', 'inquiry-files', false, 4194304, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do nothing;

create policy "public read media bucket" on storage.objects for select to anon, authenticated
  using (bucket_id = 'media');
create policy "staff upload media bucket" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and public.has_permission('media.write'));
create policy "staff update media bucket" on storage.objects for update to authenticated
  using (bucket_id = 'media' and public.has_permission('media.write'));
create policy "staff delete media bucket" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and public.has_permission('media.delete'));

create policy "staff read originals" on storage.objects for select to authenticated
  using (bucket_id = 'media-originals' and public.has_permission('media.read'));
create policy "staff upload originals" on storage.objects for insert to authenticated
  with check (bucket_id = 'media-originals' and public.has_permission('media.write'));
create policy "staff delete originals" on storage.objects for delete to authenticated
  using (bucket_id = 'media-originals' and public.has_permission('media.delete'));

-- Inquiry files are written by the server (service role) and read through short-lived signed URLs.
create policy "staff read inquiry files" on storage.objects for select to authenticated
  using (bucket_id = 'inquiry-files' and public.has_permission('inquiries.read'));

-- â”€â”€â”€ Catalogue search â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
-- Runs with the caller's privileges, so RLS limits anonymous visitors to published products.
create or replace function public.search_products(
  p_query text default null,
  p_category_slug text default null,
  p_filters jsonb default '{}'::jsonb,
  p_sort text default 'featured',
  p_limit int default 24,
  p_offset int default 0
)
returns table (id uuid, total_count bigint)
language sql stable security invoker set search_path = public, extensions as $$
  with recursive cat_tree as (
    select c.id from public.categories c where p_category_slug is not null and c.slug = p_category_slug
    union all
    select c.id from public.categories c join cat_tree t on c.parent_id = t.id
  ),
  q as (
    select nullif(trim(p_query), '') as text,
           case when nullif(trim(p_query), '') is null then null
                else websearch_to_tsquery('english', trim(p_query)) || websearch_to_tsquery('simple', trim(p_query)) end as ts
  ),
  matched as (
    select p.id, p.name, p.published_at, p.display_order, p.featured_order, p.is_featured, p.created_at,
           case when q.ts is null then 0 else ts_rank(p.search_document, q.ts) + similarity(p.name, q.text) end as rank
    from public.products p cross join q
    where p.deleted_at is null
      and (p_category_slug is null
           or p.primary_category_id in (select id from cat_tree)
           or exists (select 1 from public.product_categories pc where pc.product_id = p.id and pc.category_id in (select id from cat_tree)))
      and (q.text is null
           or p.search_document @@ q.ts
           or p.name % q.text
           or upper(p.sku) = upper(q.text)
           or p.sku ilike q.text || '%')
      and not exists (
        select 1 from jsonb_each_text(coalesce(p_filters, '{}'::jsonb)) f
        where not exists (
          select 1 from public.product_specifications ps
          join public.specification_definitions sd on sd.id = ps.definition_id
          where ps.product_id = p.id and sd.key = f.key and lower(ps.value_text) = lower(f.value)
        )
      )
  )
  select m.id, count(*) over () as total_count
  from matched m
  order by
    case when p_sort = 'relevance' then m.rank end desc nulls last,
    case when p_sort = 'name_asc' then m.name end asc,
    case when p_sort = 'name_desc' then m.name end desc,
    case when p_sort = 'newest' then coalesce(m.published_at, m.created_at) end desc,
    case when p_sort = 'featured' then (case when m.is_featured then 0 else 1 end) end asc,
    case when p_sort = 'featured' then m.display_order end asc,
    m.rank desc,
    coalesce(m.published_at, m.created_at) desc,
    m.id
  limit greatest(1, least(p_limit, 100)) offset greatest(0, p_offset)
$$;

-- Distinct values for filterable specifications (e.g. material, finish) within a category.
create or replace function public.product_filter_options(p_category_slug text default null)
returns table (key text, label text, value text, product_count bigint)
language sql stable security invoker set search_path = public, extensions as $$
  with recursive cat_tree as (
    select c.id from public.categories c where p_category_slug is not null and c.slug = p_category_slug
    union all
    select c.id from public.categories c join cat_tree t on c.parent_id = t.id
  )
  select sd.key, sd.label, min(ps.value_text) as value, count(distinct p.id) as product_count
  from public.product_specifications ps
  join public.specification_definitions sd on sd.id = ps.definition_id and sd.is_filterable
  join public.products p on p.id = ps.product_id and p.deleted_at is null
  where ps.value_text is not null
    and (p_category_slug is null
         or p.primary_category_id in (select id from cat_tree)
         or exists (select 1 from public.product_categories pc where pc.product_id = p.id and pc.category_id in (select id from cat_tree)))
  group by sd.key, sd.label, sd.display_order, lower(ps.value_text)
  order by sd.display_order, sd.key, min(ps.value_text)
$$;

-- â”€â”€â”€ Analytics summary (staff with analytics.read only) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
create or replace function public.analytics_summary(p_from timestamptz, p_to timestamptz)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  result jsonb;
begin
  if not public.has_permission('analytics.read') and not public.has_permission('dashboard.read') then
    raise exception 'Not authorised' using errcode = '42501';
  end if;

  with ev as (
    select * from public.analytics_events where occurred_at >= p_from and occurred_at < p_to
  ), pv as (select * from ev where event_type = 'pageview' and device <> 'bot')
  select jsonb_build_object(
    'page_views', (select count(*) from pv),
    'unique_visitors', (select count(distinct visitor_hash) from pv),
    'inquiries', (select count(*) from public.inquiries where created_at >= p_from and created_at < p_to and deleted_at is null and status <> 'spam'),
    'product_inquiries', (select count(*) from public.inquiries where created_at >= p_from and created_at < p_to and deleted_at is null and status <> 'spam' and (product_id is not null or product_reference is not null)),
    'product_page_views', (select count(*) from pv where product_id is not null),
    'daily', coalesce((select jsonb_agg(d order by d->>'date') from (
        select jsonb_build_object('date', to_char(date_trunc('day', occurred_at), 'YYYY-MM-DD'),
                                  'views', count(*), 'visitors', count(distinct visitor_hash)) d
        from pv group by date_trunc('day', occurred_at)) x), '[]'::jsonb),
    'daily_inquiries', coalesce((select jsonb_agg(d order by d->>'date') from (
        select jsonb_build_object('date', to_char(date_trunc('day', created_at), 'YYYY-MM-DD'), 'count', count(*)) d
        from public.inquiries where created_at >= p_from and created_at < p_to and deleted_at is null and status <> 'spam'
        group by date_trunc('day', created_at)) x), '[]'::jsonb),
    'sources', coalesce((select jsonb_agg(s) from (
        select jsonb_build_object('name', coalesce(referrer_host, 'Direct'), 'count', count(*)) s
        from pv group by coalesce(referrer_host, 'Direct') order by count(*) desc limit 10) x), '[]'::jsonb),
    'countries', coalesce((select jsonb_agg(s) from (
        select jsonb_build_object('name', coalesce(country, 'Unknown'), 'count', count(distinct visitor_hash)) s
        from pv group by coalesce(country, 'Unknown') order by count(distinct visitor_hash) desc limit 15) x), '[]'::jsonb),
    'devices', coalesce((select jsonb_agg(s) from (
        select jsonb_build_object('name', coalesce(device, 'unknown'), 'count', count(*)) s
        from pv group by coalesce(device, 'unknown') order by count(*) desc) x), '[]'::jsonb),
    'top_pages', coalesce((select jsonb_agg(s) from (
        select jsonb_build_object('name', path, 'count', count(*)) s
        from pv group by path order by count(*) desc limit 10) x), '[]'::jsonb),
    'top_products', coalesce((select jsonb_agg(s) from (
        select jsonb_build_object('id', p.id, 'name', p.name, 'sku', p.sku, 'count', count(*)) s
        from pv join public.products p on p.id = pv.product_id
        group by p.id, p.name, p.sku order by count(*) desc limit 10) x), '[]'::jsonb),
    'top_categories', coalesce((select jsonb_agg(s) from (
        select jsonb_build_object('id', c.id, 'name', c.name, 'count', count(*)) s
        from pv join public.categories c on c.id = pv.category_id
        group by c.id, c.name order by count(*) desc limit 10) x), '[]'::jsonb),
    'has_data', exists (select 1 from public.analytics_events limit 1)
  ) into result;
  return result;
end $$;

-- Product usage of media (used by the media library to block unsafe deletion).
create or replace function public.media_usage(p_media_id uuid)
returns table (resource_type text, resource_id uuid, label text, is_public boolean)
language sql stable security definer set search_path = public as $$
  select 'product', p.id, p.name, (p.status = 'published' and p.deleted_at is null)
    from public.product_images pi join public.products p on p.id = pi.product_id where pi.media_id = p_media_id
  union all
  select 'product_seo', p.id, p.name, (p.status = 'published' and p.deleted_at is null)
    from public.products p where p.seo_image_id = p_media_id
  union all
  select 'category', c.id, c.name, (c.is_published and c.deleted_at is null)
    from public.categories c where c.cover_media_id = p_media_id or c.seo_image_id = p_media_id
  union all
  select 'page', pg.id, pg.title, (pg.status = 'published' and pg.deleted_at is null)
    from public.pages pg
    where pg.featured_media_id = p_media_id or pg.seo_image_id = p_media_id or p_media_id = any(pg.gallery_media_ids)
       or pg.sections::text like '%' || p_media_id::text || '%'
  union all
  select 'homepage', hs.id, hs.type, hs.is_enabled
    from public.homepage_sections hs where hs.content::text like '%' || p_media_id::text || '%'
  union all
  select 'setting', null::uuid, s.key, true
    from public.site_settings s where s.value::text like '%' || p_media_id::text || '%'
$$;
revoke all on function public.media_usage(uuid) from public, anon;
