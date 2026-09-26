-- LOCAL DEVELOPMENT ONLY. Synthetic accounts; never run in hosted production.
-- All demo accounts use the deliberately public password LocalDemo!2026.
-- Owner: GPT (TEAM_SETUP section 2). Account seed: pending parent invitations for the demo children.
insert into public.parent_invites(id,org_id,student_id,created_by,token_hash,recipient_email,expires_at) values
 ('a1000000-0000-4000-8000-000000000001','11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000004','00000000-0000-4000-8000-000000000002',repeat('a',64),'demo.parent.a@example.test',now()+interval '7 days'),
 ('a2000000-0000-4000-8000-000000000001','22222222-2222-4222-8222-222222222222','00000000-0000-4000-8000-000000000009','00000000-0000-4000-8000-000000000008',repeat('b',64),'demo.parent.b@example.test',now()+interval '7 days') on conflict do nothing;
