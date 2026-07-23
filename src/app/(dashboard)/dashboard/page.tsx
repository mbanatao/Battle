import { RoleHome, type HomeMetric } from '@/components/dashboard/RoleHome';
import { requireFirmContext } from '@/lib/auth/current-firm';
import { getWorkspacePresentation, type WorkspaceKind } from '@/lib/dashboard/workspace';
import { resolvePresentationMode } from '@/lib/pilot/capability-registry';
import {
  buildDecisionQueue,
  type DecisionQueueItem,
} from '@/lib/dashboard/decision-queue';
import { createClient } from '@/lib/supabase/server';

interface HomeSnapshot {
  metrics: HomeMetric[];
  hasDataError: boolean;
}

async function getHomeSnapshot(
  workspace: WorkspaceKind,
  firmId: string,
  userId: string,
): Promise<HomeSnapshot> {
  const supabase = await createClient();

  if (workspace === 'dan_desk') {
    const [matters, assignedWork, pendingReviews] = await Promise.all([
      supabase
        .from('matters')
        .select('id', { count: 'exact', head: true })
        .eq('firm_id', firmId)
        .eq('status', 'open'),
      supabase
        .from('tasks')
        .select('id', { count: 'exact', head: true })
        .eq('firm_id', firmId)
        .eq('assigned_to', userId)
        .in('status', ['open', 'in_progress', 'blocked']),
      supabase
        .from('intakes')
        .select('id', { count: 'exact', head: true })
        .eq('firm_id', firmId)
        .eq('status', 'conflict_review'),
    ]);

    return {
      hasDataError: Boolean(matters.error || assignedWork.error || pendingReviews.error),
      metrics: [
        {
          key: 'my_open_cases',
          label: 'My open cases',
          value: matters.error ? null : (matters.count ?? 0),
          description: 'Only cases allowed by existing matter access.',
        },
        {
          key: 'reviews_for_me',
          label: 'Reviews for me',
          value: assignedWork.error ? null : (assignedWork.count ?? 0),
          description: 'Open work assigned directly to you.',
        },
        {
          key: 'conflict_reviews',
          label: 'Pending Conflict Checks',
          value: pendingReviews.error ? null : (pendingReviews.count ?? 0),
          description: 'Intakes waiting for your recommendation.',
        },
      ],
    };
  }

  if (workspace === 'secretary_quick_desk') {
    const [newInquiries, appointmentRequests, callbacks] = await Promise.all([
      supabase
        .from('inquiries')
        .select('id', { count: 'exact', head: true })
        .eq('firm_id', firmId)
        .eq('status', 'new'),
      supabase
        .from('consultation_requests')
        .select('id', { count: 'exact', head: true })
        .eq('firm_id', firmId)
        .eq('status', 'requested'),
      supabase
        .from('office_calls')
        .select('id', { count: 'exact', head: true })
        .eq('firm_id', firmId)
        .eq('status', 'callback_needed'),
    ]);

    return {
      hasDataError: Boolean(newInquiries.error || appointmentRequests.error || callbacks.error),
      metrics: [
        {
          key: 'new_inquiries',
          label: 'New inquiries',
          value: newInquiries.error ? null : (newInquiries.count ?? 0),
          description: 'First contacts waiting for office review.',
        },
        {
          key: 'appointment_requests',
          label: 'Appointment requests',
          value: appointmentRequests.error ? null : (appointmentRequests.count ?? 0),
          description: 'Requests that are not yet confirmed appointments.',
        },
        {
          key: 'calls_to_return',
          label: 'Calls to return',
          value: callbacks.error ? null : (callbacks.count ?? 0),
          description: 'Recorded callbacks still waiting for office follow-through.',
        },
      ],
    };
  }

  const [newInquiries, appointmentRequests, openMatters, urgentWork, pendingDecisions] = await Promise.all([
    supabase
      .from('inquiries')
      .select('id', { count: 'exact', head: true })
      .eq('firm_id', firmId)
      .eq('status', 'new'),
    supabase
      .from('consultation_requests')
      .select('id', { count: 'exact', head: true })
      .eq('firm_id', firmId)
      .eq('status', 'requested'),
    supabase
      .from('matters')
      .select('id', { count: 'exact', head: true })
      .eq('firm_id', firmId)
      .eq('status', 'open'),
    supabase
      .from('tasks')
      .select('id', { count: 'exact', head: true })
      .eq('firm_id', firmId)
      .eq('status', 'open')
      .eq('priority', 'urgent'),
    supabase
      .from('intakes')
      .select('id', { count: 'exact', head: true })
      .eq('firm_id', firmId)
      .eq('status', 'conflict_review'),
  ]);

  return {
    hasDataError: Boolean(
      newInquiries.error || appointmentRequests.error || openMatters.error || urgentWork.error || pendingDecisions.error,
    ),
    metrics: [
      {
        key: 'new_inquiries',
        label: 'New inquiries',
        value: newInquiries.error ? null : (newInquiries.count ?? 0),
        description: 'First contacts waiting for office review.',
      },
      {
        key: 'appointment_requests',
        label: 'Appointment requests',
        value: appointmentRequests.error ? null : (appointmentRequests.count ?? 0),
        description: 'Requests still waiting for office confirmation.',
      },
      {
        key: 'pending_decisions',
        label: 'Pending Decisions',
        value: pendingDecisions.error ? null : (pendingDecisions.count ?? 0),
        description: 'Intakes waiting for conflict clearance.',
      },
      {
        key: 'open_matters',
        label: 'Open cases',
        value: openMatters.error ? null : (openMatters.count ?? 0),
        description: 'Only cases visible through current matter permissions.',
      },
      {
        key: 'urgent_work',
        label: 'Urgent work',
        value: urgentWork.error ? null : (urgentWork.count ?? 0),
        description: 'Open urgent tasks visible to the signed-in user.',
      },
    ],
  };
}

