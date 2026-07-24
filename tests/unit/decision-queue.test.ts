import { describe, expect, it } from 'vitest';
import {
  buildDecisionQueue,
  formatWaited,
  type DecisionQueueSourceIntake,
  type DecisionQueueSourceInquiry,
  type DecisionQueueSourceProfile,
  type DecisionQueueSourceRecommendation,
} from '@/lib/dashboard/decision-queue';

const NOW = new Date('2026-07-23T12:00:00.000Z');

function intake(overrides: Partial<DecisionQueueSourceIntake>): DecisionQueueSourceIntake {
  return {
    id: 'intake-1',
    intake_reference: 'INT-1',
    inquiry_id: 'inq-1',
    owner_id: 'dan',
    urgency: 'standard',
    created_at: '2026-07-20T12:00:00.000Z',
    ...overrides,
  };
}

const inquiries: DecisionQueueSourceInquiry[] = [
  { id: 'inq-1', full_name: 'Marisol Villanueva', public_reference: 'INQ-ABC' },
  { id: 'inq-2', full_name: 'Other Client', public_reference: null },
];

const profiles: DecisionQueueSourceProfile[] = [
  { id: 'dan', display_name: 'Dan Tejada' },
  { id: 'atty', display_name: 'Atty. Batalla' },
];

describe('decision queue builder', () => {
  it('assembles an item with preparer authorship shown separately from the decision', () => {
    const recs: DecisionQueueSourceRecommendation[] = [
      {
        intake_id: 'intake-1',
        author_id: 'dan',
        status: 'ready_for_review',
        updated_at: '2026-07-22T12:00:00.000Z',
      },
    ];

    const [item] = buildDecisionQueue(
      { intakes: [intake({})], inquiries, recommendations: recs, profiles },
      NOW,
    );

    expect(item.clientName).toBe('Marisol Villanueva');
    expect(item.inquiryReference).toBe('INQ-ABC');
    expect(item.preparerName).toBe('Dan Tejada');
    expect(item.recommendationStatus).toBe('ready_for_review');
    expect(item.nextOwner).toBe('Atty. Batalla');
    expect(item.reviewHref).toBe('/dashboard/intakes/intake-1/conflict');
    expect(item.printHref).toBe('/dashboard/intakes/intake-1/print');
    // Waiting is measured from the recommendation submission (1 day before NOW).
    expect(item.waitedMs).toBe(24 * 60 * 60 * 1000);
  });

  it('orders by urgency first, then by longest wait', () => {
    const intakes = [
      intake({ id: 'a', urgency: 'standard', created_at: '2026-07-10T12:00:00.000Z' }),
      intake({ id: 'b', urgency: 'urgent', created_at: '2026-07-22T12:00:00.000Z' }),
      intake({ id: 'c', urgency: 'high', created_at: '2026-07-21T12:00:00.000Z' }),
      intake({ id: 'd', urgency: 'urgent', created_at: '2026-07-19T12:00:00.000Z' }),
    ];

    const order = buildDecisionQueue({ intakes, inquiries, recommendations: [], profiles }, NOW).map(
      (item) => item.intakeId,
    );

    // urgent (older first): d, b -> then high: c -> then standard: a
    expect(order).toEqual(['d', 'b', 'c', 'a']);
  });

  it('treats a missing urgency as standard and a missing inquiry gracefully', () => {
    const [item] = buildDecisionQueue(
      {
        intakes: [intake({ urgency: null, inquiry_id: null })],
        inquiries,
        recommendations: [],
        profiles,
      },
      NOW,
    );
    expect(item.urgency).toBe('standard');
    expect(item.clientName).toBe('Prospective client');
    expect(item.recommendationStatus).toBeNull();
  });

  it('uses the latest recommendation when several exist', () => {
    const recs: DecisionQueueSourceRecommendation[] = [
      { intake_id: 'intake-1', author_id: 'dan', status: 'returned', updated_at: '2026-07-21T12:00:00.000Z' },
      { intake_id: 'intake-1', author_id: 'dan', status: 'ready_for_review', updated_at: '2026-07-22T18:00:00.000Z' },
    ];
    const [item] = buildDecisionQueue(
      { intakes: [intake({})], inquiries, recommendations: recs, profiles },
      NOW,
    );
    expect(item.recommendationStatus).toBe('ready_for_review');
  });

  it('formats waiting durations in plain language', () => {
    expect(formatWaited(0)).toBe('just now');
    expect(formatWaited(60_000)).toBe('1 minute');
    expect(formatWaited(3 * 60_000)).toBe('3 minutes');
    expect(formatWaited(60 * 60_000)).toBe('1 hour');
    expect(formatWaited(26 * 60 * 60_000)).toBe('1 day');
    expect(formatWaited(72 * 60 * 60_000)).toBe('3 days');
  });
});
