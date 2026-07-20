export type MembershipRole =
  | 'firm_admin'
  | 'managing_partner'
  | 'partner'
  | 'associate'
  | 'paralegal'
  | 'legal_secretary'
  | 'billing'
  | 'external_collaborator';

export type WorkspaceProfile =
  | 'role_default'
  | 'executive_command_center'
  | 'dan_desk'
  | 'secretary_quick_desk';

export interface UserProfile {
  id: string;
  display_name: string | null;
}

export interface Firm {
  id: string;
  name: string;
  slug: string;
  status: 'active' | 'suspended';
}

export interface FirmMembership {
  id: string;
  firm_id: string;
  user_id: string;
  role: MembershipRole;
  workspace_profile: WorkspaceProfile;
  status: 'active' | 'invited' | 'disabled';
  created_at: string;
}

export interface FirmContext {
  userId: string;
  userEmail: string | null;
  profile: UserProfile;
  firm: Firm;
  membership: FirmMembership;
}

export interface InquiryRow {
  id: string;
  firm_id: string;
  public_reference: string;
  full_name: string;
  email: string;
  phone: string | null;
  preferred_contact: 'email' | 'phone';
  subject: string;
  message: string;
  consent_version: string;
  status: 'new' | 'reviewing' | 'conflict_check' | 'accepted' | 'declined' | 'closed';
  created_at: string;
}

export type IntakeStatus =
  | 'new'
  | 'triage'
  | 'awaiting_information'
  | 'ready_for_conflict_check'
  | 'conflict_review'
  | 'cleared'
  | 'conditional'
  | 'conflicted'
  | 'deferred'
  | 'engagement_pending'
  | 'approved'
  | 'converted'
  | 'declined'
  | 'closed';

export type IntakeUrgency = 'routine' | 'time_sensitive' | 'urgent';

export interface IntakeRow {
  id: string;
  firm_id: string;
  source_inquiry_id: string;
  intake_reference: string;
  prospective_client_contact_id: string;
  summary: string;
  jurisdiction: string;
  urgency: IntakeUrgency;
  status: IntakeStatus;
  owner_user_id: string;
  owner_display_name: string;
  missing_information: string[];
  source_channel: 'public_inquiry';
  row_version: number;
  created_at: string;
  updated_at: string;
}

export interface IntakePartyRow {
  id: string;
  firm_id: string;
  intake_id: string;
  contact_id: string;
  proposed_role: string;
  is_adverse: boolean;
  relationship_note: string | null;
  created_at: string;
}

export interface ConsultationRow {
  id: string;
  firm_id: string;
  full_name: string;
  email: string;
  phone: string | null;
  requested_date: string;
  requested_time_window: string;
  consultation_mode: 'office' | 'video' | 'phone';
  notes: string | null;
  status: 'requested' | 'confirmed' | 'completed' | 'cancelled' | 'declined';
  created_at: string;
}

export interface SiteContentRow {
  id: string;
  firm_id: string;
  content_key: string;
  title: string;
  body: string;
  status: 'draft' | 'published' | 'archived';
  updated_at: string;
}

export interface MatterRow {
  id: string;
  firm_id: string;
  matter_number: string;
  title: string;
  status: 'prospective' | 'open' | 'on_hold' | 'closed' | 'archived';
  practice_area: string | null;
  responsible_lawyer_id: string | null;
  opened_at: string | null;
  created_at: string;
}

export interface ContactRow {
  id: string;
  firm_id: string;
  contact_type: 'person' | 'organization';
  display_name: string;
  email: string | null;
  phone: string | null;
  created_at: string;
}

export interface TaskRow {
  id: string;
  firm_id: string;
  matter_id: string | null;
  title: string;
  status: 'open' | 'in_progress' | 'blocked' | 'completed' | 'cancelled';
  priority: 'low' | 'normal' | 'high' | 'urgent';
  due_at: string | null;
  assigned_to: string | null;
  created_at: string;
}
