-- Standard Supabase table privileges.
-- Newer Supabase projects may not grant these automatically. The schema relies on them,
-- with Row Level Security (enabled on every table) controlling what each role can see.
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to anon, authenticated, service_role;
grant all on all sequences in schema public to anon, authenticated, service_role;
grant execute on all functions in schema public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;

-- Re-apply the narrower privileges set in earlier migrations.
revoke all on function public.check_rate_limit(text, int, int) from public, anon, authenticated;
revoke all on function public.media_usage(uuid) from public, anon;
revoke update on public.profiles from authenticated;
grant update (full_name) on public.profiles to authenticated;
