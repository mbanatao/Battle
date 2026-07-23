import { createClient } from '@/lib/supabase/server';
import { buildDecisionQueue, type DecisionQueueItem } from './decision-queue';

/**
 * Fetch and assemble Atty. Batalla's decision queue for a firm. RLS-scoped:
 * the signed-in user only sees intakes/recommendations their policies permit.
 * Shared by the Executive Command Center home and the Print Center.
 */
export async function fetchDecisionQueue(firmId: string): Promise<DecisionQueueItem[]> {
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
      : Promise.resolve({
          data: [] as { id: string; full_name: string; public_reference: string | null }[],
        }),
    supabase
      .from('recommendations')
      .select('intake_id, author_id, status, updated_at')
      .in('intake_id', intakeIds)
      .returns<
        {
          intake_id: string;
          author_id: string | null;
          status: 'draft' | 'ready_for_review' | 'returned' | 'accepted' | 'superseded';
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
