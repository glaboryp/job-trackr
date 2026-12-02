create or replace function public.cron_keepalive()
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform 1 from public.applications limit 1;
  return true;
end;
$$;

revoke all on function public.cron_keepalive() from public;
grant execute on function public.cron_keepalive() to anon;
