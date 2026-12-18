-- ValueVille / Agrochain Africa: Supabase storage + settings setup.
-- Safe to run more than once. It only ADDS what is missing; it does not delete or tighten anything that already works.
-- Run it in Supabase > SQL Editor.

-- 1) Storage buckets used by the admin console ------------------------------------------------------------
--    product-images : product photos (public)      site-media : adverts, announcements, customer reels (public)
--    vendor-docs    : supplier documents (private)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('product-images', 'product-images', true, 10485760, array['image/jpeg','image/png','image/webp','image/gif']),
  ('vendor-docs',    'vendor-docs',    false, 10485760, array['image/jpeg','image/png','image/webp','application/pdf'])
on conflict (id) do nothing;

-- site-media must accept videos (customer reels). Updated on purpose if the bucket already exists.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('site-media', 'site-media', true, 52428800,
   array['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/quicktime','video/webm','video/3gpp'])
on conflict (id) do update
  set public = true,
      file_size_limit = greatest(coalesce(storage.buckets.file_size_limit, 0), 52428800),
      allowed_mime_types = array(select distinct unnest(coalesce(storage.buckets.allowed_mime_types, '{}') ||
        array['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/quicktime','video/webm','video/3gpp']));
-- NOTE: Supabase also has a project-wide upload limit (Project Settings > Storage). On the free plan it is 50 MB.

-- 2) Upload permissions. The console uploads with "x-upsert: true", which needs INSERT, UPDATE and SELECT. -----------
do $$
begin
  -- product photos: any signed-in user (suppliers submit products too)
  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'vv_product_images_write') then
    create policy vv_product_images_write on storage.objects for insert to authenticated
      with check (bucket_id = 'product-images');
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'vv_product_images_update') then
    create policy vv_product_images_update on storage.objects for update to authenticated
      using (bucket_id = 'product-images') with check (bucket_id = 'product-images');
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'vv_product_images_read') then
    create policy vv_product_images_read on storage.objects for select to authenticated
      using (bucket_id = 'product-images');
  end if;

  -- adverts, announcements and reels: management only
  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'vv_site_media_staff') then
    create policy vv_site_media_staff on storage.objects for all to authenticated
      using (bucket_id = 'site-media' and exists (select 1 from public.admins a where a.user_id = auth.uid() and a.role = 'management'))
      with check (bucket_id = 'site-media' and exists (select 1 from public.admins a where a.user_id = auth.uid() and a.role = 'management'));
  end if;
end $$;

-- 3) Settings: lets management save store settings such as the categories (category_tree). Only adds a policy if none with this name exists;
--    if saving categories already works for you, this changes nothing. ---------------------
do $$
begin
  if to_regclass('public.store_settings') is not null
     and not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'store_settings' and policyname = 'vv_mgmt_write_settings') then
    create policy vv_mgmt_write_settings on public.store_settings for all to authenticated
      using (exists (select 1 from public.admins a where a.user_id = auth.uid() and a.role = 'management'))
      with check (exists (select 1 from public.admins a where a.user_id = auth.uid() and a.role = 'management'));
  end if;
end $$;

-- 4) Check the result (read-only) ----------------------------------------------------------------------------------
select id, public, file_size_limit, allowed_mime_types from storage.buckets where id in ('product-images','site-media','vendor-docs') order by id;
select policyname, cmd from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname like 'vv\_%' order by policyname;
