begin;

select plan(18);

select has_function(
  'public',
  'finalize_document_upload',
  array['uuid','uuid','uuid','text','text','text','bigint','text','text','uuid'],
  'the controlled document-upload finalizer exists'
);

select is(
  has_function_privilege(
    'anon',
    'public.finalize_document_upload(uuid,uuid,uuid,text,text,text,bigint,text,text,uuid)',
    'EXECUTE'
  ),
  false,
  'anonymous callers cannot execute document-upload finalization'
);
select is(
  has_function_privilege(
    'authenticated',
    'public.finalize_document_upload(uuid,uuid,uuid,text,text,text,bigint,text,text,uuid)',
    'EXECUTE'
  ),
  true,
  'authenticated contributors retain the controlled upload boundary'
);
select is(
  has_function_privilege(
    'service_role',
    'public.finalize_document_upload(uuid,uuid,uuid,text,text,text,bigint,text,text,uuid)',
    'EXECUTE'
  ),
  false,
  'the service role cannot bypass the authenticated upload boundary'
);

select is(
  has_function_privilege('anon', 'public.enqueue_document_scan_job()', 'EXECUTE'),
  false,
  'anonymous callers cannot invoke the scan enqueue trigger helper'
);
select is(
  has_function_privilege('authenticated', 'public.enqueue_document_scan_job()', 'EXECUTE'),
  false,
  'office callers cannot invoke the scan enqueue trigger helper'
);
select is(
  has_function_privilege('service_role', 'public.enqueue_document_scan_job()', 'EXECUTE'),
  false,
  'the worker cannot invoke the scan enqueue trigger helper directly'
);

select is(
  has_function_privilege('anon', 'public.document_scan_transition_allowed(text,text)', 'EXECUTE'),
  false,
  'anonymous callers cannot probe the internal scan transition helper'
);
select is(
  has_function_privilege('authenticated', 'public.document_scan_transition_allowed(text,text)', 'EXECUTE'),
  false,
  'office callers cannot probe the internal scan transition helper'
);
select is(
  has_function_privilege('service_role', 'public.document_scan_transition_allowed(text,text)', 'EXECUTE'),
  false,
  'the worker cannot bypass result RPCs through the transition helper'
);

select is(
  has_function_privilege('anon', 'public.enforce_document_scan_job_transition()', 'EXECUTE'),
  false,
  'anonymous callers cannot invoke the scan-job transition trigger'
);
select is(
  has_function_privilege('authenticated', 'public.enforce_document_scan_job_transition()', 'EXECUTE'),
  false,
  'office callers cannot invoke the scan-job transition trigger'
);
select is(
  has_function_privilege('anon', 'public.forbid_document_scan_event_mutation()', 'EXECUTE'),
  false,
  'anonymous callers cannot invoke the event-ledger guard'
);
select is(
  has_function_privilege('authenticated', 'public.forbid_document_scan_event_mutation()', 'EXECUTE'),
  false,
  'office callers cannot invoke the event-ledger guard'
);
select is(
  has_function_privilege('anon', 'public.protect_document_malware_status()', 'EXECUTE'),
  false,
  'anonymous callers cannot invoke the malware-status guard'
);
select is(
  has_function_privilege('authenticated', 'public.protect_document_malware_status()', 'EXECUTE'),
  false,
  'office callers cannot invoke the malware-status guard'
);

select is(
  has_function_privilege(
    'service_role',
    'public.record_document_scan_result(uuid,uuid,text,text,boolean,text,text,jsonb)',
    'EXECUTE'
  ),
  true,
  'the private worker retains the leased result RPC'
);
select is(
  has_function_privilege(
    'authenticated',
    'public.record_document_scan_result(uuid,uuid,text,text,boolean,text,text,jsonb)',
    'EXECUTE'
  ),
  false,
  'office callers still cannot manufacture scanner results'
);

select * from finish();
rollback;
