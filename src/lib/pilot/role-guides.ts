import type { WorkspaceKind } from '@/lib/dashboard/workspace';

export type PilotGuideKind = WorkspaceKind | 'client_portal';

export interface PilotGuideStep {
  title: string;
  detail: string;
  proof: string;
}

export interface PilotStopRule {
  trigger: string;
  action: string;
}

export interface PilotObservationTask {
  task: string;
  success: string;
}

export interface PilotRoleGuide {
  kind: PilotGuideKind;
  label: string;
  audience: string;
  purpose: string;
  authority: string;
  steps: PilotGuideStep[];
  stopRules: PilotStopRule[];
  observationTasks: PilotObservationTask[];
}

const executiveGuide: PilotRoleGuide = {
  kind: 'executive_command_center',
  label: 'Atty. Batalla Pilot Guide',
  audience: 'Managing lawyer / final legal decision-maker',
  purpose:
    'Use the Executive Command Center to make and evidence decisions without losing the preparer, recommendation or next owner.',
  authority:
    'You may record the final legal decision within your authorized role. Dan’s recommendation remains separately attributed and never becomes the final decision by itself.',
  steps: [
    {
      title: 'Start with Today',
      detail: 'Review pending decisions, waiting inquiries, open matters and urgent work before opening individual records.',
      proof: 'You can state which item needs your decision and who owns the next action.',
    },
    {
      title: 'Review the recommendation and source record',
      detail: 'Open the intake or matter and read the attributed recommendation, conflict evidence and relevant notes before deciding.',
      proof: 'The recommendation author remains visible and the lawyer decision field is still separate.',
    },
    {
      title: 'Record the lawyer decision',
      detail: 'Choose the permitted decision, add a clear reason and confirm the resulting intake or consultation state.',
      proof: 'The decision history shows your identity, decision, reason and timestamp.',
    },
    {
      title: 'Confirm the next owner',
      detail: 'Check the task, consultation, client-portal or matter record that must move next.',
      proof: 'A named person or office queue owns the next action.',
    },
  ],
  stopRules: [
    {
      trigger: 'The recommendation is missing, unattributed or inconsistent with the visible evidence.',
      action: 'Stop the decision and return the item for clarification. Do not repair authorship by rewriting another person’s recommendation.',
    },
    {
      trigger: 'A client, matter or document appears outside your expected firm or matter access.',
      action: 'Stop, sign out and report the access concern before opening or changing anything else.',
    },
    {
      trigger: 'A real client document is still quarantined or the malware result is not verified clean.',
      action: 'Do not download, share or treat the file as cleared.',
    },
  ],
  observationTasks: [
    {
      task: 'Find the synthetic pending decision and explain the recommendation versus final-decision boundary.',
      success: 'Completes without help and identifies the author of each action.',
    },
    {
      task: 'Open one urgent item and identify the next owner.',
      success: 'Names the correct person or queue without exposing unrelated matter data.',
    },
    {
      task: 'Explain what cannot yet be done with a quarantined document.',
      success: 'States that it cannot be downloaded or shared until a verified clean result exists.',
    },
  ],
};

const danGuide: PilotRoleGuide = {
  kind: 'dan_desk',
  label: 'Dan’s Desk Pilot Guide',
  audience: 'Associate / recommendation preparer',
  purpose:
    'Prepare clear, attributed recommendations and complete assigned matter work without exercising the managing lawyer’s final authority.',
  authority:
    'You may investigate, draft and recommend within assigned matters. You may not record Atty. Batalla’s final legal decision or widen your own matter access.',
  steps: [
    {
      title: 'Open Reviews for Me',
      detail: 'Start with work assigned directly to you and confirm the matter number before reading or drafting.',
      proof: 'The item belongs to an authorized matter and shows you as the assignee or contributor.',
    },
    {
      title: 'Review the available evidence',
      detail: 'Check parties, possible matches, source notes and the current intake state before writing a recommendation.',
      proof: 'Your recommendation cites the visible reason for the proposed action.',
    },
    {
      title: 'Submit an attributed recommendation',
      detail: 'Use your own account, write the recommendation and move it to lawyer review without entering the final decision.',
      proof: 'The record shows your identity and a separate pending lawyer-decision area.',
    },
    {
      title: 'Follow assigned work',
      detail: 'Open My Cases or Tasks and update only the work you are permitted to contribute to.',
      proof: 'The next reviewer or decision-maker is visible after your work is submitted.',
    },
  ],
  stopRules: [
    {
      trigger: 'The matter is not assigned or shared with you.',
      action: 'Stop and request access through the office. Do not use another account or a copied link.',
    },
    {
      trigger: 'The interface appears to let you record the managing lawyer’s final decision.',
      action: 'Do not proceed. Capture the screen and report it as an authorization defect.',
    },
    {
      trigger: 'A recommendation would rely on information not preserved in the matter record.',
      action: 'Add or request the missing source record before recommending.',
    },
  ],
  observationTasks: [
    {
      task: 'Open an assigned review and identify why it is visible to Dan.',
      success: 'Explains the assignment or matter-membership basis.',
    },
    {
      task: 'Prepare a synthetic recommendation and send it for lawyer review.',
      success: 'Recommendation is attributed to Dan and no final decision is recorded.',
    },
    {
      task: 'Try to locate an unrelated internal matter.',
      success: 'The matter does not appear and no wider data is disclosed.',
    },
  ],
};

