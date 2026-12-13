-- Forged Lore — initial content.
-- Only business facts supplied by the owner are included. No products, statistics,
-- testimonials, dates or certifications are invented. Everything is editable in /admin.

-- ─── Categories ─────────────────────────────────────────────────────────────
insert into public.categories (name, slug, description, display_order, is_published, is_featured) values
  ('Hand-Forged Knives', 'hand-forged-knives', 'Blades shaped at the anvil, each carrying the marks of its making.', 10, true, true),
  ('Bracelets', 'bracelets', 'Hand-forged iron bracelets with a quiet, weighty presence.', 20, true, true),
  ('Rings', 'rings', 'Iron rings formed and finished by hand.', 30, true, true),
  ('Brooches & Fibulae', 'brooches-and-fibulae', 'Cloak pins and fibulae inspired by medieval forms.', 40, true, true),
  ('Pendants & Amulets', 'pendants-and-amulets', 'Forged pendants and amulets drawing on historical motifs.', 50, true, true),
  ('Viking-Inspired Accessories', 'viking-inspired-accessories', 'Accessories inspired by Norse design traditions.', 60, true, true),
  ('Medieval Accessories', 'medieval-accessories', 'Everyday medieval-style accessories in forged iron.', 70, true, false),
  ('Custom-Forged Pieces', 'custom-forged-pieces', 'Pieces made to a customer''s brief.', 80, true, false);

-- ─── Specification vocabulary ───────────────────────────────────────────────
insert into public.specification_definitions (key, label, value_type, unit_kind, is_filterable, display_order) values
  ('material', 'Material', 'text', 'none', true, 10),
  ('finish', 'Finish', 'text', 'none', true, 20),
  ('colour', 'Colour', 'text', 'none', false, 30),
  ('technique', 'Manufacturing technique', 'text', 'none', false, 40),
  ('length', 'Length', 'number', 'length', false, 50),
  ('width', 'Width', 'number', 'length', false, 60),
  ('height', 'Height', 'number', 'length', false, 70),
  ('diameter', 'Diameter', 'number', 'length', false, 80),
  ('circumference', 'Circumference', 'number', 'length', false, 90),
  ('thickness', 'Thickness', 'number', 'length', false, 100),
  ('weight', 'Weight', 'number', 'weight', false, 110),
  ('blade_length', 'Blade length', 'number', 'length', false, 120),
  ('ring_size', 'Ring size', 'text', 'none', false, 130);

insert into public.specification_definition_categories (definition_id, category_id)
select d.id, c.id from public.specification_definitions d, public.categories c
where d.key = 'blade_length' and c.slug = 'hand-forged-knives';
insert into public.specification_definition_categories (definition_id, category_id)
select d.id, c.id from public.specification_definitions d, public.categories c
where d.key = 'ring_size' and c.slug = 'rings';

-- ─── Navigation ─────────────────────────────────────────────────────────────
insert into public.navigation_menus (key, name) values ('main', 'Main navigation'), ('footer', 'Footer navigation');

insert into public.navigation_items (menu_id, label, url, auto_categories, position)
select m.id, v.label, v.url, v.auto, v.pos from public.navigation_menus m,
  (values ('Home', '/', false, 10), ('About Us', '/about', false, 20), ('Collections', '/collections', true, 30),
          ('Craftsmanship', '/craftsmanship', false, 40), ('Custom Forging', '/custom-forging', false, 50),
          ('Contact', '/contact', false, 60)) as v(label, url, auto, pos)
where m.key = 'main';

insert into public.navigation_items (menu_id, label, url, position)
select m.id, v.label, v.url, v.pos from public.navigation_menus m,
  (values ('About Us', '/about', 10), ('Collections', '/collections', 20), ('Craftsmanship', '/craftsmanship', 30),
          ('Custom Forging', '/custom-forging', 40), ('FAQ', '/faq', 50), ('Contact', '/contact', 60)) as v(label, url, pos)
where m.key = 'footer';

