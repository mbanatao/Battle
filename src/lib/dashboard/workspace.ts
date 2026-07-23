import type { FirmContext, MembershipRole, WorkspaceProfile } from '@/types/domain';

export type WorkspaceKind =
  | 'standard'
  | 'executive_command_center'
  | 'dan_desk'
  | 'secretary_quick_desk';

export type WorkspaceActionIcon =
  | 'today'
  | 'cases'
  | 'hearings'
  | 'review'
  | 'print'
  | 'report'
  | 'recommendations'
  | 'relationships'
  | 'knowledge'
  | 'new_client'
  | 'scan'
  | 'schedule'
  | 'calls'
  | 'folder'
  | 'inquiries'
  | 'contacts'
  | 'tasks'
  | 'documents';

export interface WorkspaceAction {
  key: string;
  label: string;
  description: string;
  icon: WorkspaceActionIcon;
  href: string | null;
  availability: 'available' | 'next_slice';
}

export interface WorkspacePresentation {
  kind: WorkspaceKind;
  label: string;
  internalTitle: string;
  heading: string;
  description: string;
  guardrail: string | null;
  primaryActionKey: string;
  actions: WorkspaceAction[];
}

const executiveActions: WorkspaceAction[] = [
  {
    key: 'today',
    label: 'Today',
    description: 'See the decisions, waiting clients and urgent work that need attention now.',
    icon: 'today',
    href: '/dashboard#today',
    availability: 'available',
  },
  {
    key: 'cases',
    label: 'Cases',
    description: 'Open the cases you are authorized to review.',
    icon: 'cases',
    href: '/dashboard/matters',
    availability: 'available',
  },
  {
    key: 'hearings',
    label: 'Hearings',
    description: 'Review the hearing schedule and preparation packets.',
    icon: 'hearings',
    href: null,
    availability: 'next_slice',
  },
  {
    key: 'review',
    label: 'Review',
    description: 'See assigned work that is waiting for review.',
    icon: 'review',
    href: '/dashboard/tasks',
    availability: 'available',
  },
  {
    key: 'print',
    label: 'Print Center',
    description: 'Preview and print complete office packets.',
    icon: 'print',
    href: '/dashboard/print',
    availability: 'available',
  },
  {
    key: 'needs_review',
    label: 'Needs Review',
    description: 'Check items the office flagged as uncertain and record what was decided.',
    icon: 'review',
    href: '/dashboard/needs-review',
    availability: 'available',
  },
  {
    key: 'monthly_report',
    label: 'Monthly Report',
    description: 'Read a plain-language summary of office activity and follow-through.',
    icon: 'report',
    href: null,
    availability: 'next_slice',
  },
];

const danActions: WorkspaceAction[] = [
  {
    key: 'my_cases',
    label: 'My Cases',
    description: 'Open only the cases assigned to you or shared with you.',
    icon: 'cases',
    href: '/dashboard/matters',
    availability: 'available',
  },
  {
    key: 'reviews_for_me',
    label: 'Reviews for Me',
    description: 'See the review work assigned to you and the next action for each item.',
    icon: 'review',
    href: '/dashboard/tasks',
    availability: 'available',
  },
  {
    key: 'needs_review',
    label: 'Needs Review',
    description: 'Check office items flagged as uncertain and record the outcome.',
    icon: 'review',
    href: '/dashboard/needs-review',
    availability: 'available',
  },
  {
    key: 'my_recommendations',
    label: 'My Recommendations',
    description: 'Prepare and follow recommendations that remain separate from the lawyer decision.',
    icon: 'recommendations',
    href: null,
    availability: 'next_slice',
  },
  {
    key: 'relationships_referrals',
    label: 'Relationships & Referrals',
    description: 'Follow authorized introductions without exposing the wider private network.',
    icon: 'relationships',
    href: null,
    availability: 'next_slice',
  },
  {
    key: 'hearings',
    label: 'Hearings',
    description: 'Review upcoming hearings for your authorized cases.',
    icon: 'hearings',
    href: null,
    availability: 'next_slice',
  },
  {
    key: 'knowledge',
    label: 'Knowledge',
    description: 'Open approved office notes and practical case knowledge.',
    icon: 'knowledge',
    href: null,
    availability: 'next_slice',
  },
  {
    key: 'print_my_packet',
    label: 'Print My Packet',
    description: 'Preview your review packet with authorship and final authority shown separately.',
    icon: 'print',
    href: null,
    availability: 'next_slice',
  },
];