async function getDecisionQueue(firmId: string): Promise<DecisionQueueItem[]> {
  const supabase = await createClient();

  const { data: intakes, error } = await supabase
    .from('intakes')
    .select('id, intake_reference, inquiry_id, owner_id, urgency, created_at')
    .eq('firm_id', firmId)
    .eq('status', 'conflict_review')
    .returns<
      {
        id: string;
        intake_reference: string;
        inquiry_id: string | null;
        owner_id: string | null;
        urgency: 'standard' | 'high' | 'urgent' | null;
        created_at: string;
      }[]
    >();

  if (error || !intakes || intakes.length === 0) return [];

  const inquiryIds = [
    ...new Set(intakes.map((row) => row.inquiry_id).filter((id): id is string => Boolean(id))),
  ];
  const intakeIds = intakes.map((row) => row.id);

  const [inquiriesRes, recommendationsRes] = await Promise.all([
    inquiryIds.length
      ? supabase
          .from('inquiries')
          .select('id, full_name, public_reference')
          .in('id', inquiryIds)
          .returns<{ id: string; full_name: string; public_reference: string | null }[]>()
      : Promise.resolve({ data: [] as { id: string; full_name: string; public_reference: string | null }[] }),
    supabase
      .from('recommendations')
      .select('intake_id, author_id, status, updated_at')
      .in('intake_id', intakeIds)
      .returns<
        {
          intake_id: string;
          author_id: string | null;
          status:
            | 'draft'
            | 'ready_for_review'
            | 'returned'
            | 'accepted'
            | 'superseded';
          updated_at: string;
        }[]
      >(),
  ]);

  const inquiries = inquiriesRes.data ?? [];
  const recommendations = recommendationsRes.data ?? [];

  const profileIds = [
    ...new Set(
      [
        ...intakes.map((row) => row.owner_id),
        ...recommendations.map((row) => row.author_id),
      ].filter((id): id is string => Boolean(id)),
    ),
  ];

  const profilesRes = profileIds.length
    ? await supabase
        .from('profiles')
        .select('id, display_name')
        .in('id', profileIds)
        .returns<{ id: string; display_name: string | null }[]>()
    : { data: [] as { id: string; display_name: string | null }[] };

  return buildDecisionQueue({
    intakes,
    inquiries,
    recommendations,
    profiles: profilesRes.data ?? [],
  });
}

export default async function DashboardPage() {
  const context = await requireFirmContext();
  const basePresentation = getWorkspacePresentation(context);
  const roleGuideAction = {
    key: 'role_guide',
    label: 'Role Guide',
    description: 'Open the one-page routine, stop rules and observed-pilot checklist for this desk.',
    icon: 'knowledge' as const,
    href: '/dashboard/guide',
    availability: 'available' as const,
  };

  const presentation = {
    ...basePresentation,
    actions: [
      ...basePresentation.actions.map((action) => {
        if (basePresentation.kind === 'secretary_quick_desk' && action.key === 'scan') {
          return { ...action, href: '/dashboard/scan', availability: 'available' as const };
        }
        if (basePresentation.kind === 'secretary_quick_desk' && action.key === 'find_folder') {
          return { ...action, href: '/dashboard/folders', availability: 'available' as const };
        }
        return action;
      }),
      roleGuideAction,
    ],
  };
  const snapshot = await getHomeSnapshot(presentation.kind, context.firm.id, context.userId);
  const mode = resolvePresentationMode({ role: context.membership.role });
  const decisionQueue =
    presentation.kind === 'executive_command_center'
      ? await getDecisionQueue(context.firm.id)
      : undefined;

  return (
    <RoleHome presentation={presentation} mode={mode} decisionQueue={decisionQueue} {...snapshot} />
  );
}
