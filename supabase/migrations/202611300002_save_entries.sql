-- Compare each edited day with the version the editor opened. A Markdown
-- edit spanning several dates commits in one transaction or rolls back.
create function public.save_mood_entries(expected_owner uuid, changes jsonb) returns void
language plpgsql security invoker set search_path = '' as $$
declare
  owner_id uuid := auth.uid();
  change jsonb;
  day_key date;
  stored jsonb;
  desired jsonb;
begin
  if owner_id is null or owner_id is distinct from expected_owner then raise exception 'Sign in to save your journal'; end if;
  perform pg_advisory_xact_lock(hashtextextended(owner_id::text, 0));
  for change in select value from jsonb_array_elements(changes) loop
    day_key := (change->>'date')::date;
    desired := nullif(change->'after', 'null'::jsonb);
    select jsonb_build_object('mood', mood, 'notes', notes) into stored
      from public.mood_entries where user_id = owner_id and entry_date = day_key;
    if stored is not distinct from desired then continue; end if;
    if stored is distinct from nullif(change->'before', 'null'::jsonb) then
      raise exception 'The entry for % changed on another device. Reopen the editor to see the latest entry.', day_key
        using errcode = '40001';
    end if;
    if desired is null then
      delete from public.mood_entries where user_id = owner_id and entry_date = day_key;
    else
      insert into public.mood_entries (user_id, entry_date, mood, notes)
      values (owner_id, day_key, (desired->>'mood')::smallint, desired->>'notes')
      on conflict (user_id, entry_date) do update set mood = excluded.mood, notes = excluded.notes;
    end if;
  end loop;
end;
$$;

revoke all on function public.save_mood_entries(uuid, jsonb) from public, anon;
grant execute on function public.save_mood_entries(uuid, jsonb) to authenticated;
