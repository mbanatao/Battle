begin;

select plan(31);

-- Schema / controlled surface
select has_table('public', 'needs_review_items', 'needs review register exists');
select has_table('public', 'needs_review_events', 'append-only needs review event ledger exists');
select has_function(
  'public', 'create_needs_review',
  array[
    'uuid','needs_review_source','needs_review_reason','text','jsonb','uuid','text','text','uuid','uuid'
  ],
  'controlled create function exists'
);
select has_function(
  'public', 'resolve_needs_review',
  array['uuid','text','bigint'],
  'controlled resolve function exists'
);

-- Fixtures: firm A (operating firm) and firm B (isolation probe)
insert into public.firms (id, name, slug) values
  ('20000000-0000-0000-0000-0000000000a0', 'Needs Review Firm A', 'needs-review-a'),
  ('20000000-0000-0000-0000-0000000000b0', 'Needs Review Firm B', 'needs-review-b');

insert into auth.users (id, email) values
  ('20000000-0000-0000-0000-0000000000a1', 'secretary.a@test.com'),
  ('20000000-0000-0000-0000-0000000000a2', 'associate.a@test.com'),
  ('20000000-0000-0000-0000-0000000000a3', 'partner.a@test.com'),
  ('20000000-0000-0000-0000-0000000000a4', 'billing.a@test.com'),
  ('20000000-0000-0000-0000-0000000000b1', 'partner.b@test.com');

insert into public.firm_memberships (firm_id, user_id, role, status) values
  ('20000000-0000-0000-0000-0000000000a0', '20000000-0000-0000-0000-0000000000a1', 'legal_secretary', 'active'),
  ('20000000-0000-0000-0000-0000000000a0', '20000000-0000-0000-0000-0000000000a2', 'associate', 'active'),
  ('20000000-0000-0000-0000-0000000000a0', '20000000-0000-0000-0000-0000000000a3', 'managing_partner', 'active'),
  ('20000000-0000-0000-0000-0000000000a0', '20000000-0000-0000-0000-0000000000a4', 'billing', 'active'),
  ('20000000-0000-0000-0000-0000000000b0', '20000000-0000-0000-0000-0000000000b1', 'managing_partner', 'active');

select set_config('role', 'authenticated', true);

-- Helper to act as a given user id
create or replace function pg_temp.act_as(p_user uuid, p_anon boolean default false)
returns void language sql as $$
  select set_config(
    'request.jwt.claims',
    json_build_object('sub', p_user::text, 'is_anonymous', p_anon)::text,
    true
  );
$$;

-- Direct table writes are blocked even for an authorized office user.
select pg_temp.act_as('20000000-0000-0000-0000-0000000000a1');
select throws_ok(
  $$ insert into public.needs_review_items
       (firm_id, source_workflow, reason, request_id, idempotency_key, created_by, updated_by)
     values (
       '20000000-0000-0000-0000-0000000000a0', 'call', 'possible_duplicate',
       gen_random_uuid(), 'directwrite01', '20000000-0000-0000-0000-0000000000a1', '20000000-0000-0000-0000-0000000000a1'
     ) $$,
  '42501', null,
  'authenticated users cannot bypass the controlled review service'
);

-- Secretary can raise (create) an item to the office queue.
select lives_ok(
  $$ select public.create_needs_review(
       '20000000-0000-0000-0000-0000000000a0', 'call'::public.needs_review_source,
       'possible_duplicate'::public.needs_review_reason, 'Might be the same caller as yesterday.',
       '{"note":"same caller?"}'::jsonb, gen_random_uuid(), 'dup-key-000001'
     ) $$,
  'secretary can send an uncertain item for checking'
);

select results_eq(
  $$ select status::text, row_version from public.needs_review_items where idempotency_key = 'dup-key-000001' $$,
  $$ values ('open'::text, 1::bigint) $$,
  'creation opens the item at version 1'
);
select results_eq(
  $$ select count(*)::integer from public.needs_review_events
     where item_id = (select id from public.needs_review_items where idempotency_key = 'dup-key-000001') $$,
  $$ values (1::integer) $$,
  'creation appends exactly one created event'
);

