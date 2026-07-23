/**
 * Synthetic demonstration dataset for BatallaOS.
 *
 * Seeds ONE coherent office story with synthetic identities only:
 *   prospective client -> public inquiry -> intake with an adverse party ->
 *   conflict check + candidate -> Dan recommendation (ready for review) ->
 *   pending Atty. Batalla decision -> consultation request -> active portal
 *   grant -> a callback the secretary must return -> a physical folder that was
 *   registered, checked out to Dan and returned -> open/urgent tasks.
 *
 * The quarantined-document step is demonstrated LIVE through the Secretary
 * "Scan and File" station against the demo matter, not fake-inserted, because
 * a quarantined version must pass through the controlled capture/finalize RPC
 * and scan-job enqueue. Faking those rows would violate capture invariants.
 *
 * Requirements (local Supabase stack):
 *   NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_DB_URL
 *
 * Run:  pnpm tsx scripts/seed-demo.ts   (or ts-node / node --loader)
 *
 * Idempotent: safe to re-run. Uses a dedicated demo firm id so it never
 * clobbers the authenticated-E2E pilot fixture.
 */
import { execFileSync } from 'node:child_process';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const DEMO_PASSWORD = 'demo-batalla-2026';

// Dedicated demo identifiers (version-4 UUIDs, distinct from the E2E fixture).
const FIRM_ID = 'd0000000-0000-4000-8000-0000000000f1';
const MATTER_ID = 'd0000000-0000-4000-8000-000000000001';
const CLIENT_CONTACT_ID = 'd0000000-0000-4000-8000-000000000002';
const ADVERSE_CONTACT_ID = 'd0000000-0000-4000-8000-000000000003';
const INQUIRY_ID = 'd0000000-0000-4000-8000-000000000004';
const INTAKE_ID = 'd0000000-0000-4000-8000-000000000005';
const CLIENT_PARTY_ID = 'd0000000-0000-4000-8000-000000000006';
const ADVERSE_PARTY_ID = 'd0000000-0000-4000-8000-000000000007';
const REFERRAL_ID = 'd0000000-0000-4000-8000-000000000008';
const CONFLICT_CHECK_ID = 'd0000000-0000-4000-8000-000000000009';
const CONFLICT_CANDIDATE_ID = 'd0000000-0000-4000-8000-00000000000a';
const RECOMMENDATION_ID = 'd0000000-0000-4000-8000-00000000000b';
const CONSULTATION_ID = 'd0000000-0000-4000-8000-00000000000c';
const PORTAL_GRANT_ID = 'd0000000-0000-4000-8000-00000000000d';
const CALL_ID = 'd0000000-0000-4000-8000-00000000000e';
const FOLDER_ID = 'd0000000-0000-4000-8000-00000000000f';
const MOVE_REGISTER_ID = 'd0000000-0000-4000-8000-000000000010';
const MOVE_CHECKOUT_ID = 'd0000000-0000-4000-8000-000000000011';
const MOVE_RETURN_ID = 'd0000000-0000-4000-8000-000000000012';
const DAN_TASK_ID = 'd0000000-0000-4000-8000-000000000013';
const URGENT_TASK_ID = 'd0000000-0000-4000-8000-000000000014';

const accounts = {
  attorney: { email: 'demo.attorney@batalla.test', displayName: 'Atty. Batalla' },
  dan: { email: 'demo.dan@batalla.test', displayName: 'Dan Tejada' },
  secretary: { email: 'demo.secretary@batalla.test', displayName: 'Office Secretary' },
  client: { email: 'demo.client@batalla.test', displayName: 'Marisol Villanueva' },
} as const;

async function ensureUser(
  admin: SupabaseClient,
  email: string,
  displayName: string,
): Promise<string> {
  const { data: listed, error: listError } = await admin.auth.admin.listUsers({
    page: 1,
    perPage: 200,
  });
  if (listError) throw new Error(`Unable to list local auth users: ${listError.message}`);

  const existing = listed.users.find((user) => user.email?.toLowerCase() === email.toLowerCase());
  if (existing) {
    const { error } = await admin.auth.admin.updateUserById(existing.id, {
      password: DEMO_PASSWORD,
      email_confirm: true,
      user_metadata: { display_name: displayName },
    });
    if (error) throw new Error(`Unable to refresh ${email}: ${error.message}`);
    return existing.id;
  }

  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: DEMO_PASSWORD,
    email_confirm: true,
    user_metadata: { display_name: displayName },
  });
  if (error || !data.user) {
    throw new Error(`Unable to create ${email}: ${error?.message ?? 'No user returned'}`);
  }
  return data.user.id;
}