-- ─── Settings ───────────────────────────────────────────────────────────────
insert into public.site_settings (key, is_public, value) values
  ('business', true, jsonb_build_object(
    'name', 'Forged Lore',
    'tagline', 'Timeless Craft. Forged by Hand.',
    'description', 'Hand-forged iron knives, jewellery and medieval accessories, made in Sialkot, Pakistan for customers around the world.',
    'email', 'planetaryent@gmail.com',
    'phone', '',
    'whatsapp', '',
    'location', 'Sialkot, Pakistan',
    'hours', '')),
  ('social', true, '[]'::jsonb),
  ('branding', true, jsonb_build_object(
    'logo_media_id', null, 'alt_logo_media_id', null, 'favicon_media_id', null,
    'colors', jsonb_build_object('parchment', '#F5F1E8', 'sandstone', '#DDD3C1', 'bronze', '#94734D',
                                 'iron', '#353733', 'charcoal', '#20221F', 'white', '#FCFAF6'),
    'heading_font', 'cormorant')),
  ('preferences', true, jsonb_build_object(
    'language', 'en', 'timezone', 'Asia/Karachi', 'products_per_page', 24, 'default_sort', 'featured',
    'maintenance_mode', false, 'maintenance_message', 'Our website is being updated. Please check back shortly.',
    'copyright_text', 'Forged Lore. All rights reserved.', 'default_share_image_id', null,
    'whatsapp_inquiries', false)),
  ('seo', true, jsonb_build_object(
    'title_template', '%s | Forged Lore',
    'default_title', 'Forged Lore — Hand-Forged Iron Products from Sialkot, Pakistan',
    'default_description', 'Hand-forged knives, iron bracelets, rings, brooches and medieval accessories, crafted in Sialkot, Pakistan. Wholesale, retail and custom forging inquiries welcome.',
    'google_site_verification', '',
    'auto_redirect_on_slug_change', true)),
  ('analytics', true, jsonb_build_object('first_party_enabled', true, 'ga_measurement_id', '')),
  ('inquiry', false, jsonb_build_object(
    'recipient_email', 'planetaryent@gmail.com',
    'notify_on_new', true,
    'send_acknowledgment', false,
    'acknowledgment_subject', 'We have received your inquiry',
    'acknowledgment_body', 'Thank you for contacting Forged Lore. We have received your message and will reply by email.'));

-- ─── Homepage (draft working set + first published snapshot) ───────────────
insert into public.homepage_sections (type, position, content) values
  ('hero', 10, jsonb_build_object(
    'heading', 'Tradition Forged in Iron',
    'description', 'Discover authentic hand-forged iron creations inspired by medieval heritage and shaped through traditional craftsmanship.',
    'primary_cta', jsonb_build_object('label', 'Explore Collections', 'href', '/collections'),
    'secondary_cta', jsonb_build_object('label', 'Get in Touch', 'href', '/contact'),
    'desktop_media_id', null, 'mobile_media_id', null)),
  ('collections', 20, jsonb_build_object('heading', 'The Collections', 'intro', 'Explore our hand-forged iron, piece by piece.', 'category_ids', '[]'::jsonb)),
  ('introduction', 30, jsonb_build_object(
    'eyebrow', 'Forged Lore',
    'heading', 'Made at the anvil, not on a production line',
    'body', 'Forged Lore makes iron pieces by hand in Sialkot, Pakistan. Each knife, bracelet, ring and brooch is heated, shaped and finished individually, so no two are exactly alike. We take our inspiration from medieval and Norse forms, and we make them to be worn, carried and used.',
    'media_id', null, 'link_label', 'About Forged Lore', 'link_href', '/about')),
  ('featured_products', 40, jsonb_build_object('heading', 'Featured Pieces', 'intro', '', 'product_ids', '[]'::jsonb, 'limit', 8)),
  ('craftsmanship', 50, jsonb_build_object(
    'heading', 'Our Craftsmanship',
    'intro', 'Every piece passes through the same patient sequence of work.',
    'steps', jsonb_build_array(
      jsonb_build_object('title', 'Heat', 'body', 'Iron is brought to working temperature in the forge.', 'media_id', null),
      jsonb_build_object('title', 'Forge', 'body', 'The piece is drawn out and shaped with hammer and anvil.', 'media_id', null),
      jsonb_build_object('title', 'Finish', 'body', 'Edges, surfaces and details are refined by hand.', 'media_id', null),
      jsonb_build_object('title', 'Inspect', 'body', 'Each piece is checked before it leaves the workshop.', 'media_id', null)),
    'link_label', 'Discover the process', 'link_href', '/craftsmanship')),
  ('custom_forging', 60, jsonb_build_object(
    'heading', 'Custom forging & international inquiries',
    'body', 'Importers, wholesalers, retailers, distributors and individual customers are welcome to contact us. Tell us what you are looking for, from a single custom piece to a regular order, and we will reply with what is possible.',
    'cta', jsonb_build_object('label', 'Discuss Your Requirements', 'href', '/custom-forging'),
    'media_id', null));

