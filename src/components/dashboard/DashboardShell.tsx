import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';
import {
  BarChart3,
  BookOpen,
  BriefcaseBusiness,
  CalendarDays,
  ClipboardCheck,
  ContactRound,
  FileText,
  FolderSearch,
  Home,
  Inbox,
  KeyRound,
  ListChecks,
  MessageSquareLock,
  MessageSquareText,
  PhoneCall,
  Printer,
  ScanLine,
  Settings,
  ShieldCheck,
  UserRoundPlus,
  UsersRound,
} from 'lucide-react';
import type { FirmContext } from '@/types/domain';
import { BrandMark } from '@/components/brand/BrandMark';
import {
  getWorkspacePresentation,
  type WorkspaceActionIcon,
} from '@/lib/dashboard/workspace';
import {
  filterWorkspaceActions,
  resolvePresentationMode,
} from '@/lib/pilot/capability-registry';
import { cn } from '@/lib/utils';
import { LogoutButton } from './LogoutButton';

const navIcons: Record<WorkspaceActionIcon, LucideIcon> = {
  today: CalendarDays,
  cases: BriefcaseBusiness,
  hearings: CalendarDays,
  review: ClipboardCheck,
  print: Printer,
  report: BarChart3,
  recommendations: FileText,
  relationships: ContactRound,
  knowledge: BookOpen,
  new_client: UserRoundPlus,
  scan: ScanLine,
  schedule: CalendarDays,
  calls: PhoneCall,
  folder: FolderSearch,
  inquiries: Inbox,
  contacts: ContactRound,
  tasks: ListChecks,
  documents: FileText,
};

const administrationItems = [
  { href: '/dashboard/settings/team', label: 'Attorneys & Staff', icon: UsersRound },
  { href: '/dashboard/content', label: 'Website Content', icon: MessageSquareText },
  { href: '/dashboard/security', label: 'Security', icon: ShieldCheck },
  { href: '/dashboard/settings', label: 'Settings', icon: Settings },
];

const secretaryLiveRoutes: Record<string, string> = {
  scan: '/dashboard/scan',
  find_folder: '/dashboard/folders',
};

