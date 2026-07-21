begin;

create extension if not exists pgtap with schema extensions;
select plan(4);

select ok(
  has_column_privilege('authenticated', 'public.firm_invitations', 'status', 'UPDATE'),
  'office administrators may update an invitation status for revocation'
);

select ok(
  not has_column_privilege('authenticated', 'public.firm_invitations', 'email', 'UPDATE'),
  'office administrators cannot rewrite an invitation email through the Data API'
);

select ok(
  has_column_privilege('authenticated', 'public.portal_access_grants', 'status', 'UPDATE')
    and has_column_privilege('authenticated', 'public.portal_access_grants', 'revoked_at', 'UPDATE'),
  'matter managers may update only portal revocation fields'
);

select ok(
  not has_column_privilege('authenticated', 'public.portal_access_grants', 'email', 'UPDATE')
    and not has_column_privilege('authenticated', 'public.portal_access_grants', 'user_id', 'UPDATE')
    and not has_column_privilege('authenticated', 'public.portal_access_grants', 'matter_id', 'UPDATE'),
  'matter managers cannot rewrite portal identity or matter bindings through the Data API'
);

select * from finish();
rollback;
