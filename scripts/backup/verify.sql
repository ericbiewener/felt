-- Runs within a rolled-back transaction on the isolated restore target.
do $$
declare
  owner_a uuid := gen_random_uuid();
  owner_b uuid := gen_random_uuid();
begin
  if exists (
    select from public.mood_entries m left join auth.users u on u.id = m.user_id
    where u.id is null or m.mood not between 1 and 9
  ) then raise exception 'Restored journal has an invalid entry'; end if;

  insert into auth.users (id) values (owner_a), (owner_b);
  insert into public.mood_entries (user_id, entry_date, mood)
    values (owner_a, '2026-01-02', 7), (owner_b, '2026-01-02', 6);
  perform set_config('request.jwt.claim.sub', owner_a::text, true);
  perform set_config('request.jwt.claims', jsonb_build_object('sub', owner_a, 'app_metadata', jsonb_build_object('provider', 'google'), 'amr', '[{"method":"oauth"}]'::jsonb)::text, true);
  set local role authenticated;
  if (select count(*) from public.mood_entries) <> 1
     or exists (select from public.mood_entries where user_id <> owner_a)
    then raise exception 'Restored journal ownership check failed'; end if;
  reset role;
end $$;