export function DashboardShell({ context, children }: { context: FirmContext; children: React.ReactNode }) {
  const presentation = getWorkspacePresentation(context);
  // Firm-facing pilot mode removes planned/dead navigation entirely. Roadmap
  // mode (admin + server flag) keeps it so delivery stays trackable.
  const presentationMode = resolvePresentationMode({ role: context.membership.role });
  const visibleActions = filterWorkspaceActions(presentation.actions, presentationMode);
  const canSeeAdministration = ['firm_admin', 'managing_partner'].includes(context.membership.role);
  const canSeeClientPortal = [
    'firm_admin',
    'managing_partner',
    'partner',
    'associate',
    'paralegal',
    'legal_secretary',
  ].includes(context.membership.role);
  const canSeeMessenger = [
    'firm_admin',
    'managing_partner',
    'partner',
    'associate',
    'paralegal',
    'legal_secretary',
  ].includes(context.membership.role);
  const homeLabel =
    presentation.kind === 'executive_command_center'
      ? 'Today'
      : presentation.kind === 'dan_desk'
        ? "Dan's Desk"
        : presentation.kind === 'secretary_quick_desk'
          ? 'Quick Desk'
          : 'Overview';

  return (
    <div className="dark min-h-screen bg-background text-foreground lg:grid lg:grid-cols-[270px_1fr]">
      <aside className="border-b border-border bg-card lg:min-h-screen lg:border-b-0 lg:border-r">
        <div className="flex min-h-20 items-center justify-between border-b border-border px-5 lg:block lg:py-5">
          <BrandMark compact href="/dashboard" className="text-foreground" />
          <div className="lg:mt-5">
            <LogoutButton />
          </div>
        </div>
        <nav
          className="flex gap-2 overflow-x-auto p-3 lg:block lg:space-y-1 lg:p-4"
          aria-label={`${presentation.label} navigation`}
        >
          <Link
            href="/dashboard"
            className="flex shrink-0 items-center gap-3 rounded-md bg-accent px-3 py-3 text-sm font-semibold text-foreground"
          >
            <Home className="h-5 w-5" aria-hidden="true" />
            {homeLabel}
          </Link>
          {visibleActions
            .filter((action) => action.key !== 'today')
            .map((action) => {
              const secretaryHref = presentation.kind === 'secretary_quick_desk'
                ? secretaryLiveRoutes[action.key]
                : undefined;
              const href = secretaryHref ?? action.href;
              const availability = secretaryHref ? 'available' : action.availability;
              const Icon = navIcons[action.icon];

              if (availability === 'next_slice' || !href) {
                return (
                  <div
                    key={action.key}
                    className="flex shrink-0 items-center gap-3 rounded-md px-3 py-3 text-sm text-muted-foreground/70 lg:w-full"
                    aria-disabled="true"
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                    <span>{action.label}</span>
                    <span className="ml-auto text-[10px] font-semibold uppercase tracking-wide text-primary/80">
                      Next
                    </span>
                  </div>
                );
              }

              return (
                <Link
                  key={action.key}
                  href={href}
                  className="flex shrink-0 items-center gap-3 rounded-md px-3 py-3 text-sm text-muted-foreground transition hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:w-full"
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  {action.label}
                </Link>
              );
            })}
          {canSeeMessenger ? (
            <Link
              href="/dashboard/messenger"
              className="flex shrink-0 items-center gap-3 rounded-md px-3 py-3 text-sm text-muted-foreground transition hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:w-full"
            >
              <MessageSquareText className="h-5 w-5" aria-hidden="true" />
              Messenger
            </Link>
          ) : null}
          <Link
            href="/dashboard/guide"
            className="flex shrink-0 items-center gap-3 rounded-md px-3 py-3 text-sm text-muted-foreground transition hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:w-full"
          >
            <BookOpen className="h-5 w-5" aria-hidden="true" />
            Role Guide
          </Link>
          {canSeeClientPortal ? (
            <Link
              href="/dashboard/client-portal"
              className="flex shrink-0 items-center gap-3 rounded-md px-3 py-3 text-sm text-muted-foreground transition hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:w-full"
            >
              <MessageSquareLock className="h-5 w-5" aria-hidden="true" />
              Client Portal
            </Link>
          ) : null}
          <Link
            href="/dashboard/account/security"
            className="flex shrink-0 items-center gap-3 rounded-md px-3 py-3 text-sm text-muted-foreground transition hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:w-full"
          >
            <KeyRound className="h-5 w-5" aria-hidden="true" />
            Account Security
          </Link>
          {canSeeAdministration ? (
            <div className="contents lg:mt-4 lg:block lg:border-t lg:border-border lg:pt-4">
              {administrationItems.map(({ href, label, icon: Icon }) => (
                <Link
                  key={href}
                  href={href}
                  className={cn(
                    'flex shrink-0 items-center gap-3 rounded-md px-3 py-3 text-sm text-muted-foreground transition',
                    'hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:w-full',
                  )}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  {label}
                </Link>
              ))}
            </div>
          ) : null}
        </nav>
      </aside>
      <div className="min-w-0">
        <header className="border-b border-border bg-card/80 px-5 py-4 backdrop-blur md:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-base font-semibold">{presentation.label}</p>
              <p className="mt-1 text-sm text-muted-foreground">{presentation.internalTitle}</p>
            </div>
            <div className="text-right">
              <p className="text-sm font-medium">{context.profile.display_name ?? 'Office user'}</p>
              <p className="mt-1 text-xs text-muted-foreground">{context.firm.name}</p>
            </div>
          </div>
        </header>
        <main className="p-5 md:p-8">{children}</main>
      </div>
    </div>
  );
}
