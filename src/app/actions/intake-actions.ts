'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}

const ConvertInquirySchema = z.object({
  inquiryId: z.string().uuid(),
});

export async function convertInquiryToIntake(inquiryId: string) {
  try {
    const { inquiryId: parsedId } = ConvertInquirySchema.parse({ inquiryId });
    const supabase = await createClient();

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return { ok: false, code: 'UNAUTHENTICATED', message: 'Not authenticated', requestId: '' };
    }

    const { data: membership, error: membershipError } = await supabase
      .from('firm_memberships')
      .select('firm_id')
      .eq('user_id', user.id)
      .eq('status', 'active')
      .single();

    if (membershipError || !membership) {
      return { ok: false, code: 'FORBIDDEN', message: 'No active firm membership', requestId: '' };
    }

    const { data, error } = await supabase.rpc('convert_inquiry_to_intake', {
      p_firm_id: membership.firm_id,
      p_inquiry_id: parsedId,
      p_actor_user_id: user.id,
    });

    if (error) {
      console.error('Error converting inquiry to intake:', error);
      return { ok: false, code: 'INTERNAL_ERROR', message: error.message, requestId: '' };
    }

    revalidatePath('/quick-desk');
    revalidatePath('/intakes');

    return { ok: true, intakeId: data };
  } catch (error: unknown) {
    return {
      ok: false,
      code: 'VALIDATION_FAILED',
      message: errorMessage(error, 'Invalid inquiry conversion request'),
      requestId: '',
    };
  }
}

const AddPartySchema = z.object({
  intakeId: z.string().uuid(),
  contactName: z.string().trim().min(2),
  role: z.string().trim().min(2),
  isAdverse: z.boolean(),
  phone: z.string().trim().max(40).optional(),
  email: z.string().trim().max(254).optional(),
  // When set, the secretary deliberately reused an existing firm contact rather
  // than creating a duplicate.
  existingContactId: z.string().uuid().optional(),
});

const FindDuplicatesSchema = z.object({
  name: z.string().trim().min(1),
  phone: z.string().trim().max(40).optional(),
  email: z.string().trim().max(254).optional(),
});

export async function findContactDuplicates(data: z.infer<typeof FindDuplicatesSchema>) {
  try {
    const { name, phone, email } = FindDuplicatesSchema.parse(data);
    const supabase = await createClient();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { ok: false as const, message: 'Not authenticated', candidates: [] };

    const { data: membership } = await supabase
      .from('firm_memberships')
      .select('firm_id')
      .eq('user_id', user.id)
      .eq('status', 'active')
      .single();

    if (!membership) return { ok: false as const, message: 'No firm membership', candidates: [] };

    const { data: candidates, error } = await supabase.rpc('search_contact_duplicates', {
      p_firm_id: membership.firm_id,
      p_name: name,
      p_phone: phone ?? null,
      p_email: email ?? null,
    });

    if (error) {
      return { ok: false as const, message: 'The duplicate check could not run.', candidates: [] };
    }

    return { ok: true as const, candidates: (candidates ?? []) as unknown[] };
  } catch (error: unknown) {
    return { ok: false as const, message: errorMessage(error, 'The duplicate check could not run.'), candidates: [] };
  }
}

export async function addIntakeParty(data: z.infer<typeof AddPartySchema>) {
  try {
    const { intakeId, contactName, role, isAdverse, phone, email, existingContactId } = AddPartySchema.parse(data);
    const supabase = await createClient();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { ok: false, message: 'Not authenticated' };

    const { data: membership } = await supabase
      .from('firm_memberships')
      .select('firm_id')
      .eq('user_id', user.id)
      .eq('status', 'active')
      .single();

    if (!membership) return { ok: false, message: 'No firm membership' };

    let contactId = existingContactId ?? null;

    if (contactId) {
      // Reuse must stay within the firm; RLS also enforces this.
      const { data: existing } = await supabase
        .from('contacts')
        .select('id')
        .eq('id', contactId)
        .eq('firm_id', membership.firm_id)
        .maybeSingle();
      if (!existing) {
        return { ok: false, message: 'That existing contact could not be found in your office.' };
      }
    } else {
      const { data: contact, error: contactError } = await supabase
        .from('contacts')
        .insert({
          firm_id: membership.firm_id,
          contact_type: 'person',
          display_name: contactName,
          email: email || null,
          phone: phone || null,
          created_by: user.id,
        })
        .select('id')
        .single();

      if (contactError || !contact) {
        throw contactError ?? new Error('Failed to create contact');
      }
      contactId = contact.id;
    }

    const { error: partyError } = await supabase
      .from('intake_parties')
      .insert({
        firm_id: membership.firm_id,
        intake_id: intakeId,
        contact_id: contactId,
        proposed_role: role,
        is_adverse: isAdverse,
        created_by: user.id,
      });

    if (partyError) throw partyError;

    revalidatePath(`/dashboard/intakes/${intakeId}`);
    return { ok: true };
  } catch (error: unknown) {
    return { ok: false, message: errorMessage(error, 'Failed to add party') };
  }
}

const AddReferralSchema = z.object({
  intakeId: z.string().uuid(),
  channel: z.string().min(2),
  provenance: z.string().optional(),
});

export async function setReferralAttribution(data: z.infer<typeof AddReferralSchema>) {
  try {
    const { intakeId, channel, provenance } = AddReferralSchema.parse(data);
    const supabase = await createClient();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { ok: false, message: 'Not authenticated' };

    const { data: membership } = await supabase
      .from('firm_memberships')
      .select('firm_id')
      .eq('user_id', user.id)
      .eq('status', 'active')
      .single();

    if (!membership) return { ok: false, message: 'No firm membership' };

    const { error } = await supabase
      .from('referral_attributions')
      .insert({
        firm_id: membership.firm_id,
        intake_id: intakeId,
        channel,
        provenance,
        created_by: user.id,
      });

    if (error) throw error;

    revalidatePath(`/dashboard/intakes/${intakeId}`);
    return { ok: true };
  } catch (error: unknown) {
    return { ok: false, message: errorMessage(error, 'Failed to add referral') };
  }
}

export async function submitConflictReview(intakeId: string) {
  try {
    z.string().uuid().parse(intakeId);
    const supabase = await createClient();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { ok: false, message: 'Not authenticated' };

    const { data: membership } = await supabase
      .from('firm_memberships')
      .select('firm_id')
      .eq('user_id', user.id)
      .eq('status', 'active')
      .single();

    if (!membership) return { ok: false, message: 'No firm membership' };

    const { error } = await supabase
      .from('intakes')
      .update({ status: 'conflict_review', updated_at: new Date().toISOString() })
      .eq('id', intakeId)
      .eq('firm_id', membership.firm_id)
      .eq('status', 'pending');

    if (error) throw error;

    revalidatePath(`/dashboard/intakes/${intakeId}`);
    return { ok: true };
  } catch (error: unknown) {
    return { ok: false, message: errorMessage(error, 'Failed to submit') };
  }
}
