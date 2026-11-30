-- A shared Auth user may have originally registered with email, then linked Google.
-- The OAuth method distinguishes Google sign-in from a password or an email link.
alter policy google_sign_in on public.mood_entries using (
  not ((select auth.jwt()) @> '{"is_anonymous":true}'::jsonb)
  and coalesce((select auth.jwt()) #> '{app_metadata,providers}',
               jsonb_build_array((select auth.jwt()) #>> '{app_metadata,provider}')) ? 'google'
  and coalesce((select auth.jwt()) #> '{app_metadata,providers}',
               jsonb_build_array((select auth.jwt()) #>> '{app_metadata,provider}')) <@ '["email","phone","google"]'::jsonb
  and ((select auth.jwt()) -> 'amr' @> '[{"method":"oauth"}]'::jsonb
       or (select auth.jwt()) -> 'amr' ? 'oauth')
);
