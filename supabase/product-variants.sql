-- Size and color options for products.
-- Run once in Supabase > SQL Editor. Safe to run more than once; it changes no existing data.
--
-- products.sizes  : e.g. {S,M,L,XL} or {40,41,42}      (empty = the product has no size choice)
-- products.colors : e.g. {Black,White,Red}             (empty = the product has no color choice)
-- Admin > Products has "Sizes" and "Colors" fields. When either is filled in, shoppers must pick it on the product
-- page before they can add the product to the cart. Their choice shows in the cart and checkout and is written into
-- the order's delivery notes ("Options: ...") so it reaches whoever packs the order.

alter table public.products add column if not exists sizes  text[] not null default '{}';
alter table public.products add column if not exists colors text[] not null default '{}';

-- make the new columns visible to the API straight away
notify pgrst, 'reload schema';

-- Check (read-only): both columns should be listed
select column_name, data_type from information_schema.columns
 where table_schema = 'public' and table_name = 'products' and column_name in ('sizes', 'colors');
