import { execFileSync } from 'node:child_process';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const PILOT_PASSWORD = 'testingthelaws';
const FIRM_ID = '00000000-0000-0000-0000-00000000b001';
const MATTER_ID = '20000000-0000-0000-0000-000000000002';
const INQUIRY_ID = '20000000-0000-0000-0000-000000000003';
const INTAKE_ID = '20000000-0000-0000-0000-000000000004';
const PENDING_INTAKE_ID = '20000000-0000-0000-0000-000000000011';
const CONSULTATION_REQUEST_ID = '20000000-0000-0000-0000-000000000005';
const DAN_TASK_ID = '20000000-0000-0000-0000-000000000006';
const URGENT_TASK_ID = '20000000-0000-0000-0000-000000000007';
const PORTAL_GRANT_ID = '20000000-0000-0000-0000-000000000008';
const PHYSICAL_FOLDER_ID = '20000000-0000-0000-0000-000000000009';
const PHYSICAL_FOLDER_MOVEMENT_ID = '20000000-0000-0000-0000-000000000010';

const accounts = {
  attorney: {
    email: 'pilot.attorney@batalla.test',
    displayName: 'Atty. Batalla',
  },
  dan: {
    email: 'pilot.dan@batalla.test',
    displayName: 'Dan',
  },
  secretary: {
    email: 'pilot.secretary@batalla.test',
    displayName: 'Pilot Secretary',
  },
  client: {
    email: 'pilot.client@batalla.test',
    displayName: 'Pilot Client',
  },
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
    const { error: updateError } = await admin.auth.admin.updateUserById(existing.id, {
      password: PILOT_PASSWORD,
      email_confirm: true,
      user_metadata: { display_name: displayName },
    });
    if (updateError) throw new Error(`Unable to refresh ${email}: ${updateError.message}`);
    return existing.id;
  }

  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: PILOT_PASSWORD,
    email_confirm: true,
    user_metadata: { display_name: displayName },
  });

  if (error || !data.user) {
    throw new Error(`Unable to create ${email}: ${error?.message ?? 'No user returned'}`);
  }

  return data.user.id;
}

function assertUuid(label: string, value: string): string {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)) {
    throw new Error(`${label} did not resolve to a valid UUID.`);
  }
  return value;
}

