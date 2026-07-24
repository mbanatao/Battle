import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  BriefcaseBusiness,
  CalendarDays,
  ClipboardCheck,
  ContactRound,
  FileText,
  FolderSearch,
  Inbox,
  ListChecks,
  PhoneCall,
  Printer,
  ScanLine,
  ShieldCheck,
  UserRoundPlus,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type {
  WorkspaceAction,
  WorkspaceActionIcon,
  WorkspacePresentation,
} from '@/lib/dashboard/workspace';
import {
  filterWorkspaceActions,
  type PresentationMode,
} from '@/lib/pilot/capability-registry';
import type { DecisionQueueItem } from '@/lib/dashboard/decision-queue';
import { DecisionQueue } from './DecisionQueue';

export interface HomeMetric {
  key: string;
  label: string;
  value: number | null;
  description: string;
}

const actionIcons: Record<WorkspaceActionIcon, LucideIcon> = {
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

export function RoleHome({
  presentation,
  metrics,
  hasDataError,
  mode = 'pilot',
  decisionQueue,
}: {
  presentation: WorkspacePresentation;
  metrics: HomeMetric[];
  hasDataError: boolean;
  mode?: PresentationMode;
  decisionQueue?: DecisionQueueItem[];
}) {
  // Firm-facing pilot mode never renders planned/dead ("Next slice") cards.
  // Roadmap mode keeps them so administrators can track delivery.
  const visibleActions = filterWorkspaceActions(presentation.actions, mode);
  return (
    <div
      className="mx-auto max-w-7xl"
      data-testid="role-home"
      data-workspace={presentation.kind}
    >
      <section className="relative overflow-hidden border border-border bg-card px-6 py-8 shadow-sm md:px-10 md:py-10">
        <div className="absolute inset-y-0 left-0 w-1.5 bg-primary" aria-hidden="true" />
        <div className="max-w-4xl">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-primary">
              {presentation.label}
            </p>
            <span className="text-sm text-muted-foreground">{presentation.internalTitle}</span>
          </div>
          <h1 className="mt-5 text-4xl font-semibold leading-tight md:text-5xl">
            {presentation.heading}
          </h1>
          <p className="mt-5 max-w-3xl text-lg leading-8 text-muted-foreground">
            {presentation.description}
          </p>
          {presentation.guardrail ? (
            <div className="mt-7 flex max-w-4xl gap-3 border-l-2 border-primary/70 bg-background/60 px-4 py-3 text-sm leading-6 text-muted-foreground">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
              <p>{presentation.guardrail}</p>
            </div>
          ) : null}
        </div>
      </section>

      {decisionQueue ? <DecisionQueue items={decisionQueue} /> : null}

      <section className="mt-8" id="today" aria-labelledby="today-heading">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">Today</p>
            <h2 id="today-heading" className="mt-2 text-3xl font-semibold">
              What needs attention
            </h2>
          </div>
          <p className="max-w-xl text-sm leading-6 text-muted-foreground">
            Counts come from the signed-in user&apos;s existing firm and matter permissions.
          </p>
        </div>

        {hasDataError ? (
          <div
            className="mt-5 border border-amber-500/40 bg-amber-500/10 px-5 py-4 text-sm leading-6 text-amber-100"
            role="status"
          >
            Some office totals could not be loaded. No access was widened. Please refresh or ask the
            office administrator for help.
          </div>
        ) : null}

        <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {metrics.map((metric) => (
            <article key={metric.key} className="border border-border bg-card p-5">
              <p className="text-base font-medium">{metric.label}</p>
              <p className="mt-4 text-4xl font-semibold tabular-nums">
                {metric.value === null ? '—' : metric.value}
              </p>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">{metric.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mt-10" aria-labelledby="actions-heading">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">Your desk</p>
          <h2 id="actions-heading" className="mt-2 text-3xl font-semibold">
            Choose one task
          </h2>
        </div>
        <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visibleActions.map((action) => (
            <ActionCard
              key={action.key}
              action={action}
              primary={action.key === presentation.primaryActionKey}
            />
          ))}
        </div>
      </section>
    </div>
  );
}

function ActionCard({ action, primary }: { action: WorkspaceAction; primary: boolean }) {
  const Icon = actionIcons[action.icon];
  const content = (
    <>
      <div className="flex items-start justify-between gap-4">
        <span
          className={cn(
            'grid h-12 w-12 shrink-0 place-items-center border',
            primary
              ? 'border-primary-foreground/25 bg-primary-foreground/10'
              : 'border-primary/30 bg-primary/10 text-primary',
          )}
        >
          <Icon className="h-6 w-6" aria-hidden="true" />
        </span>
        {action.availability === 'next_slice' ? (
          <span className="border border-border bg-background/60 px-2.5 py-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Next slice
          </span>
        ) : (
          <ArrowRight className="h-5 w-5" aria-hidden="true" />
        )}
      </div>
      <h3 className="mt-6 font-sans text-xl font-semibold">{action.label}</h3>
      <p
        className={cn(
          'mt-3 text-sm leading-6',
          primary ? 'text-primary-foreground/75' : 'text-muted-foreground',
        )}
      >
        {action.description}
      </p>
    </>
  );

  if (action.availability === 'available' && action.href) {
    return (
      <Link
        href={action.href}
        className={cn(
          'min-h-52 border p-6 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
          primary
            ? 'border-primary bg-primary text-primary-foreground hover:bg-primary/90'
            : 'border-border bg-card hover:border-primary/60 hover:bg-accent/30',
        )}
      >
        {content}
      </Link>
    );
  }

  return (
    <article
      className="min-h-52 border border-dashed border-border bg-card/45 p-6"
      data-availability="next_slice"
    >
      {content}
    </article>
  );
}
