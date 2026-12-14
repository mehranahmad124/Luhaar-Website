-- Craftvik — new inquiry references start with CV- instead of FL-.
-- Existing references are kept: customers already received them by email.
alter table public.inquiries
  alter column reference set default ('CV-' || to_char(now(), 'YYMMDD') || '-' || lpad(nextval('public.inquiry_reference_seq')::text, 5, '0'));