function seedDatabase({
  databaseUrl,
  attorneyId,
  danId,
  secretaryId,
  clientId,
}: {
  databaseUrl: string;
  attorneyId: string;
  danId: string;
  secretaryId: string;
  clientId: string;
}): void {
  const sql = `
    begin;

    insert into public.firms (id, name, slug, status)
    values ('${FIRM_ID}', 'Batalla & Associates', 'batalla-associates', 'active')
    on conflict (id) do update
      set name = excluded.name, slug = excluded.slug, status = excluded.status;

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
      set role = excluded.role,
          workspace_profile = excluded.workspace_profile,
          status = excluded.status;

    insert into public.matters (
      id, firm_id, matter_number, title, status, practice_area,
      responsible_lawyer_id, opened_at, confidentiality_level,
      created_by, matter_type, summary
    ) values (
      '${MATTER_ID}', '${FIRM_ID}', 'PILOT-LOCAL-001',
      'Authenticated Role Pilot Matter', 'open', 'Pilot / Training',
      '${attorneyId}', '2026-07-21', 'restricted',
      '${attorneyId}', 'training',
      'Synthetic local-only matter for authenticated browser verification.'
    )
    on conflict (id) do update
      set title = excluded.title,
          status = excluded.status,
          responsible_lawyer_id = excluded.responsible_lawyer_id;

    insert into public.matter_memberships (firm_id, matter_id, user_id, access_level) values
      ('${FIRM_ID}', '${MATTER_ID}', '${danId}', 'contributor'),
      ('${FIRM_ID}', '${MATTER_ID}', '${secretaryId}', 'contributor')
    on conflict (matter_id, user_id) do update set access_level = excluded.access_level;

    insert into public.inquiries (
      id, firm_id, full_name, email, phone, preferred_contact,
      subject, message, consent_at, status, public_reference, consent_version
    ) values (
      '${INQUIRY_ID}', '${FIRM_ID}', 'Synthetic Prospective Client',
      'prospect@batalla.test', '09000000000', 'email',
      'Synthetic pilot inquiry',
      'Local-only inquiry used to verify role-specific dashboard counts.',
      '2026-07-21T00:00:00.000Z', 'new', 'INQ-A1B2C3D4E5F60708', 'pilot-e2e'
    ) on conflict (id) do nothing;

    insert into public.consultation_requests (
      id, firm_id, inquiry_id, full_name, email, phone,
      requested_date, requested_time_window, consultation_mode,
      notes, consent_at, status
    ) values (
      '${CONSULTATION_REQUEST_ID}', '${FIRM_ID}', '${INQUIRY_ID}',
      'Synthetic Prospective Client', 'prospect@batalla.test', '09000000000',
      '2030-01-15', 'morning', 'office',
      'Local-only appointment request.', '2026-07-21T00:00:00.000Z', 'requested'
    ) on conflict (id) do nothing;

    insert into public.intakes (
      id, firm_id, inquiry_id, intake_reference, summary, urgency,
      jurisdiction, status, owner_id, created_by
    ) values (
      '${INTAKE_ID}', '${FIRM_ID}', '${INQUIRY_ID}', 'INT-PILOT-LOCAL-001',
      'Synthetic intake waiting for Dan review and lawyer decision.',
      'standard', 'Philippines', 'conflict_review', '${danId}', '${secretaryId}'
    ) on conflict (id) do nothing;

    -- A pending manual intake (no linked inquiry) so the secretary can still add
    -- parties; used by the duplicate-contact-protection journey.
    insert into public.intakes (
      id, firm_id, inquiry_id, intake_reference, summary, urgency,
      jurisdiction, status, owner_id, created_by
    ) values (
      '${PENDING_INTAKE_ID}', '${FIRM_ID}', null, 'INT-PILOT-LOCAL-002',
      'Synthetic pending intake for party capture.',
      'standard', 'Philippines', 'pending', '${secretaryId}', '${secretaryId}'
    ) on conflict (id) do nothing;

    insert into public.tasks (
      id, firm_id, matter_id, title, description, status, priority,
      assigned_to, reviewer_id, created_by
    ) values
      (
        '${DAN_TASK_ID}', '${FIRM_ID}', '${MATTER_ID}',
        'Prepare pilot recommendation', 'Synthetic task assigned directly to Dan.',
        'open', 'high', '${danId}', '${attorneyId}', '${attorneyId}'
      ),
      (
        '${URGENT_TASK_ID}', '${FIRM_ID}', '${MATTER_ID}',
        'Review urgent pilot item', 'Synthetic urgent item for the Executive Command Center.',
        'open', 'urgent', '${attorneyId}', null, '${attorneyId}'
      )
    on conflict (id) do nothing;

    insert into public.portal_access_grants (
      id, firm_id, matter_id, email, display_name, user_id,
      status, granted_by, claimed_at
    ) values (
      '${PORTAL_GRANT_ID}', '${FIRM_ID}', '${MATTER_ID}',
      '${accounts.client.email}', '${accounts.client.displayName}', '${clientId}',
      'active', '${attorneyId}', '2026-07-21T00:00:00.000Z'
    )
    on conflict (id) do update
      set user_id = excluded.user_id,
          status = excluded.status,
          claimed_at = excluded.claimed_at;

    select set_config('app.physical_folder_write', 'allowed', true);
    insert into public.physical_folders (
      id, firm_id, matter_id, folder_code, volume_number,
      cabinet, drawer, shelf, status, created_by, updated_by
    ) values (
      '${PHYSICAL_FOLDER_ID}', '${FIRM_ID}', '${MATTER_ID}', 'PILOT-LOCAL-001-V1', 1,
      'Cabinet A', 'Drawer 2', 'Pilot files', 'in_storage', '${secretaryId}', '${secretaryId}'
    )
    on conflict (id) do update
      set cabinet = excluded.cabinet,
          drawer = excluded.drawer,
          shelf = excluded.shelf,
          status = excluded.status,
          updated_by = excluded.updated_by;

    select set_config('app.physical_folder_movement_write', 'allowed', true);
    insert into public.physical_folder_movements (
      id, firm_id, folder_id, action, actor_user_id,
      from_status, to_status, to_cabinet, to_drawer, to_shelf, note
    ) values (
      '${PHYSICAL_FOLDER_MOVEMENT_ID}', '${FIRM_ID}', '${PHYSICAL_FOLDER_ID}',
      'registered', '${secretaryId}', null, 'in_storage',
      'Cabinet A', 'Drawer 2', 'Pilot files', 'Synthetic local-only paper file.'
    ) on conflict (id) do nothing;

    commit;
  `;

  execFileSync('psql', [databaseUrl, '-v', 'ON_ERROR_STOP=1', '-c', sql], {
    stdio: 'inherit',
  });
}

export default async function globalSetup(): Promise<void> {
  if (process.env.E2E_AUTHENTICATED !== 'true') return;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const databaseUrl = process.env.SUPABASE_DB_URL;
  if (!supabaseUrl || !serviceRoleKey || !databaseUrl) {
    throw new Error(
      'Authenticated E2E requires NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, and SUPABASE_DB_URL.',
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

  seedDatabase({
    databaseUrl,
    attorneyId: assertUuid('Attorney user', attorneyId),
    danId: assertUuid('Dan user', danId),
    secretaryId: assertUuid('Secretary user', secretaryId),
    clientId: assertUuid('Client user', clientId),
  });
}
