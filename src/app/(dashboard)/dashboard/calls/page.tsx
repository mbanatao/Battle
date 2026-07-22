import { EmptyPanel } from '@/components/dashboard/EmptyPanel';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { requireFirmContext } from '@/lib/auth/current-firm';
import { createClient } from '@/lib/supabase/server';
import {
  formatOfficeCallStatus,
  isOpenOfficeCall,
  type OfficeCallPriority,
  type OfficeCallStatus,
} from '@/lib/validation/office-call';
import { OfficeCallActions } from './OfficeCallActions';
import { RecordOfficeCallForm } from './RecordOfficeCallForm';

type OfficeCallRow = {
  id: string;
  caller_name: string;
  phone: string;
  email: string | null;
  subject: string;
  message: string;
  priority: OfficeCallPriority;
  status: OfficeCallStatus;
  callback_for: string | null;
  callback_due_at: string | null;
  received_at: string;
  created_at: string;
};

function CallCard({ call }: { call: OfficeCallRow }) {
  const overdue = call.status === 'callback_needed'
    && call.callback_due_at
    && new Date(call.callback_due_at).getTime() < Date.now();

  return (
    <article className="border border-border bg-card p-5 md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-lg font-semibold">{call.caller_name}</p>
            {call.priority === 'urgent' ? (
              <span className="border border-destructive/50 bg-destructive/10 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-destructive">
                Urgent
              </span>
            ) : null}
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            {call.phone}{call.email ? ` · ${call.email}` : ''}
          </p>
        </div>
        <div className="text-right">
          <span className="inline-flex border border-border bg-background px-2.5 py-1 text-xs font-semibold uppercase tracking-wide">
            {formatOfficeCallStatus(call.status)}
          </span>
          <p className="mt-2 text-xs text-muted-foreground">
            {new Date(call.received_at).toLocaleString()}
          </p>
        </div>
      </div>

      <div className="mt-5 border-l-2 border-primary pl-4">
        <h3 className="font-semibold">{call.subject}</h3>
        <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">
          {call.message}
        </p>
      </div>

      {call.status === 'callback_needed' ? (
        <dl className={`mt-5 grid gap-4 border p-4 text-sm md:grid-cols-2 ${overdue ? 'border-destructive/50 bg-destructive/5' : 'border-border bg-muted/20'}`}>
          <div>
            <dt className="font-semibold text-muted-foreground">Callback for</dt>
            <dd className="mt-1">{call.callback_for}</dd>
          </div>
          <div>
            <dt className="font-semibold text-muted-foreground">Due</dt>
            <dd className="mt-1">
              {call.callback_due_at ? new Date(call.callback_due_at).toLocaleString() : 'Not set'}
              {overdue ? <span className="ml-2 font-semibold text-destructive">Overdue</span> : null}
            </dd>
          </div>
        </dl>
      ) : null}

      {isOpenOfficeCall(call.status) ? (
        <OfficeCallActions
          callId={call.id}
          status={call.status}
          callbackFor={call.callback_for}
          callbackDueAt={call.callback_due_at}
        />
      ) : null}
    </article>
  );
}

export default async function OfficeCallsPage() {
  const context = await requireFirmContext();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('office_calls')
    .select(`
      id,
      caller_name,
      phone,
      email,
      subject,
      message,
      priority,
      status,
      callback_for,
      callback_due_at,
      received_at,
      created_at
    `)
    .eq('firm_id', context.firm.id)
    .order('received_at', { ascending: false })
    .limit(100);

  const calls = (data ?? []) as OfficeCallRow[];
  const openCalls = calls.filter((call) => isOpenOfficeCall(call.status));
  const closedCalls = calls.filter((call) => !isOpenOfficeCall(call.status));

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Secretary Quick Desk"
        title="Calls"
        description="Write down the caller, message and exact callback responsibility. This screen records office follow-up; it does not make a legal decision or accept a client."
      />

      {error ? (
        <div className="border border-destructive/40 bg-destructive/10 p-5 text-sm text-destructive" role="alert">
          The call register could not be loaded. {error.message}
        </div>
      ) : null}

      <section className="border border-border bg-card p-5 md:p-6" aria-labelledby="record-call-heading">
        <div className="max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">Incoming call</p>
          <h2 id="record-call-heading" className="mt-2 text-2xl font-semibold">Record the message</h2>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            Confirm the caller's name and number, write the message, then state who must call back and by when. Urgent legal questions must be handed to the lawyer workflow.
          </p>
        </div>
        <div className="mt-6">
          <RecordOfficeCallForm />
        </div>
      </section>

      <section aria-labelledby="open-calls-heading">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">Follow-up queue</p>
            <h2 id="open-calls-heading" className="mt-2 text-2xl font-semibold">
              Open calls ({openCalls.length})
            </h2>
          </div>
          <p className="max-w-xl text-sm leading-6 text-muted-foreground">
            Keep each call open until the callback is completed or the office confirms that no action is required.
          </p>
        </div>

        <div className="mt-5">
          {openCalls.length === 0 ? (
            <EmptyPanel
              title="No calls waiting"
              description="New messages and callbacks will appear here after they are recorded above."
            />
          ) : (
            <div className="grid gap-4 xl:grid-cols-2">
              {openCalls.map((call) => <CallCard key={call.id} call={call} />)}
            </div>
          )}
        </div>
      </section>

      <section aria-labelledby="closed-calls-heading">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">Recent history</p>
          <h2 id="closed-calls-heading" className="mt-2 text-2xl font-semibold">
            Closed calls ({closedCalls.length})
          </h2>
        </div>
        <div className="mt-5">
          {closedCalls.length === 0 ? (
            <EmptyPanel
              title="No closed calls yet"
              description="Completed and no-action records remain here as read-only history."
            />
          ) : (
            <div className="grid gap-4 xl:grid-cols-2">
              {closedCalls.map((call) => <CallCard key={call.id} call={call} />)}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