function seedDatabase(args: {
  databaseUrl: string;
  attorneyId: string;
  danId: string;
  secretaryId: string;
  clientId: string;
}): void {
  const { databaseUrl, attorneyId, danId, secretaryId, clientId } = args;
  const sql = `
    begin;

    insert into public.firms (id, name, slug, status)
    values ('${FIRM_ID}', 'Batalla & Associates, Law & Business Offices', 'batalla-associates-demo', 'active')
    on conflict (id) do update set name = excluded.name, slug = excluded.slug, status = excluded.status;

    insert into public.profiles (id, display_name) values
      ('${attorneyId}', '${accounts.attorney.displayName}'),
      ('${danId}', '${accounts.dan.displayName}'),
      ('${secretaryId}', '${accounts.secretary.displayName}'),
      ('${clientId}', '${accounts.client.displayName}')
    on conflict (id) do update set display_name = excluded.display_name;

    insert into public.firm_memberships (firm_id, user_id, role, workspace_profile, status) values
      ('${FIRM_ID}', '${attorneyId}', 'managing_partner', 'executive_command_center', 'active'),
      ('${FIRM_ID}', '${danId}', 'associate', 'dan_desk', 'active'),
      ('${FIRM_ID}', '${secretaryId}', 'legal_secretary', 'secretary_quick_desk', 'active')
    on conflict (firm_id, user_id) do update
      set role = excluded.role, workspace_profile = excluded.workspace_profile, status = excluded.status;

    insert into public.contacts (id, firm_id, contact_type, display_name, email, phone, created_by) values
      ('${CLIENT_CONTACT_ID}', '${FIRM_ID}', 'person', 'Marisol Villanueva', 'demo.client@batalla.test', '0968 000 0001', '${secretaryId}'),
      ('${ADVERSE_CONTACT_ID}', '${FIRM_ID}', 'organization', 'Northbridge Trading Corp.', null, '0968 000 0002', '${secretaryId}')
    on conflict (id) do nothing;

    insert into public.matters (
      id, firm_id, matter_number, title, status, practice_area,
      responsible_lawyer_id, opened_at, confidentiality_level, created_by, matter_type, summary
    ) values (
      '${MATTER_ID}', '${FIRM_ID}', 'DEMO-2026-014',
      'Villanueva — Contract dispute review', 'open', 'Civil and Other Legal Matters',
      '${attorneyId}', '2026-07-18', 'restricted', '${attorneyId}', 'civil',
      'Synthetic demonstration matter: review of a disputed supply contract.'
    )
    on conflict (id) do update set title = excluded.title, status = excluded.status,
      responsible_lawyer_id = excluded.responsible_lawyer_id;

    insert into public.matter_memberships (firm_id, matter_id, user_id, access_level) values
      ('${FIRM_ID}', '${MATTER_ID}', '${danId}', 'contributor'),
      ('${FIRM_ID}', '${MATTER_ID}', '${secretaryId}', 'contributor')
    on conflict (matter_id, user_id) do update set access_level = excluded.access_level;

    insert into public.inquiries (
      id, firm_id, full_name, email, phone, preferred_contact,
      subject, message, consent_at, status, public_reference, consent_version
    ) values (
      '${INQUIRY_ID}', '${FIRM_ID}', 'Marisol Villanueva',
      'demo.client@batalla.test', '0968 000 0001', 'phone',
      'Question about a supply contract',
      'A supplier is not honoring our written contract and I would like advice on next steps.',
      '2026-07-17T01:00:00.000Z', 'reviewing', 'INQ-D3M0A1B2C3D4E5F6', 'demo'
    ) on conflict (id) do nothing;

    insert into public.intakes (
      id, firm_id, inquiry_id, intake_reference, summary, urgency,
      jurisdiction, status, owner_id, referral_channel, created_by
    ) values (
      '${INTAKE_ID}', '${FIRM_ID}', '${INQUIRY_ID}', 'INT-DEMO-2026-014',
      'Prospective contract dispute against Northbridge Trading Corp. Awaiting recommendation and lawyer decision.',
      'high', 'Philippines', 'conflict_review', '${danId}', 'Returning client referral', '${secretaryId}'
    ) on conflict (id) do nothing;

    insert into public.intake_parties (
      id, firm_id, intake_id, contact_id, proposed_role, is_adverse, relationship_note, created_by
    ) values
      ('${CLIENT_PARTY_ID}', '${FIRM_ID}', '${INTAKE_ID}', '${CLIENT_CONTACT_ID}', 'Prospective client', false, 'Individual bringing the concern.', '${secretaryId}'),
      ('${ADVERSE_PARTY_ID}', '${FIRM_ID}', '${INTAKE_ID}', '${ADVERSE_CONTACT_ID}', 'Adverse party', true, 'Supplier named in the dispute.', '${secretaryId}')
    on conflict (id) do nothing;

    insert into public.referral_attributions (
      id, firm_id, intake_id, contact_id, channel, provenance, follow_up_status, created_by
    ) values (
      '${REFERRAL_ID}', '${FIRM_ID}', '${INTAKE_ID}', '${CLIENT_CONTACT_ID}',
      'Returning client referral', 'Referred by a prior satisfied client (synthetic).', 'acknowledged', '${secretaryId}'
    ) on conflict (id) do nothing;

    insert into public.conflict_checks (id, firm_id, intake_id, requested_by, status, search_version)
    values ('${CONFLICT_CHECK_ID}', '${FIRM_ID}', '${INTAKE_ID}', '${danId}', 'completed', 1)
    on conflict (id) do nothing;

    insert into public.conflict_candidates (
      id, firm_id, check_id, matched_contact_id, score, match_reasons, snapshot
    ) values (
      '${CONFLICT_CANDIDATE_ID}', '${FIRM_ID}', '${CONFLICT_CHECK_ID}', '${ADVERSE_CONTACT_ID}',
      0.82, 'Adverse party name closely matches an existing contact record.',
      '{"source":"demo"}'::jsonb
    ) on conflict (id) do nothing;

    -- Dan's recommendation is submitted and waiting for Atty. Batalla. There is
    -- deliberately NO conflict_decision yet, so the consultation stays blocked
    -- and the decision shows as pending on the Executive Command Center.
    insert into public.recommendations (id, firm_id, intake_id, author_id, status, content)
    values (
      '${RECOMMENDATION_ID}', '${FIRM_ID}', '${INTAKE_ID}', '${danId}', 'ready_for_review',
      'Recommend proceeding to consultation. One adverse-party name match found; appears to be a distinct entity but recommend Atty. Batalla confirm before clearing. (Synthetic.)'
    ) on conflict (id) do nothing;

    insert into public.consultation_requests (
      id, firm_id, inquiry_id, full_name, email, phone,
      requested_date, requested_time_window, consultation_mode, notes, consent_at, status
    ) values (
      '${CONSULTATION_ID}', '${FIRM_ID}', '${INQUIRY_ID}', 'Marisol Villanueva',
      'demo.client@batalla.test', '0968 000 0001', '2026-08-05', 'morning', 'office',
      'Requested after initial phone inquiry. Not yet confirmed.', '2026-07-17T01:05:00.000Z', 'requested'
    ) on conflict (id) do nothing;

    insert into public.portal_access_grants (
      id, firm_id, matter_id, email, display_name, user_id, status, granted_by, claimed_at
    ) values (
      '${PORTAL_GRANT_ID}', '${FIRM_ID}', '${MATTER_ID}', '${accounts.client.email}',
      '${accounts.client.displayName}', '${clientId}', 'active', '${attorneyId}', '2026-07-18T02:00:00.000Z'
    )
    on conflict (id) do update set user_id = excluded.user_id, status = excluded.status,
      claimed_at = excluded.claimed_at;

    -- A callback the secretary still needs to return.
    select set_config('app.office_call_write', 'allowed', true);
    insert into public.office_calls (
      id, firm_id, caller_name, phone, email, subject, message,
      priority, status, callback_for, callback_due_at, received_at, created_by, updated_by
    ) values (
      '${CALL_ID}', '${FIRM_ID}', 'Marisol Villanueva', '0968 000 0001', 'demo.client@batalla.test',
      'Following up on my consultation request', 'Please call back regarding the supply contract.',
      'high', 'callback_needed', 'Office Queue', '2026-07-24T01:00:00.000Z',
      '2026-07-23T03:00:00.000Z', '${secretaryId}', '${secretaryId}'
    ) on conflict (id) do nothing;

    -- Physical folder: registered, checked out to Dan, then returned.
    select set_config('app.physical_folder_write', 'allowed', true);
    insert into public.physical_folders (
      id, firm_id, matter_id, folder_code, volume_number,
      cabinet, drawer, shelf, status, created_by, updated_by
    ) values (
      '${FOLDER_ID}', '${FIRM_ID}', '${MATTER_ID}', 'DEMO-2026-014-V1', 1,
      'Cabinet A', 'Drawer 2', 'Civil matters', 'in_storage', '${secretaryId}', '${secretaryId}'
    )
    on conflict (id) do update set status = excluded.status, updated_by = excluded.updated_by;

    select set_config('app.physical_folder_movement_write', 'allowed', true);
    insert into public.physical_folder_movements (
      id, firm_id, folder_id, action, actor_user_id, from_status, to_status,
      to_cabinet, to_drawer, to_shelf, to_holder_user_id, to_holder_name, expected_return_at, note, created_at
    ) values
      ('${MOVE_REGISTER_ID}', '${FIRM_ID}', '${FOLDER_ID}', 'registered', '${secretaryId}', null, 'in_storage',
        'Cabinet A', 'Drawer 2', 'Civil matters', null, null, null, 'Folder created for the demo matter.', '2026-07-18T02:10:00.000Z'),
      ('${MOVE_CHECKOUT_ID}', '${FIRM_ID}', '${FOLDER_ID}', 'checked_out', '${secretaryId}', 'in_storage', 'checked_out',
        'With Dan (checked out)', null, null, '${danId}', 'Dan Tejada', '2026-07-25T02:00:00.000Z', 'Checked out to Dan for review.', '2026-07-19T02:00:00.000Z'),
      ('${MOVE_RETURN_ID}', '${FIRM_ID}', '${FOLDER_ID}', 'returned', '${danId}', 'checked_out', 'in_storage',
        'Cabinet A', 'Drawer 2', 'Civil matters', null, null, null, 'Returned to storage after review.', '2026-07-22T06:00:00.000Z')
    on conflict (id) do nothing;

    insert into public.tasks (
      id, firm_id, matter_id, title, description, status, priority, assigned_to, reviewer_id, created_by
    ) values
      ('${DAN_TASK_ID}', '${FIRM_ID}', '${MATTER_ID}', 'Prepare recommendation packet',
        'Assemble the intake and conflict packet for Atty. Batalla.', 'open', 'high', '${danId}', '${attorneyId}', '${attorneyId}'),
      ('${URGENT_TASK_ID}', '${FIRM_ID}', '${MATTER_ID}', 'Confirm consultation slot',
        'Confirm the requested consultation time with the client once cleared.', 'open', 'urgent', '${attorneyId}', null, '${secretaryId}')
    on conflict (id) do nothing;

    commit;
  `;

  execFileSync('psql', [databaseUrl, '-v', 'ON_ERROR_STOP=1', '-c', sql], { stdio: 'inherit' });
}

