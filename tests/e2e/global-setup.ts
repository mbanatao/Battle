import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const PILOT_PASSWORD = 'testingthelaw';
const FIRM_ID = '00000000-0000-0000-0000-00000000b001';
const MATTER_ID = '20000000-0000-0000-0000-000000000002';
const INQUIRY_ID = '20000000-0000-0000-0000-000000000003';
const INTAKE_ID = '20000000-0000-0000-0000-000000000004';
const CONSULTATION_REQUEST_ID = '20000000-0000-0000-0000-000000000005';
const DAN_TASK_ID = '20000000-0000-0000-0000-000000000006';
const URGENT_TASK_ID = '20000000-0000-0000-0000-000000000007';
const PORTAL_GRANT_ID = '20000000-0000-0000-0000-000000000008';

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

function assertSuccess(label: string, error: { message: string } | null): void {
  if (error) throw new Error(`${label}: ${error.message}`);
}

export default async function globalSetup(): Promise<void> {
  if (process.env.E2E_AUTHENTICATED !== 'true') return;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error('Authenticated E2E requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.');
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

  assertSuccess(
    'Unable to seed the pilot firm',
    (await admin.from('firms').upsert({
      id: FIRM_ID,
      name: 'Batalla & Associates',
      slug: 'batalla-associates',
      status: 'active',
    }, { onConflict: 'id' })).error,
  );

  assertSuccess(
    'Unable to seed pilot profiles',
    (await admin.from('profiles').upsert([
      { id: attorneyId, display_name: accounts.attorney.displayName },
      { id: danId, display_name: accounts.dan.displayName },
      { id: secretaryId, display_name: accounts.secretary.displayName },
      { id: clientId, display_name: accounts.client.displayName },
    ], { onConflict: 'id' })).error,
  );

  assertSuccess(
    'Unable to seed office memberships',
    (await admin.from('firm_memberships').upsert([
      {
        firm_id: FIRM_ID,
        user_id: attorneyId,
        role: 'managing_partner',
        workspace_profile: 'executive_command_center',
        status: 'active',
      },
      {
        firm_id: FIRM_ID,
        user_id: danId,
        role: 'associate',
        workspace_profile: 'dan_desk',
        status: 'active',
      },
      {
        firm_id: FIRM_ID,
        user_id: secretaryId,
        role: 'legal_secretary',
        workspace_profile: 'secretary_quick_desk',
        status: 'active',
      },
    ], { onConflict: 'firm_id,user_id' })).error,
  );

  assertSuccess(
    'Unable to seed the pilot matter',
    (await admin.from('matters').upsert({
      id: MATTER_ID,
      firm_id: FIRM_ID,
      matter_number: 'PILOT-LOCAL-001',
      title: 'Authenticated Role Pilot Matter',
      status: 'open',
      practice_area: 'Pilot / Training',
      responsible_lawyer_id: attorneyId,
      opened_at: '2026-07-21',
      confidentiality_level: 'restricted',
      created_by: attorneyId,
      matter_type: 'training',
      summary: 'Synthetic local-only matter for authenticated browser verification.',
    }, { onConflict: 'id' })).error,
  );

  assertSuccess(
    'Unable to grant Dan matter access',
    (await admin.from('matter_memberships').upsert({
      firm_id: FIRM_ID,
      matter_id: MATTER_ID,
      user_id: danId,
      access_level: 'contributor',
    }, { onConflict: 'matter_id,user_id' })).error,
  );

  assertSuccess(
    'Unable to seed the inquiry queue',
    (await admin.from('inquiries').upsert({
      id: INQUIRY_ID,
      firm_id: FIRM_ID,
      full_name: 'Synthetic Prospective Client',
      email: 'prospect@batalla.test',
      phone: '09000000000',
      preferred_contact: 'email',
      subject: 'Synthetic pilot inquiry',
      message: 'Local-only inquiry used to verify role-specific dashboard counts.',
      consent_at: '2026-07-21T00:00:00.000Z',
      status: 'new',
      public_reference: 'INQ-PILOTLOCAL01',
      consent_version: 'pilot-e2e',
    }, { onConflict: 'id', ignoreDuplicates: true })).error,
  );

  assertSuccess(
    'Unable to seed the appointment queue',
    (await admin.from('consultation_requests').upsert({
      id: CONSULTATION_REQUEST_ID,
      firm_id: FIRM_ID,
      inquiry_id: INQUIRY_ID,
      full_name: 'Synthetic Prospective Client',
      email: 'prospect@batalla.test',
      phone: '09000000000',
      requested_date: '2030-01-15',
      requested_time_window: 'morning',
      consultation_mode: 'office',
      notes: 'Local-only appointment request.',
      consent_at: '2026-07-21T00:00:00.000Z',
      status: 'requested',
    }, { onConflict: 'id', ignoreDuplicates: true })).error,
  );

  assertSuccess(
    'Unable to seed the conflict-review intake',
    (await admin.from('intakes').upsert({
      id: INTAKE_ID,
      firm_id: FIRM_ID,
      inquiry_id: INQUIRY_ID,
      intake_reference: 'INT-PILOT-LOCAL-001',
      summary: 'Synthetic intake waiting for Dan review and lawyer decision.',
      urgency: 'normal',
      jurisdiction: 'Philippines',
      status: 'conflict_review',
      owner_id: danId,
      created_by: secretaryId,
    }, { onConflict: 'id', ignoreDuplicates: true })).error,
  );

  assertSuccess(
    'Unable to seed pilot tasks',
    (await admin.from('tasks').upsert([
      {
        id: DAN_TASK_ID,
        firm_id: FIRM_ID,
        matter_id: MATTER_ID,
        title: 'Prepare pilot recommendation',
        description: 'Synthetic task assigned directly to Dan.',
        status: 'open',
        priority: 'high',
        assigned_to: danId,
        reviewer_id: attorneyId,
        created_by: attorneyId,
      },
      {
        id: URGENT_TASK_ID,
        firm_id: FIRM_ID,
        matter_id: MATTER_ID,
        title: 'Review urgent pilot item',
        description: 'Synthetic urgent item for the Executive Command Center.',
        status: 'open',
        priority: 'urgent',
        assigned_to: attorneyId,
        created_by: attorneyId,
      },
    ], { onConflict: 'id', ignoreDuplicates: true })).error,
  );

  assertSuccess(
    'Unable to seed client portal access',
    (await admin.from('portal_access_grants').upsert({
      id: PORTAL_GRANT_ID,
      firm_id: FIRM_ID,
      matter_id: MATTER_ID,
      email: accounts.client.email,
      display_name: accounts.client.displayName,
      user_id: clientId,
      status: 'active',
      granted_by: attorneyId,
      claimed_at: '2026-07-21T00:00:00.000Z',
    }, { onConflict: 'id' })).error,
  );
}
