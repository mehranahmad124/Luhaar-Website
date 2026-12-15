-- Craftvik — an optional video per product: a YouTube link or a video uploaded to Cloudinary.
-- The site checks the link format; the database only guards against non-https values.
alter table public.products
  add column if not exists video_url text
  check (video_url is null or (length(video_url) <= 500 and video_url ~ '^https://'));

comment on column public.products.video_url is 'YouTube or Cloudinary video link shown in the product gallery (see src/lib/video.ts).';