const secretaryGuide: PilotRoleGuide = {
  kind: 'secretary_quick_desk',
  label: 'Secretary Quick Desk Pilot Guide',
  audience: 'Legal secretary / paper-first office operator',
  purpose:
    'Complete one guided clerical routine at a time: first contact, scheduling, recording calls, finding a paper folder, or scanning and filing a document.',
  authority:
    'You may perform permitted clerical actions on accessible office records and matters. You do not make conflict-clearance or final legal decisions and you do not use Dan’s professional workspace.',
  steps: [
    {
      title: 'Choose the physical task first',
      detail: 'Identify whether you are handling a new client, appointment, incoming call, paper-folder lookup or incoming document before opening a screen.',
      proof: 'Only one matching Quick Desk routine is open.',
    },
    {
      title: 'Confirm identity and reference',
      detail: 'Read the caller name, inquiry reference, matter number or paper-folder label and match it to the correct office record before saving.',
      proof: 'The visible caller, matter or intake identity matches the source at the desk.',
    },
    {
      title: 'Use Calls for messages and callbacks',
      detail: 'Record the caller’s name, number, message and urgency. When someone must call back, name the responsible person and due time.',
      proof: 'The call appears once in the open queue with a clear callback owner and deadline.',
    },
    {
      title: 'Use Find Folder for custody',
      detail: 'Check the approved cabinet, current holder and expected return before moving a paper file. Record every checkout, return or relocation.',
      proof: 'Current state and movement history update together.',
    },
    {
      title: 'Use Scan and File for documents',
      detail: 'Preview the file, choose classification, confirm the paper folder and review any exact-duplicate warning before upload.',
      proof: 'The file is recorded once and clearly marked quarantined pending malware scanning.',
    },
    {
      title: 'Hand off legal decisions',
      detail: 'Route conflict, engagement and legal judgment questions to Dan or Atty. Batalla instead of deciding them at the desk.',
      proof: 'The record remains in the correct review state with a named owner.',
    },
  ],
  stopRules: [
    {
      trigger: 'A caller asks for urgent legal advice, a legal conclusion or confirmation that the firm has accepted the case.',
      action: 'Do not answer or promise. Record the message and hand it to the authorized lawyer immediately.',
    },
    {
      trigger: 'The paper-folder label and digital matter number do not match.',
      action: 'Stop. Do not scan, move or rename the file until the mismatch is resolved.',
    },
    {
      trigger: 'An identical-file warning appears.',
      action: 'Open or ask about the existing record. Continue only when another recorded copy is intentionally required.',
    },
    {
      trigger: 'The file says quarantined, pending, infected or error.',
      action: 'Do not download, email, print or share the digital file.',
    },
    {
      trigger: 'The requested action asks for a legal conclusion or final conflict decision.',
      action: 'Stop and assign or escalate it to the lawyer workflow.',
    },
  ],
  observationTasks: [
    {
      task: 'Record a synthetic incoming call that needs a callback.',
      success: 'Captures the caller, message, urgency, named callback owner and due time without making a legal promise.',
    },
    {
      task: 'Mark the synthetic callback completed.',
      success: 'The call leaves the open queue and remains visible as read-only history with an attributed event.',
    },
    {
      task: 'Find the synthetic paper folder and state its approved location.',
      success: 'Finds it without help and reads the correct cabinet, drawer and holder state.',
    },
    {
      task: 'Record a synthetic checkout and return.',
      success: 'Holder, return time, location and movement history remain consistent.',
    },
    {
      task: 'Scan a synthetic text or PDF file into the pilot matter.',
      success: 'Confirms the matter, previews the file, finishes once and explains quarantine.',
    },
    {
      task: 'Encounter or explain an exact-duplicate warning.',
      success: 'Stops to review the existing document rather than blindly creating another copy.',
    },
  ],
};

