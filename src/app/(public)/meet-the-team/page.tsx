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
  description: 'The people at Batalla & Associates, Law & Business Offices.',
};

export default function MeetTheTeamPage() {
  const team = publicTeam();

  return (
    <>
      <PageHero
        eyebrow="Meet the Team"
        title="The people behind the office."
        description="Approved profiles and portraits appear here once the office confirms each person's name, title and photograph for publication."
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
