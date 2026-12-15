-- More homepage sections: highlights strip, new arrivals, customer testimonials and a promo banner.
-- They are added hidden, so the live homepage does not change until they are switched on in
-- Admin → Homepage (or a layout template that uses them is applied) and the homepage is published.
-- Safe to run more than once.

alter table public.homepage_sections drop constraint if exists homepage_sections_type_check;
alter table public.homepage_sections add constraint homepage_sections_type_check check (type in (
  'hero', 'collections', 'introduction', 'featured_products', 'craftsmanship', 'custom_forging',
  'highlights', 'new_arrivals', 'testimonials', 'cta_banner'));

insert into public.homepage_sections (type, position, is_enabled, content) values
  ('highlights', 70, false, jsonb_build_object('items', jsonb_build_array(
    jsonb_build_object('icon', 'hammer', 'title', 'Forged by hand', 'body', 'Every piece shaped at the anvil in Sialkot.'),
    jsonb_build_object('icon', 'globe', 'title', 'Worldwide shipping', 'body', 'We pack and ship to buyers in every country.'),
    jsonb_build_object('icon', 'ruler', 'title', 'Custom sizes', 'body', 'Pieces made to your measurements.'),
    jsonb_build_object('icon', 'handshake', 'title', 'Wholesale welcome', 'body', 'Pricing for retailers and distributors.')))),
  ('new_arrivals', 80, false, jsonb_build_object('heading', 'New Arrivals', 'intro', 'The latest pieces from the forge.', 'limit', 4)),
  ('testimonials', 90, false, jsonb_build_object('heading', 'What Our Buyers Say', 'intro', '', 'items', jsonb_build_array(
    jsonb_build_object('quote', 'Replace this with a real review from one of your customers.', 'name', 'Customer name', 'detail', 'City, Country', 'rating', 5, 'verified', false)))),
  ('cta_banner', 100, false, jsonb_build_object(
    'eyebrow', 'Made to order',
    'heading', 'Have a piece in mind?',
    'body', 'Share a sketch or an idea and we will forge it for you.',
    'cta', jsonb_build_object('label', 'Start a Custom Order', 'href', '/custom-forging'),
    'media_id', null))
on conflict (type) do nothing;