-- Idempotent retry: same key returns the same item, no duplicate.
select lives_ok(
  $$ select public.create_needs_review(
       '20000000-0000-0000-0000-0000000000a0', 'call'::public.needs_review_source,
       'possible_duplicate'::public.needs_review_reason, 'Might be the same caller as yesterday.',
       '{"note":"same caller?"}'::jsonb, gen_random_uuid(), 'dup-key-000001'
     ) $$,
  'a retry with the same idempotency key is accepted'
);
select results_eq(
  $$ select count(*)::integer from public.needs_review_items where idempotency_key = 'dup-key-000001' $$,
  $$ values (1::integer) $$,
  'the retry does not create a duplicate item'
);

-- A firm role outside the create set (billing) cannot raise items.
select pg_temp.act_as('20000000-0000-0000-0000-0000000000a4');
select throws_ok(
  $$ select public.create_needs_review(
       '20000000-0000-0000-0000-0000000000a0', 'call'::public.needs_review_source,
       'possible_duplicate'::public.needs_review_reason, null, '{}'::jsonb, gen_random_uuid(), 'billing-key-01'
     ) $$,
  '42501', null,
  'a role outside the office create set cannot raise items'
);

-- Anonymous identities cannot operate the queue at all.
select pg_temp.act_as('20000000-0000-0000-0000-0000000000a1', true);
select throws_ok(
  $$ select public.create_needs_review(
       '20000000-0000-0000-0000-0000000000a0', 'call'::public.needs_review_source,
       'possible_duplicate'::public.needs_review_reason, null, '{}'::jsonb, gen_random_uuid(), 'anon-key-0001'
     ) $$,
  '42501', null,
  'anonymous identities cannot raise items'
);

-- Reviewer (associate) can assign the item; version advances.
select pg_temp.act_as('20000000-0000-0000-0000-0000000000a2');
select lives_ok(
  $$ select * from public.assign_needs_review(
       (select id from public.needs_review_items where idempotency_key = 'dup-key-000001'),
       '20000000-0000-0000-0000-0000000000a2', 1, 'I will look at this.'
     ) $$,
  'an authorized reviewer can assign an item'
);
select results_eq(
  $$ select status::text, row_version from public.needs_review_items where idempotency_key = 'dup-key-000001' $$,
  $$ values ('assigned'::text, 2::bigint) $$,
  'assignment updates state and the optimistic version'
);

-- Stale optimistic version is rejected.
select throws_ok(
  $$ select * from public.resolve_needs_review(
       (select id from public.needs_review_items where idempotency_key = 'dup-key-000001'),
       'Resolved on stale version', 1
     ) $$,
  '40001', null,
  'a stale expected version cannot silently overwrite a newer change'
);

-- The secretary cannot resolve office-queue items (title/role, not portrait, governs).
select pg_temp.act_as('20000000-0000-0000-0000-0000000000a1');
select throws_ok(
  $$ select * from public.resolve_needs_review(
       (select id from public.needs_review_items where idempotency_key = 'dup-key-000001'),
       'Secretary tries to resolve', 2
     ) $$,
  '42501', null,
  'the secretary escalates but cannot resolve office-queue items'
);

-- Reviewer resolves a non-legal item.
select pg_temp.act_as('20000000-0000-0000-0000-0000000000a2');
select lives_ok(
  $$ select * from public.resolve_needs_review(
       (select id from public.needs_review_items where idempotency_key = 'dup-key-000001'),
       'Confirmed not a duplicate; new caller.', 2
     ) $$,
  'an authorized reviewer resolves a non-legal item'
);
select results_eq(
  $$ select status::text, (resolved_by is not null), (resolved_at is not null)
     from public.needs_review_items where idempotency_key = 'dup-key-000001' $$,
  $$ values ('resolved'::text, true, true) $$,
  'resolution closes the item with an attributed outcome'
);