insert into public.homepage_revisions (sections, note)
select jsonb_agg(jsonb_build_object('id', id, 'type', type, 'position', position, 'is_enabled', is_enabled, 'content', content) order by position), 'Initial homepage'
from public.homepage_sections;

-- ─── System pages ───────────────────────────────────────────────────────────
insert into public.pages (system_key, title, slug, excerpt, body, sections, status, published_at, seo_description) values
('about', 'About Us', 'about',
 'Hand-forged iron from Sialkot, Pakistan, made for customers around the world.',
 '',
 jsonb_build_array(
   jsonb_build_object('heading', 'Who we are', 'body', 'Forged Lore is a maker of hand-forged iron products based in Sialkot, Pakistan. We produce knives, bracelets, rings, brooches, pendants and other medieval-inspired accessories.', 'media_id', null),
   jsonb_build_object('heading', 'Our philosophy', 'body', 'We believe an object made by hand should show it. The small variations left by the hammer are part of each piece''s character, and we keep them.', 'media_id', null),
   jsonb_build_object('heading', 'Traditional craftsmanship', 'body', 'Our work follows the traditional sequence of the forge: heating, shaping at the anvil, finishing and inspection.', 'media_id', null),
   jsonb_build_object('heading', 'What we make', 'body', 'Our range covers hand-forged knives, iron jewellery, brooches and fibulae, pendants and amulets, and Viking- and medieval-inspired accessories, as well as custom pieces made to a brief.', 'media_id', null),
   jsonb_build_object('heading', 'Working with international customers', 'body', 'We work with importers, wholesalers, retailers, distributors, reenactment groups, collectors and individual customers. Every inquiry is answered personally by email.', 'media_id', null)),
 'published', now(), 'Forged Lore makes hand-forged iron knives, jewellery and medieval accessories in Sialkot, Pakistan for customers worldwide.'),
('craftsmanship', 'Our Craftsmanship', 'craftsmanship',
 'How a Forged Lore piece is made, from raw material to final inspection.',
 '',
 jsonb_build_array(
   jsonb_build_object('heading', 'Material selection', 'body', 'Each piece starts with choosing iron or steel suited to what it will become.', 'media_id', null),
   jsonb_build_object('heading', 'Traditional forging', 'body', 'The metal is heated in the forge until it can be worked, then drawn out and formed with hammer and anvil.', 'media_id', null),
   jsonb_build_object('heading', 'Shaping', 'body', 'Twists, curves, terminals and details are shaped by hand, one heat at a time.', 'media_id', null),
   jsonb_build_object('heading', 'Finishing', 'body', 'Surfaces are cleaned, refined and given their final finish.', 'media_id', null),
   jsonb_build_object('heading', 'Inspection', 'body', 'Every piece is checked by hand before it is packed.', 'media_id', null),
   jsonb_build_object('heading', 'Handmade characteristics', 'body', 'Because each piece is forged individually, small differences in size, texture and tone are normal. They are a sign of handwork, not a defect.', 'media_id', null),
   jsonb_build_object('heading', 'Caring for forged iron', 'body', 'Keep iron dry and store it away from damp. Wipe it after handling and apply a light coat of oil or wax from time to time to protect the surface.', 'media_id', null)),
 'published', now(), 'The traditional blacksmithing process behind every Forged Lore piece: material selection, forging, shaping, finishing and inspection.'),
