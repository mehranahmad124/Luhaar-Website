-- Craftvik — internal functions should not be callable through the public database API.
-- 20261213000500 granted EXECUTE on every function to anon/authenticated; these ones only run
-- inside triggers or the database itself (triggers do not need the caller to hold EXECUTE).
-- Functions used by row-level security (has_permission, is_staff, is_public_product, …) and
-- staff-checked functions (analytics_summary) keep their grants. Safe to run more than once.

revoke execute on function public.refresh_product_search(uuid) from public, anon, authenticated;
revoke execute on function public.products_search_trigger() from public, anon, authenticated;
revoke execute on function public.product_child_search_trigger() from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.protect_last_super_admin() from public, anon, authenticated;
revoke execute on function public.protect_last_super_admin_profile() from public, anon, authenticated;