-- Legal-authority question: created by secretary, must be resolved by a lawyer.
select pg_temp.act_as('20000000-0000-0000-0000-0000000000a1');
select lives_ok(
  $$ select public.create_needs_review(
       '20000000-0000-0000-0000-0000000000a0', 'new_client'::public.needs_review_source,
       'legal_question'::public.needs_review_reason, 'Is this a conflict?',
       '{}'::jsonb, gen_random_uuid(), 'legal-key-0001'
     ) $$,
  'secretary can raise a legal question for a lawyer'
);
select pg_temp.act_as('20000000-0000-0000-0000-0000000000a2');
select throws_ok(
  $$ select * from public.resolve_needs_review(
       (select id from public.needs_review_items where idempotency_key = 'legal-key-0001'),
       'Associate opinion', 1
     ) $$,
  '42501', null,
  'a non-lawyer reviewer cannot resolve a legal question'
);
select pg_temp.act_as('20000000-0000-0000-0000-0000000000a3');
select lives_ok(
  $$ select * from public.resolve_needs_review(
       (select id from public.needs_review_items where idempotency_key = 'legal-key-0001'),
       'No conflict; proceed to intake.', 1
     ) $$,
  'an authorized lawyer can resolve a legal question'
);

-- Cancellation by the original creator.
select pg_temp.act_as('20000000-0000-0000-0000-0000000000a1');
select lives_ok(
  $$ select public.create_needs_review(
       '20000000-0000-0000-0000-0000000000a0', 'schedule'::public.needs_review_source,
       'uncertain_urgency'::public.needs_review_reason, 'Not sure how urgent.',
       '{}'::jsonb, gen_random_uuid(), 'cancel-key-001'
     ) $$,
  'secretary raises an item she later withdraws'
);
select lives_ok(
  $$ select * from public.cancel_needs_review(
       (select id from public.needs_review_items where idempotency_key = 'cancel-key-001'),
       'Client called back; no longer needed.', 1
     ) $$,
  'the creator can cancel her own open item'
);
select results_eq(
  $$ select status::text from public.needs_review_items where idempotency_key = 'cancel-key-001' $$,
  $$ values ('cancelled'::text) $$,
  'cancellation closes the item'
);

-- Cross-firm isolation: firm B lawyer can neither see nor act on firm A items.
select pg_temp.act_as('20000000-0000-0000-0000-0000000000a1');
select lives_ok(
  $$ select public.create_needs_review(
       '20000000-0000-0000-0000-0000000000a0', 'folder'::public.needs_review_source,
       'paper_digital_mismatch'::public.needs_review_reason, 'Folder not on shelf.',
       '{}'::jsonb, gen_random_uuid(), 'crossfirm-0001'
     ) $$,
  'firm A has an open item for the isolation probe'
);
select pg_temp.act_as('20000000-0000-0000-0000-0000000000b1');
select results_eq(
  $$ select count(*)::integer from public.needs_review_items $$,
  $$ values (0::integer) $$,
  'a firm B member sees none of firm A''s review items through RLS'
);
select throws_ok(
  $$ select * from public.resolve_needs_review(
       (select id from public.needs_review_items where idempotency_key = 'crossfirm-0001'),
       'Cross-firm resolve attempt', 1
     ) $$,
  '42501', null,
  'a firm B member cannot resolve a firm A item'
);

-- Append-only history and no-delete, even for elevated database paths.
select set_config('role', 'postgres', true);
select throws_ok(
  $$ update public.needs_review_events set note = 'rewritten' $$,
  '23514', null,
  'review event history is append-only even for elevated paths'
);
select throws_ok(
  $$ delete from public.needs_review_items where idempotency_key = 'crossfirm-0001' $$,
  '23514', null,
  'review items cannot be deleted even for elevated paths'
);

-- Permanent-user guard present on both tables.
select results_eq(
  $$ select count(*)::integer from pg_policies
     where schemaname = 'public'
       and tablename in ('needs_review_items','needs_review_events')
       and policyname = 'require_permanent_user'
       and permissive = 'RESTRICTIVE' and cmd = 'ALL' $$,
  $$ values (2::integer) $$,
  'both review tables retain the permanent-user guard'
);

-- Every transition emits a named audit event.
select results_eq(
  $$ select count(*)::integer from public.audit_events
     where entity_table = 'needs_review_items' and event_type like 'needs_review.%' $$,
  $$ values (8::integer) $$,
  'each successful transition emits a named audit event'
);

select * from finish();
rollback;