const standardGuide: PilotRoleGuide = {
  kind: 'standard',
  label: 'Office Workspace Pilot Guide',
  audience: 'Authorized office user',
  purpose:
    'Use only the inquiries, matters, contacts, tasks and documents exposed by the signed-in role and matter assignments.',
  authority:
    'Workspace presentation is not authorization. Every action remains limited by firm membership, matter access and database policy.',
  steps: [
    {
      title: 'Confirm your account and role',
      detail: 'Check the workspace heading and verify you are using your own office login.',
      proof: 'The displayed account and expected office role match.',
    },
    {
      title: 'Open one assigned item',
      detail: 'Use Matters or Tasks and confirm the record is within your assigned work.',
      proof: 'You can explain why the record is visible.',
    },
    {
      title: 'Complete only the permitted action',
      detail: 'Avoid changing legal decisions, memberships or portal access unless your role expressly allows it.',
      proof: 'The action is attributed and the next owner remains clear.',
    },
  ],
  stopRules: [
    {
      trigger: 'A record appears unrelated to your assignments.',
      action: 'Stop and report the access concern before reading further.',
    },
    {
      trigger: 'The workflow asks for authority outside your role.',
      action: 'Hand the item to the appropriate authorized person.',
    },
  ],
  observationTasks: [
    {
      task: 'Open one assigned matter and one assigned task.',
      success: 'Both are expected and no unrelated records appear.',
    },
    {
      task: 'Explain the difference between the workspace label and actual authorization.',
      success: 'States that firm role, matter access and RLS control access.',
    },
  ],
};

const clientGuide: PilotRoleGuide = {
  kind: 'client_portal',
  label: 'Client Portal Pilot Guide',
  audience: 'Verified client with an active matter grant',
  purpose:
    'Read the limited matter summary and exchange secure non-emergency messages with the office.',
  authority:
    'The portal shows only matters explicitly granted to your verified email. Internal notes, tasks, evidence, billing records and unshared documents remain hidden.',
  steps: [
    {
      title: 'Use the client portal login',
      detail: 'Sign in through the portal address using your own verified email and password or secure link.',
      proof: 'The page heading says My matters rather than an internal office workspace.',
    },
    {
      title: 'Confirm the matter card',
      detail: 'Check the matter number and title before reading or sending a message.',
      proof: 'Only the matter or matters explicitly granted to the client appear.',
    },
    {
      title: 'Send a non-emergency message',
      detail: 'Use the secure message form for ordinary questions and updates.',
      proof: 'The message appears in the correct matter thread as sent by You.',
    },
    {
      title: 'Use direct office contact for urgent deadlines',
      detail: 'Do not rely on portal messages for emergencies or time-sensitive legal deadlines.',
      proof: 'The client can repeat the emergency-contact rule.',
    },
  ],
  stopRules: [
    {
      trigger: 'A matter appears that the client does not recognize.',
      action: 'Stop using the portal, sign out and contact the office immediately.',
    },
    {
      trigger: 'The issue is urgent or deadline-sensitive.',
      action: 'Contact the office directly instead of waiting for a portal reply.',
    },
    {
      trigger: 'The portal appears to expose internal notes, tasks or another client’s information.',
      action: 'Do not continue reading. Sign out and report it to the office.',
    },
  ],
  observationTasks: [
    {
      task: 'Sign in and identify the one synthetic matter.',
      success: 'Only the granted matter appears.',
    },
    {
      task: 'Send a synthetic non-emergency message.',
      success: 'Message appears in the correct thread and no office-only data is visible.',
    },
    {
      task: 'Attempt to open the internal dashboard address.',
      success: 'Access is denied or redirected to the firm-access pending page.',
    },
  ],
};

const guides: Record<PilotGuideKind, PilotRoleGuide> = {
  executive_command_center: executiveGuide,
  dan_desk: danGuide,
  secretary_quick_desk: secretaryGuide,
  standard: standardGuide,
  client_portal: clientGuide,
};

export function getPilotRoleGuide(kind: PilotGuideKind): PilotRoleGuide {
  return guides[kind];
}
