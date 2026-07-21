-- Runtime integrity repairs for versioned tables and calendar/reminder RLS.

alter table public.calendar_connections
  add column if not exists row_version bigint not null default 1;

alter table public.document_generation_jobs
  add column if not exists row_version bigint not null default 1;

alter table public.document_templates
  add column if not exists row_version bigint not null default 1;

alter table public.event_attendees
  add column if not exists row_version bigint not null default 1;

alter table public.evidence_items
  add column if not exists row_version bigint not null default 1;

alter table public.reminder_instances
  add column if not exists row_version bigint not null default 1;

alter table public.signature_requests
  add column if not exists row_version bigint not null default 1;

alter table public.events
  add constraint events_id_firm_unique unique (id, firm_id);

alter table public.event_attendees
  add constraint event_attendees_event_firm_fk
    foreign key (event_id, firm_id)
    references public.events(id, firm_id)
    on delete cascade,
  add constraint event_attendees_contact_firm_fk
    foreign key (contact_id, firm_id)
    references public.contacts(id, firm_id)
    on delete cascade;

alter table public.reminder_rules
  add constraint reminder_rules_id_firm_unique unique (id, firm_id);

alter table public.reminder_instances
  add constraint reminder_instances_rule_firm_fk
    foreign key (rule_id, firm_id)
    references public.reminder_rules(id, firm_id)
    on delete cascade;

create policy event_attendees_select on public.event_attendees
for select to authenticated
using (
  public.has_firm_role(
    firm_id,
    array['firm_admin','managing_partner','partner','associate','paralegal','legal_secretary','billing']::public.membership_role[]
  )
  and exists (
    select 1
    from public.events e
    where e.id = event_attendees.event_id
      and e.firm_id = event_attendees.firm_id
  )
);

create policy event_attendees_write on public.event_attendees
for all to authenticated
using (
  public.has_firm_role(
    firm_id,
    array['firm_admin','managing_partner','partner','associate','paralegal','legal_secretary']::public.membership_role[]
  )
)
with check (
  public.has_firm_role(
    firm_id,
    array['firm_admin','managing_partner','partner','associate','paralegal','legal_secretary']::public.membership_role[]
  )
  and exists (
    select 1
    from public.events e
    where e.id = event_attendees.event_id
      and e.firm_id = event_attendees.firm_id
  )
  and (
    event_attendees.user_id is null
    or exists (
      select 1
      from public.firm_memberships fm
      where fm.firm_id = event_attendees.firm_id
        and fm.user_id = event_attendees.user_id
        and fm.status = 'active'
    )
  )
  and (
    event_attendees.contact_id is null
    or exists (
      select 1
      from public.contacts c
      where c.id = event_attendees.contact_id
        and c.firm_id = event_attendees.firm_id
    )
  )
);

create policy reminder_rules_select on public.reminder_rules
for select to authenticated
using (
  public.has_firm_role(
    firm_id,
    array['firm_admin','managing_partner','partner','associate','paralegal','legal_secretary','billing']::public.membership_role[]
  )
);

create policy reminder_rules_write on public.reminder_rules
for all to authenticated
using (
  public.has_firm_role(
    firm_id,
    array['firm_admin','managing_partner','partner','associate','paralegal','legal_secretary']::public.membership_role[]
  )
)
with check (
  public.has_firm_role(
    firm_id,
    array['firm_admin','managing_partner','partner','associate','paralegal','legal_secretary']::public.membership_role[]
  )
  and case target_type
    when 'deadline' then exists (
      select 1 from public.deadlines d
      where d.id = reminder_rules.target_id and d.firm_id = reminder_rules.firm_id
    )
    when 'event' then exists (
      select 1 from public.events e
      where e.id = reminder_rules.target_id and e.firm_id = reminder_rules.firm_id
    )
    when 'task' then exists (
      select 1 from public.tasks t
      where t.id = reminder_rules.target_id and t.firm_id = reminder_rules.firm_id
    )
    else false
  end
  and (
    recipient_user_id is null
    or exists (
      select 1
      from public.firm_memberships fm
      where fm.firm_id = reminder_rules.firm_id
        and fm.user_id = reminder_rules.recipient_user_id
        and fm.status = 'active'
    )
  )
  and (
    recipient_contact_id is null
    or exists (
      select 1
      from public.contacts c
      where c.id = reminder_rules.recipient_contact_id
        and c.firm_id = reminder_rules.firm_id
    )
  )
);

create policy reminder_instances_select on public.reminder_instances
for select to authenticated
using (
  public.has_firm_role(
    firm_id,
    array['firm_admin','managing_partner','partner','associate','paralegal','legal_secretary','billing']::public.membership_role[]
  )
  and exists (
    select 1
    from public.reminder_rules rr
    where rr.id = reminder_instances.rule_id
      and rr.firm_id = reminder_instances.firm_id
  )
);

create policy reminder_instances_write on public.reminder_instances
for all to authenticated
using (
  public.has_firm_role(
    firm_id,
    array['firm_admin','managing_partner','partner','associate','paralegal','legal_secretary']::public.membership_role[]
  )
)
with check (
  public.has_firm_role(
    firm_id,
    array['firm_admin','managing_partner','partner','associate','paralegal','legal_secretary']::public.membership_role[]
  )
  and exists (
    select 1
    from public.reminder_rules rr
    where rr.id = reminder_instances.rule_id
      and rr.firm_id = reminder_instances.firm_id
  )
  and (
    acknowledged_by is null
    or exists (
      select 1
      from public.firm_memberships fm
      where fm.firm_id = reminder_instances.firm_id
        and fm.user_id = reminder_instances.acknowledged_by
        and fm.status = 'active'
    )
  )
);

create trigger audit_event_attendees
after insert or update or delete on public.event_attendees
for each row execute function public.log_row_change();

create trigger audit_reminder_rules
after insert or update or delete on public.reminder_rules
for each row execute function public.log_row_change();

create trigger audit_reminder_instances
after insert or update or delete on public.reminder_instances
for each row execute function public.log_row_change();

grant select, insert, update, delete on public.event_attendees to authenticated;
grant select, insert, update, delete on public.reminder_rules to authenticated;
grant select, insert, update, delete on public.reminder_instances to authenticated;