('custom_forging', 'Custom Forging', 'custom-forging',
 'Have a piece in mind? Share your idea and we will tell you what is possible.',
 'Send us a description, a sketch or a reference image, along with any sizes and the quantity you need. We review every request individually and reply by email to discuss feasibility, materials and next steps.',
 jsonb_build_array(
   jsonb_build_object('heading', 'Adapting an existing design', 'body', 'Ask for a different size, finish or detail on a piece from our collections. Include the product reference if you have it.', 'media_id', null),
   jsonb_build_object('heading', 'A new piece from your brief', 'body', 'Describe the object, its intended use and any historical references you are working from.', 'media_id', null),
   jsonb_build_object('heading', 'Orders for retailers and groups', 'body', 'Retailers, distributors and reenactment groups can request pieces in quantity. Tell us the quantity you have in mind.', 'media_id', null)),
 'published', now(), 'Request a custom hand-forged iron piece from Forged Lore. Share your design brief, reference images and quantity.'),
('contact', 'Contact Us', 'contact',
 'Questions, product inquiries, wholesale and custom requests: we reply to every message by email.',
 '', '[]'::jsonb, 'published', now(), 'Contact Forged Lore in Sialkot, Pakistan about hand-forged iron products, wholesale, distribution or custom forging.'),
('faq', 'Frequently Asked Questions', 'faq',
 'Answers to common questions about our products and how to work with us.',
 '',
 jsonb_build_array(
   jsonb_build_object('heading', 'Can I buy directly on this website?', 'body', 'No. This website is a catalogue. To ask about a piece, use the inquiry button on its page or our contact form, and we will reply by email.', 'media_id', null),
   jsonb_build_object('heading', 'Do you work with wholesalers and retailers?', 'body', 'Yes. Choose "Wholesale Inquiry" or "Distribution Inquiry" on the contact form and tell us about your business and the products you are interested in.', 'media_id', null),
   jsonb_build_object('heading', 'Can you make a custom piece?', 'body', 'Send us your idea through the Custom Forging page. We review each request and reply to confirm what is possible.', 'media_id', null),
   jsonb_build_object('heading', 'Why does my piece look slightly different from the photograph?', 'body', 'Every piece is forged by hand, so small variations in shape, texture and tone are expected.', 'media_id', null),
   jsonb_build_object('heading', 'How should I care for forged iron?', 'body', 'Keep it dry, wipe it after use and apply a thin layer of oil or wax occasionally to protect the surface from rust.', 'media_id', null)),
 'published', now(), 'Frequently asked questions about Forged Lore hand-forged iron products, custom forging and wholesale inquiries.'),
('privacy_policy', 'Privacy Policy', 'privacy-policy',
 'How Forged Lore collects and uses information submitted through this website.',
 E'## Who we are\n\nThis website is operated by Forged Lore, Sialkot, Pakistan. Contact: planetaryent@gmail.com.\n\n## Information we collect\n\nWhen you send an inquiry we collect the details you enter in the form: your name, email address, country, and optionally your company, telephone number, product details, quantity, message and any file you attach.\n\nTo understand how the website is used we record anonymous page-view statistics (page address, referring website, country and device type). We do not use advertising cookies, and visitor statistics cannot be used to identify you.\n\n## How we use it\n\nWe use inquiry details only to reply to you and to handle your request. We do not sell or share your information for marketing.\n\n## Storage and retention\n\nInquiries are stored securely and are only accessible to authorised Forged Lore staff. We keep them for as long as needed to handle your request and our business records, after which they are deleted.\n\n## Your rights\n\nYou may ask us to access, correct or delete the information you have sent us by emailing planetaryent@gmail.com.\n\n## Changes\n\nWe may update this policy. The current version is always available on this page.\n\n*This policy is a starting template. Please have it reviewed for the jurisdictions you operate in before relying on it.*',
 '[]'::jsonb, 'published', now(), 'How Forged Lore collects, uses and protects information submitted through this website.');