const secretaryActions: WorkspaceAction[] = [
  {
    key: 'new_client',
    label: 'New Client',
    description: 'Open the inquiry list and begin the guided first-contact routine.',
    icon: 'new_client',
    href: '/dashboard/inquiries',
    availability: 'available',
  },
  {
    key: 'scan',
    label: 'Scan',
    description: 'Preview pages and confirm the correct file before saving.',
    icon: 'scan',
    href: '/dashboard/scan',
    availability: 'available',
  },
  {
    key: 'schedule',
    label: 'Schedule',
    description: 'Open appointment requests and see what still needs confirmation.',
    icon: 'schedule',
    href: '/dashboard/consultations',
    availability: 'available',
  },
  {
    key: 'print',
    label: 'Print',
    description: 'Preview and print the checklist or packet needed at the desk.',
    icon: 'print',
    href: null,
    availability: 'next_slice',
  },
  {
    key: 'calls',
    label: 'Calls',
    description: 'Record and follow up office calls using a short guided form.',
    icon: 'calls',
    href: '/dashboard/calls',
    availability: 'available',
  },
  {
    key: 'find_folder',
    label: 'Find Folder',
    description: 'Find the approved physical-folder location and current holder.',
    icon: 'folder',
    href: '/dashboard/folders',
    availability: 'available',
  },
  {
    key: 'send_for_checking',
    label: 'Send for Checking',
    description: 'Not sure about something? Write it down and send it to the office queue to be checked.',
    icon: 'review',
    href: '/dashboard/needs-review',
    availability: 'available',
  },
];

const standardActions: WorkspaceAction[] = [
  {
    key: 'inquiries',
    label: 'Inquiries',
    description: 'Review new public inquiries within your firm.',
    icon: 'inquiries',
    href: '/dashboard/inquiries',
    availability: 'available',
  },
  {
    key: 'consultations',
    label: 'Consultations',
    description: 'Review consultation requests and their present status.',
    icon: 'schedule',
    href: '/dashboard/consultations',
    availability: 'available',
  },
  {
    key: 'matters',
    label: 'Matters',
    description: 'Open only the matters your role and assignments permit.',
    icon: 'cases',
    href: '/dashboard/matters',
    availability: 'available',
  },
  {
    key: 'contacts',
    label: 'Contacts',
    description: 'Find firm contacts available to your approved role.',
    icon: 'contacts',
    href: '/dashboard/contacts',
    availability: 'available',
  },
  {
    key: 'tasks',
    label: 'Tasks',
    description: 'See open work, due dates and assigned responsibility.',
    icon: 'tasks',
    href: '/dashboard/tasks',
    availability: 'available',
  },
  {
    key: 'documents',
    label: 'Documents',
    description: 'Open document records within your authorized matters.',
    icon: 'documents',
    href: '/dashboard/documents',
    availability: 'available',
  },
];

export function resolveWorkspaceKind(
  role: MembershipRole,
  configuredProfile: WorkspaceProfile,
): WorkspaceKind {
  if (
    configuredProfile === 'executive_command_center' &&
    ['firm_admin', 'managing_partner', 'partner'].includes(role)
  ) {
    return 'executive_command_center';
  }

  if (configuredProfile === 'dan_desk' && role === 'associate') {
    return 'dan_desk';
  }

  if (configuredProfile === 'secretary_quick_desk' && role === 'legal_secretary') {
    return 'secretary_quick_desk';
  }

  if (role === 'managing_partner') {
    return 'executive_command_center';
  }

  if (role === 'legal_secretary') {
    return 'secretary_quick_desk';
  }

  return 'standard';
}

export function getWorkspacePresentation(context: FirmContext): WorkspacePresentation {
  const kind = resolveWorkspaceKind(
    context.membership.role,
    context.membership.workspace_profile,
  );
  const displayName = context.profile.display_name || context.userEmail || 'Office colleague';

  if (kind === 'executive_command_center') {
    return {
      kind,
      label: 'Executive Command Center',
      internalTitle: 'Managing lawyer workspace',
      heading: `Good day, ${displayName}.`,
      description:
        'See what needs your decision, which clients are waiting and who owns the next action—on one page.',
      guardrail:
        'Only decisions within your authorized legal role belong here. Every recommendation keeps its preparer visible.',
      primaryActionKey: 'today',
      actions: executiveActions,
    };
  }

  if (kind === 'dan_desk') {
    return {
      kind,
      label: "Dan's Desk",
      internalTitle: 'Trusted Senior Associate',
      heading: `Good day, ${displayName}.`,
      description:
        'Your cases, reviews, recommendations and authorized professional follow-up are organized around the work that needs you.',
      guardrail:
        "Dan's Recommendation remains separate from Atty. Batalla's final legal decision. Recognition and relationships never expand access.",
      primaryActionKey: 'reviews_for_me',
      actions: danActions,
    };
  }

  if (kind === 'secretary_quick_desk') {
    return {
      kind,
      label: 'Secretary Quick Desk',
      internalTitle: 'Legal secretary workspace',
      heading: `${displayName}, what do you need to do?`,
      description:
        'Choose one office task. Each routine uses plain language, short steps and a review before anything important is saved.',
      guardrail:
        "This Quick Desk is separate from Dan's cases, recommendations and professional relationships.",
      primaryActionKey: 'new_client',
      actions: secretaryActions,
    };
  }

  return {
    kind,
    label: 'Office Workspace',
    internalTitle: formatRole(context.membership.role),
    heading: `Good day, ${displayName}.`,
    description: 'Open the firm work available to your role and assignments.',
    guardrail: 'Workspace labels never replace firm and matter authorization.',
    primaryActionKey: 'inquiries',
    actions: standardActions,
  };
}

export function formatRole(role: MembershipRole) {
  return role
    .split('_')
    .map((part) => `${part.charAt(0).toUpperCase()}${part.slice(1)}`)
    .join(' ');
}
