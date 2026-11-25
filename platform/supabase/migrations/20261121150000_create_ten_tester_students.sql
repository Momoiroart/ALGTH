-- Create 10 synthetic tester accounts (tester.1 to tester.10) for preview testing. Idempotent.
do $testers$
declare
  v_org_id uuid;
  v_class_id uuid := 'b5558dc7-e677-48c9-95e2-aa7bdaada538'; -- HKICO Set6 class with CK lessons open
  v_uid uuid;
  v_email text;
  v_username text;
  v_name text;
  i int;
begin
  select id into v_org_id from public.orgs order by created_at limit 1;
  if v_org_id is null then return; end if;

  for i in 1..10 loop
    v_username := 'tester.' || i;
    v_email := v_username || '@students.algorithmics.invalid';
    v_name := 'Tester ' || i;

    -- Check if user already exists
    select id into v_uid from auth.users where email = v_email;
    if v_uid is null then
      v_uid := ('00000000-0000-4000-8000-' || lpad((100 + i)::text, 12, '0'))::uuid;
      insert into auth.users(
        instance_id, id, aud, role, email, encrypted_password,
        email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
        created_at, updated_at, confirmation_token, recovery_token,
        email_change_token_new, email_change
      )
      values (
        '00000000-0000-0000-0000-000000000000', v_uid, 'authenticated', 'authenticated',
        v_email, extensions.crypt('TesterStart!2026', extensions.gen_salt('bf')),
        now(), '{"provider":"email","providers":["email"]}'::jsonb,
        jsonb_build_object('display_name', v_name),
        now(), now(), '', '', '', ''
      );

      insert into auth.identities(
        id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at
      )
      values (
        v_uid, v_uid,
        jsonb_build_object('sub', v_uid::text, 'email', v_email, 'email_verified', true),
        'email', v_uid::text, now(), now(), now()
      )
      on conflict do nothing;
    end if;

    -- Ensure public profile
    insert into public.profiles(id, org_id, display_name, status, must_change_password)
    values (v_uid, v_org_id, v_name, 'active', false)
    on conflict (id) do update set status = 'active', must_change_password = false;

    -- Ensure student role
    insert into public.user_roles(user_id, org_id, role)
    values (v_uid, v_org_id, 'student')
    on conflict do nothing;

    -- Ensure student profile
    insert into public.student_profiles(
      user_id, org_id, username, must_change_password, onboarding_complete, world_name
    )
    values (v_uid, v_org_id, v_username, false, true, 'Tester Island')
    on conflict (user_id) do update set
      username = excluded.username,
      must_change_password = false,
      onboarding_complete = true;

    -- Ensure enrolled in preview class with all CK lessons open.
    -- That class exists on the preview project; on a database without it the accounts are still created.
    if exists (select 1 from public.classes where id = v_class_id and org_id = v_org_id) then
      insert into public.class_members(org_id, class_id, student_id, joined_at)
      values (v_org_id, v_class_id, v_uid, now())
      on conflict do nothing;
    end if;
  end loop;
end $testers$;