async function main(): Promise<void> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const databaseUrl = process.env.SUPABASE_DB_URL;
  if (!supabaseUrl || !serviceRoleKey || !databaseUrl) {
    throw new Error(
      'Demo seed requires NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and SUPABASE_DB_URL (local stack).',
    );
  }

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const [attorneyId, danId, secretaryId, clientId] = await Promise.all([
    ensureUser(admin, accounts.attorney.email, accounts.attorney.displayName),
    ensureUser(admin, accounts.dan.email, accounts.dan.displayName),
    ensureUser(admin, accounts.secretary.email, accounts.secretary.displayName),
    ensureUser(admin, accounts.client.email, accounts.client.displayName),
  ]);

  seedDatabase({ databaseUrl, attorneyId, danId, secretaryId, clientId });

  console.log(
    `Demo dataset seeded for firm ${FIRM_ID}.\n` +
      `Sign in (password: ${DEMO_PASSWORD}):\n` +
      `  Atty. Batalla  ${accounts.attorney.email}\n` +
      `  Dan            ${accounts.dan.email}\n` +
      `  Secretary      ${accounts.secretary.email}\n` +
      `  Client portal  ${accounts.client.email}\n` +
      'Next: run the Secretary "Scan and File" station against matter DEMO-2026-014 ' +
      'to add the quarantined document live.',
  );
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
