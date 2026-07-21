begin;

select plan(5);

select is(
  has_function_privilege(
    'anon',
    'public.can_operate_physical_folder(uuid)',
    'EXECUTE'
  ),
  false,
  'anonymous callers cannot execute the internal folder authorization helper'
);

select is(
  has_function_privilege(
    'authenticated',
    'public.can_operate_physical_folder(uuid)',
    'EXECUTE'
  ),
  false,
  'signed-in callers cannot invoke the internal helper as a public RPC'
);

select is(
  has_function_privilege(
    'anon',
    'public.register_physical_folder(uuid,text,integer,text,text,text,text)',
    'EXECUTE'
  ),
  false,
  'anonymous callers cannot register legal folders'
);

select is(
  has_function_privilege(
    'anon',
    'public.record_physical_folder_movement(uuid,text,text,text,text,text,uuid,timestamp with time zone,text)',
    'EXECUTE'
  ),
  false,
  'anonymous callers cannot record folder movements'
);

select is(
  has_function_privilege(
    'authenticated',
    'public.register_physical_folder(uuid,text,integer,text,text,text,text)',
    'EXECUTE'
  )
  and has_function_privilege(
    'authenticated',
    'public.record_physical_folder_movement(uuid,text,text,text,text,text,uuid,timestamp with time zone,text)',
    'EXECUTE'
  ),
  true,
  'authenticated office users retain only the two controlled workflow RPCs'
);

select * from finish();
rollback;
