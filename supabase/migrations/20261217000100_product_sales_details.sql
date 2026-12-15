-- Craftvik — sales details per product: availability, minimum order, lead time and an optional price.
-- Availability, minimum order and lead time are public (they live on the product).
-- The price lives in its own table so the public can read it ONLY when "show on website" is ticked:
-- hidden prices stay private to staff, even through the public database API.
-- Safe to run more than once.

alter table public.products
  add column if not exists availability text not null default 'made_to_order'
    check (availability in ('in_stock', 'made_to_order', 'out_of_stock')),
  add column if not exists min_order_qty integer
    check (min_order_qty is null or min_order_qty between 1 and 1000000),
  add column if not exists lead_time text
    check (lead_time is null or length(lead_time) <= 80);

comment on column public.products.availability is 'in_stock, made_to_order or out_of_stock — shown on the product page.';
comment on column public.products.min_order_qty is 'Minimum order quantity (pieces), shown to buyers when set.';
comment on column public.products.lead_time is 'Free text, e.g. "2–3 weeks", shown to buyers when set.';

create table if not exists public.product_prices (
  product_id uuid primary key references public.products(id) on delete cascade,
  amount numeric(12, 2) not null check (amount >= 0 and amount < 100000000),
  currency text not null default 'USD' check (currency ~ '^[A-Z]{3}$'),
  show_on_website boolean not null default false,
  updated_at timestamptz not null default now()
);

comment on table public.product_prices is 'Optional price per product. Public only when show_on_website is true and the product is published.';

alter table public.product_prices enable row level security;

drop policy if exists "public read shown prices" on public.product_prices;
create policy "public read shown prices" on public.product_prices for select to anon, authenticated
  using (show_on_website and public.is_public_product(product_id));

drop policy if exists "staff read prices" on public.product_prices;
create policy "staff read prices" on public.product_prices for select to authenticated
  using (public.has_permission('products.read'));

drop policy if exists "staff write prices" on public.product_prices;
create policy "staff write prices" on public.product_prices for all to authenticated
  using (public.has_permission('products.write')) with check (public.has_permission('products.write'));

grant select on public.product_prices to anon, authenticated;
grant insert, update, delete on public.product_prices to authenticated;
grant all on public.product_prices to service_role;
