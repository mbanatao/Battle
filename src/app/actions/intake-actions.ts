'use server';

import { createClient } from '@/lib/supabase/server';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';

const ConvertInquirySchema = z.object({
  inquiryId: z.string().uuid(),
});

export async function convertInquiryToIntake(inquiryId: string) {
  try {
    const { inquiryId: parsedId } = ConvertInquirySchema.parse({ inquiryId });
    const supabase = createClient();
    
    // Get the authenticated user
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return { ok: false, code: 'UNAUTHENTICATED', message: 'Not authenticated', requestId: '' };
    }

    // Get the user's active firm
    const { data: membership, error: memError } = await supabase
      .from('firm_memberships')
      .select('firm_id')
      .eq('user_id', user.id)
      .eq('status', 'active')
      .single();

    if (memError || !membership) {
      return { ok: false, code: 'FORBIDDEN', message: 'No active firm membership', requestId: '' };
    }

    // Call the postgres function to safely convert
    const { data, error } = await supabase.rpc('convert_inquiry_to_intake', {
      p_firm_id: membership.firm_id,
      p_inquiry_id: parsedId,
      p_actor_user_id: user.id
    });

    if (error) {
      console.error('Error converting inquiry to intake:', error);
      return { ok: false, code: 'INTERNAL_ERROR', message: error.message, requestId: '' };
    }

    revalidatePath('/quick-desk');
    revalidatePath('/intakes');
    
    return { ok: true, intakeId: data };
  } catch (err: any) {
    return { ok: false, code: 'VALIDATION_FAILED', message: err.message, requestId: '' };
  }
}

const AddPartySchema = z.object({
  intakeId: z.string().uuid(),
  contactName: z.string().min(2),
  role: z.string().min(2),
  isAdverse: z.boolean()
});

export async function addIntakeParty(data: z.infer<typeof AddPartySchema>) {
  try {
    const { intakeId, contactName, role, isAdverse } = AddPartySchema.parse(data);
    const supabase = createClient();
    
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { ok: false, message: 'Not authenticated' };

    const { data: membership } = await supabase
      .from('firm_memberships')
      .select('firm_id')
      .eq('user_id', user.id)
      .eq('status', 'active')
      .single();

    if (!membership) return { ok: false, message: 'No firm membership' };

    // In a real implementation we would search for existing contact or create one.
    // For this slice, we will simply create a new contact.
    const { data: contact, error: contactError } = await supabase
      .from('contacts')
      .insert({
        firm_id: membership.firm_id,
        contact_type: 'person',
        display_name: contactName,
        created_by: user.id
      })
      .select('id')
      .single();

    if (contactError || !contact) throw contactError || new Error('Failed to create contact');

    const { error: partyError } = await supabase
      .from('intake_parties')
      .insert({
        firm_id: membership.firm_id,
        intake_id: intakeId,
        contact_id: contact.id,
        proposed_role: role,
        is_adverse: isAdverse,
        created_by: user.id
      });

    if (partyError) throw partyError;

    revalidatePath(`/dashboard/intakes/${intakeId}`);
    return { ok: true };
  } catch (err: any) {
    return { ok: false, message: err.message || 'Failed to add party' };
  }
}

const AddReferralSchema = z.object({
  intakeId: z.string().uuid(),
  channel: z.string().min(2),
  provenance: z.string().optional()
});

export async function setReferralAttribution(data: z.infer<typeof AddReferralSchema>) {
  try {
    const { intakeId, channel, provenance } = AddReferralSchema.parse(data);
    const supabase = createClient();
    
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
        created_by: user.id
      });

    if (error) throw error;

    revalidatePath(`/dashboard/intakes/${intakeId}`);
    return { ok: true };
  } catch (err: any) {
    return { ok: false, message: err.message || 'Failed to add referral' };
  }
}

export async function submitConflictReview(intakeId: string) {
  try {
    z.string().uuid().parse(intakeId);
    const supabase = createClient();
    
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
  } catch (err: any) {
    return { ok: false, message: err.message || 'Failed to submit' };
  }
}
