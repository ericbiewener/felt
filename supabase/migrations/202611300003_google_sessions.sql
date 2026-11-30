-- Supabase signs provider metadata and the authentication-method claim.
create policy google_sign_in on public.mood_entries as restrictive to authenticated
  using ((select auth.jwt()) -> 'app_metadata' ->> 'provider' = 'google'
    and (select auth.jwt()) -> 'amr' @> '[{"method":"oauth"}]'::jsonb);
