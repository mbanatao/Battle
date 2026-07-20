'use client';

import Link from 'next/link';
import { useActionState, useState } from 'react';
import { CirclePlus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { IntakeActionState } from '@/app/(dashboard)/dashboard/inquiries/[id]/actions';

interface EditableParty {
  localId: string;
  contactType: 'person' | 'organization';
  displayName: string;
  email: string;
  phone: string;
  alias: string;
  proposedRole: string;
  isAdverse: boolean;
  relationshipNote: string;
}

interface IntakeConversionFormProps {
  action: (state: IntakeActionState, formData: FormData) => Promise<IntakeActionState>;
  idempotencyKey: string;
  inquiryId: string;
  inquiryMessage: string;
  prospectName: string;
  ownerName: string;
}

const initialState: IntakeActionState = {
  ok: false,
  code: null,
  message: null,
  requestId: null,
};

function makeParty(): EditableParty {
  return {
    localId: crypto.randomUUID(),
    contactType: 'person',
    displayName: '',
    email: '',
    phone: '',
    alias: '',
    proposedRole: 'adverse_party',
    isAdverse: true,
    relationshipNote: '',
  };
}

export function IntakeConversionForm({
  action,
  idempotencyKey,
  inquiryId,
  inquiryMessage,
  prospectName,
  ownerName,
}: IntakeConversionFormProps) {
  const [state, formAction, pending] = useActionState(action, initialState);
  const [parties, setParties] = useState<EditableParty[]>([]);

  if (state.ok) {
    return (
      <section
        className="border border-emerald-500/40 bg-emerald-500/10 p-6"
        aria-live="polite"
        data-testid="intake-conversion-success"
      >
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-200">
          Intake created
        </p>
        <p className="mt-3 font-mono text-2xl font-semibold tracking-wide">
          {state.intakeReference}
        </p>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-emerald-50/80">{state.message}</p>
        <p className="mt-2 text-xs text-emerald-50/60">
          Public inquiry {state.publicReference} remains linked and unchanged.
        </p>
        <Button asChild className="mt-5" size="lg">
          <Link href={`/dashboard/intakes/${state.intakeId}`}>Open intake record</Link>
        </Button>
      </section>
    );
  }

  function updateParty<K extends keyof EditableParty>(
    localId: string,
    key: K,
    value: EditableParty[K],
  ) {
    setParties((current) =>
      current.map((party) => (party.localId === localId ? { ...party, [key]: value } : party)),
    );
  }

  const serializedParties = JSON.stringify(
    parties.map(({ localId: _localId, ...party }) => party),
  );

  return (
    <form action={formAction} className="space-y-8" data-testid="intake-conversion-form">
      <input type="hidden" name="inquiryId" value={inquiryId} />
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
      <input type="hidden" name="parties" value={serializedParties} />

      <section className="border border-border bg-card p-5 md:p-7" aria-labelledby="intake-basics">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">Step 1</p>
        <h2 id="intake-basics" className="mt-2 text-2xl font-semibold">
          Summarize the request
        </h2>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-muted-foreground">
          Keep the original message unchanged. Write a short office summary and identify where the
          matter appears to belong.
        </p>

        <div className="mt-6 grid gap-6">
          <div className="space-y-2">
            <Label htmlFor="summary">Office matter summary</Label>
            <Textarea
              id="summary"
              name="summary"
              defaultValue={inquiryMessage}
              rows={7}
              maxLength={5000}
              aria-describedby="summary-help summary-error"
              required
            />
            <p id="summary-help" className="text-xs leading-5 text-muted-foreground">
              This is internal working information, not legal advice or an acceptance decision.
            </p>
            <FieldError id="summary-error" errors={state.fieldErrors?.summary} />
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="jurisdiction">Jurisdiction or location</Label>
              <Input
                id="jurisdiction"
                name="jurisdiction"
                placeholder="City, province, court or agency if known"
                maxLength={200}
                aria-describedby="jurisdiction-error"
                required
              />
              <FieldError id="jurisdiction-error" errors={state.fieldErrors?.jurisdiction} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="urgency">Office urgency</Label>
              <select
                id="urgency"
                name="urgency"
                defaultValue="routine"
                className="flex h-12 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                aria-describedby="urgency-help urgency-error"
              >
                <option value="routine">Routine review</option>
                <option value="time_sensitive">Time-sensitive</option>
                <option value="urgent">Urgent staff attention</option>
              </select>
              <p id="urgency-help" className="text-xs leading-5 text-muted-foreground">
                Urgency only prioritizes staff review. It does not promise representation or a result.
              </p>
              <FieldError id="urgency-error" errors={state.fieldErrors?.urgency} />
            </div>
          </div>
        </div>
      </section>

      <section className="border border-border bg-card p-5 md:p-7" aria-labelledby="intake-parties">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">Step 2</p>
        <h2 id="intake-parties" className="mt-2 text-2xl font-semibold">
          Add other people and organizations
        </h2>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-muted-foreground">
          <strong className="text-foreground">{prospectName}</strong> will be recorded automatically
          as the prospective client. Add opposing parties, related organizations, aliases or other
          names that should later be checked for conflicts.
        </p>

        <div className="mt-6 space-y-5">
          {parties.map((party, index) => (
            <fieldset key={party.localId} className="border border-border bg-background/40 p-5">
              <legend className="px-2 text-base font-semibold">Additional party {index + 1}</legend>
              <div className="grid gap-5 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor={`party-type-${party.localId}`}>Record type</Label>
                  <select
                    id={`party-type-${party.localId}`}
                    value={party.contactType}
                    onChange={(event) =>
                      updateParty(
                        party.localId,
                        'contactType',
                        event.target.value as EditableParty['contactType'],
                      )
                    }
                    className="flex h-12 w-full rounded-md border border-input bg-background px-3 py-2 text-base"
                  >
                    <option value="person">Person</option>
                    <option value="organization">Organization</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`party-name-${party.localId}`}>Name</Label>
                  <Input
                    id={`party-name-${party.localId}`}
                    value={party.displayName}
                    onChange={(event) =>
                      updateParty(party.localId, 'displayName', event.target.value)
                    }
                    maxLength={240}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`party-role-${party.localId}`}>Role in the request</Label>
                  <Input
                    id={`party-role-${party.localId}`}
                    value={party.proposedRole}
                    onChange={(event) =>
                      updateParty(party.localId, 'proposedRole', event.target.value)
                    }
                    placeholder="Example: adverse party or related entity"
                    maxLength={100}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`party-alias-${party.localId}`}>Alias or former name (optional)</Label>
                  <Input
                    id={`party-alias-${party.localId}`}
                    value={party.alias}
                    onChange={(event) => updateParty(party.localId, 'alias', event.target.value)}
                    maxLength={240}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`party-email-${party.localId}`}>Email (optional)</Label>
                  <Input
                    id={`party-email-${party.localId}`}
                    type="email"
                    value={party.email}
                    onChange={(event) => updateParty(party.localId, 'email', event.target.value)}
                    maxLength={254}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`party-phone-${party.localId}`}>Phone (optional)</Label>
                  <Input
                    id={`party-phone-${party.localId}`}
                    value={party.phone}
                    onChange={(event) => updateParty(party.localId, 'phone', event.target.value)}
                    maxLength={40}
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor={`party-note-${party.localId}`}>Relationship note (optional)</Label>
                  <Textarea
                    id={`party-note-${party.localId}`}
                    value={party.relationshipNote}
                    onChange={(event) =>
                      updateParty(party.localId, 'relationshipNote', event.target.value)
                    }
                    maxLength={1000}
                    rows={3}
                  />
                </div>
              </div>
              <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
                <label className="flex min-h-11 items-center gap-3 text-sm font-medium">
                  <input
                    type="checkbox"
                    checked={party.isAdverse}
                    onChange={(event) =>
                      updateParty(party.localId, 'isAdverse', event.target.checked)
                    }
                    className="h-5 w-5 accent-primary"
                  />
                  Treat as potentially adverse for later conflict search
                </label>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    setParties((current) =>
                      current.filter((item) => item.localId !== party.localId),
                    )
                  }
                >
                  <Trash2 className="mr-2 h-4 w-4" aria-hidden="true" />
                  Remove
                </Button>
              </div>
            </fieldset>
          ))}

          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={() => setParties((current) => [...current, makeParty()])}
          >
            <CirclePlus className="mr-2 h-5 w-5" aria-hidden="true" />
            Add a person or organization
          </Button>
          <FieldError id="parties-error" errors={state.fieldErrors?.parties} />
        </div>
      </section>

      <section className="border border-border bg-card p-5 md:p-7" aria-labelledby="intake-review">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">Step 3</p>
        <h2 id="intake-review" className="mt-2 text-2xl font-semibold">
          Record what is still missing
        </h2>
        <div className="mt-6 space-y-6">
          <div className="space-y-2">
            <Label htmlFor="missingInformation">Missing information (optional)</Label>
            <Textarea
              id="missingInformation"
              name="missingInformation"
              rows={5}
              placeholder={'One item per line\nExample: Full name of opposing party'}
              aria-describedby="missing-help missing-error"
            />
            <p id="missing-help" className="text-xs leading-5 text-muted-foreground">
              Leave blank only when the first-contact information is sufficient for the next staff
              review.
            </p>
            <FieldError
              id="missing-error"
              errors={state.fieldErrors?.missingInformation}
            />
          </div>

          <div className="border-l-4 border-primary bg-background/60 px-5 py-4">
            <p className="font-medium">Owner: {ownerName}</p>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              The intake is assigned to the signed-in staff member. Dan&apos;s title, relationships or
              influence do not change this permission rule or create a lawyer decision.
            </p>
          </div>
        </div>
      </section>

      {state.message ? (
        <div
          className="border border-destructive/40 bg-destructive/10 p-5 text-sm leading-6 text-destructive"
          role="alert"
        >
          <p>{state.message}</p>
          {state.requestId ? <p className="mt-2 text-xs">Request ID: {state.requestId}</p> : null}
        </div>
      ) : null}

      <div className="flex flex-col gap-4 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
          Creating an intake does not establish an attorney-client relationship. Conflict review and
          written engagement remain required.
        </p>
        <Button type="submit" size="lg" disabled={pending} className="min-w-48">
          {pending ? 'Creating intake…' : 'Create intake record'}
        </Button>
      </div>
    </form>
  );
}

function FieldError({ id, errors }: { id: string; errors?: string[] }) {
  if (!errors?.length) {
    return null;
  }

  return (
    <p id={id} className="text-sm text-destructive" role="alert">
      {errors[0]}
    </p>
  );
}
