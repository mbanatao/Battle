import type { Metadata } from 'next';
import Link from 'next/link';
import { AlertTriangle, BookOpen, BriefcaseBusiness, ShieldCheck } from 'lucide-react';
import { BrandMark } from '@/components/brand/BrandMark';
import { LogoutButton } from '@/components/dashboard/LogoutButton';
import { PortalMessageForm } from '@/components/portal/PortalMessageForm';
import { requirePortalContext } from '@/lib/auth/portal';
import { createClient } from '@/lib/supabase/server';
import type { PortalMatterCardRow, PortalMessageRow } from '@/types/domain';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'My Matters | Client Portal',
  robots: { index: false, follow: false },
};

const dateFormatter = new Intl.DateTimeFormat('en-PH', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Manila',
});

export default async function PortalPage() {
  const context = await requirePortalContext();
  const supabase = await createClient();
  const grantIds = context.grants.map((grant) => grant.id);
  const matterIds = context.grants.map((grant) => grant.matter_id);

  const [cardsResult, messagesResult] = await Promise.all([
    supabase
      .from('portal_matter_cards')
      .select('matter_id, firm_id, matter_number, title, status, practice_area, updated_at')
      .in('matter_id', matterIds)
      .order('matter_number'),
    supabase
      .from('portal_messages')
      .select('id, grant_id, sender_user_id, sender_kind, body, created_at')
      .in('grant_id', grantIds)
      .order('created_at'),
  ]);

  if (cardsResult.error) {
    throw new Error(`Unable to load client matter cards: ${cardsResult.error.message}`);
  }

  if (messagesResult.error) {
    throw new Error(`Unable to load client messages: ${messagesResult.error.message}`);
  }

  const cards = (cardsResult.data ?? []) as PortalMatterCardRow[];
  const messages = (messagesResult.data ?? []) as PortalMessageRow[];
  const cardByMatter = new Map(cards.map((card) => [card.matter_id, card]));

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-primary text-primary-foreground">
        <div className="container flex min-h-20 flex-wrap items-center justify-between gap-4 py-4">
          <BrandMark compact href="/portal" className="text-primary-foreground" />
          <div className="flex flex-wrap items-center justify-end gap-3">
            <Link
              href="/portal/guide"
              className="inline-flex min-h-10 items-center gap-2 border border-primary-foreground/30 px-3 py-2 text-sm font-semibold hover:bg-primary-foreground/10"
            >
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              Portal guide
            </Link>
            <div className="text-right">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-secondary">Client portal</p>
              <p className="mt-1 text-sm text-primary-foreground/70">{context.userEmail}</p>
            </div>
            <LogoutButton redirectTo="/portal/login" />
          </div>
        </div>
      </header>

      <main className="container py-10 md:py-14">
        <div className="grid gap-6 lg:grid-cols-[1fr_320px] lg:items-start">
          <section>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-secondary">My approved access</p>
            <h1 className="mt-4 text-4xl font-semibold">My matters</h1>
            <p className="mt-4 max-w-3xl leading-7 text-muted-foreground">
              This page contains only the matter summary and messages that the office explicitly shared with your verified email.
            </p>
          </section>
          <aside className="border border-border bg-card p-5">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 text-secondary" aria-hidden="true" />
              <div>
                <p className="font-medium">Restricted by design</p>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  Internal notes, tasks, evidence, billing records, and unshared documents are not available through this portal.
                </p>
              </div>
            </div>
          </aside>
        </div>

        <div className="mt-10 space-y-8">
          {context.grants.map((grant) => {
            const card = cardByMatter.get(grant.matter_id);
            const thread = messages.filter((message) => message.grant_id === grant.id);

            return (
              <article key={grant.id} className="overflow-hidden border border-border bg-card shadow-sm">
                <div className="border-b border-border bg-muted/40 p-6 md:p-8">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <span className="grid h-11 w-11 place-items-center border border-secondary/40 bg-background">
                        <BriefcaseBusiness className="h-5 w-5 text-secondary" aria-hidden="true" />
                      </span>
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                          {card?.matter_number ?? 'Matter access'}
                        </p>
                        <h2 className="mt-2 text-2xl font-semibold">{card?.title ?? 'Matter summary unavailable'}</h2>
                        {card?.practice_area ? <p className="mt-2 text-sm text-muted-foreground">{card.practice_area}</p> : null}
                      </div>
                    </div>
                    <span className="rounded-full border border-border bg-background px-3 py-1 text-xs font-semibold uppercase tracking-wide">
                      {card?.status.replace('_', ' ') ?? grant.status}
                    </span>
                  </div>
                </div>

                <div className="grid gap-8 p-6 md:p-8 lg:grid-cols-[1fr_380px]">
                  <section>
                    <h3 className="font-semibold">Secure message history</h3>
                    <div className="mt-4 space-y-3">
                      {thread.length > 0 ? (
                        thread.map((message) => (
                          <div
                            key={message.id}
                            className={
                              message.sender_kind === 'client'
                                ? 'ml-auto max-w-2xl border border-primary/20 bg-primary/10 p-4'
                                : 'mr-auto max-w-2xl border border-border bg-background p-4'
                            }
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                {message.sender_kind === 'client' ? 'You' : 'Batalla & Associates'}
                              </p>
                              <time className="text-xs text-muted-foreground" dateTime={message.created_at}>
                                {dateFormatter.format(new Date(message.created_at))}
                              </time>
                            </div>
                            <p className="mt-3 whitespace-pre-wrap text-sm leading-6">{message.body}</p>
                          </div>
                        ))
                      ) : (
                        <div className="border border-dashed border-border p-5 text-sm text-muted-foreground">
                          No portal messages have been recorded for this matter yet.
                        </div>
                      )}
                    </div>
                  </section>

                  <section className="border-t border-border pt-6 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
                    <PortalMessageForm grantId={grant.id} userId={context.userId} senderKind="client" />
                    <div className="mt-6 flex gap-3 border border-amber-500/30 bg-amber-500/10 p-4 text-sm leading-6">
                      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden="true" />
                      <p>
                        Do not use portal messages for emergency deadlines. Contact the office directly for anything urgent or time-sensitive.
                      </p>
                    </div>
                  </section>
                </div>
              </article>
            );
          })}
        </div>

        <div className="mt-10 text-center text-sm text-muted-foreground">
          <Link href="/" className="hover:text-foreground">Return to the public website</Link>
        </div>
      </main>
    </div>
  );
}
