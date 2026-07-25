import type { Metadata } from 'next';
import { PageHero } from '@/components/public/PageHero';
import {
  CallOfficeButton,
  RequestConsultationButton,
} from '@/components/public/OfficeContact';
import { TeamPortrait } from '@/components/team/TeamPortrait';
import { publicTeam } from '@/lib/team/team-content';

export const metadata: Metadata = {
  title: 'Meet the Team',
  description: 'Meet the approved public team of Batalla & Associates, Law & Business Offices.',
};

export default function MeetTheTeamPage() {
  const team = publicTeam();
  const featuredMember = team.length === 1 ? team[0] : null;

  return (
    <>
      <PageHero
        eyebrow="Meet the Team"
        title="Trusted relationships. Clear roles."
        description="Meet the people who support Batalla & Associates. Every published name, role, biography and portrait has been approved by the office."
      />
      <section className="container py-20">
        {team.length === 0 ? (
          <div className="mx-auto max-w-2xl border border-border bg-card p-8 text-center md:p-12">
            <h2 className="text-2xl font-semibold">Team profiles are being prepared</h2>
            <p className="mt-4 leading-7 text-muted-foreground">
              To keep this website accurate, staff names, titles, biographies and photographs are
              published only after the office confirms each one in writing. Those profiles are being
              prepared and will appear here once approved. In the meantime, the office is ready to help —
              please call or request a consultation.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <CallOfficeButton />
              <RequestConsultationButton />
            </div>
          </div>
        ) : featuredMember ? (
          <article className="mx-auto grid max-w-6xl overflow-hidden border border-border bg-card shadow-[0_28px_80px_-60px_rgba(0,0,0,0.65)] lg:grid-cols-[0.82fr_1.18fr]">
            <TeamPortrait
              profile={featuredMember}
              audience="public"
              className="min-h-[420px] bg-muted lg:aspect-auto lg:min-h-[620px]"
            />
            <div className="flex flex-col justify-center p-7 md:p-12 lg:p-14">
              <p className="text-xs font-semibold uppercase tracking-[0.26em] text-secondary">
                Leadership &amp; Strategic Team
              </p>
              <h2 className="mt-5 font-serif text-3xl font-semibold leading-tight md:text-4xl">
                {featuredMember.approvedFullName}
              </h2>
              <p className="mt-3 text-base font-semibold leading-7 text-secondary">
                {featuredMember.approvedPublicTitle}
              </p>
              {featuredMember.biography ? (
                <p className="mt-7 text-base leading-8 text-muted-foreground">
                  {featuredMember.biography}
                </p>
              ) : null}
              {featuredMember.responsibilityAreas.length > 0 ? (
                <ul className="mt-7 flex flex-wrap gap-2">
                  {featuredMember.responsibilityAreas.map((area) => (
                    <li
                      key={area}
                      className="border border-border bg-background px-3 py-1.5 text-xs font-medium text-muted-foreground"
                    >
                      {area}
                    </li>
                  ))}
                </ul>
              ) : null}
              <p className="mt-8 border-l-2 border-secondary/70 pl-4 text-sm leading-7 text-muted-foreground">
                This role focuses on external affairs, community relationships and strategic coordination.
                Legal advice and representation are provided by the office&apos;s licensed attorneys.
              </p>
              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <CallOfficeButton />
                <RequestConsultationButton />
              </div>
            </div>
          </article>
        ) : (
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {team.map((member) => (
              <article key={member.id} className="border border-border bg-card">
                <TeamPortrait profile={member} audience="public" />
                <div className="p-6">
                  <h2 className="text-xl font-semibold">{member.approvedFullName}</h2>
                  <p className="mt-1 text-sm font-medium text-secondary">{member.approvedPublicTitle}</p>
                  {member.biography ? (
                    <p className="mt-4 text-sm leading-7 text-muted-foreground">{member.biography}</p>
                  ) : null}
                  {member.responsibilityAreas.length > 0 ? (
                    <ul className="mt-4 flex flex-wrap gap-2">
                      {member.responsibilityAreas.map((area) => (
                        <li
                          key={area}
                          className="border border-border bg-background px-2.5 py-1 text-xs text-muted-foreground"
                        >
                          {area}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
