'use client';

import { useState, useTransition } from 'react';
import { addIntakeParty, findContactDuplicates } from '@/app/actions/intake-actions';
import {
  type DuplicateCandidate,
  contactHint,
  hasSearchableContact,
} from '@/lib/secretary/contact-duplicate';

type Step = 'entry' | 'reviewing';

export function AddPartyForm({ intakeId }: { intakeId: string }) {
  const [isPending, startTransition] = useTransition();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('Client');
  const [isAdverse, setIsAdverse] = useState(false);

  const [step, setStep] = useState<Step>('entry');
  const [candidates, setCandidates] = useState<DuplicateCandidate[]>([]);
  const [error, setError] = useState<string | null>(null);

  const resetForm = () => {
    setName('');
    setPhone('');
    setEmail('');
    setRole('Client');
    setIsAdverse(false);
    setStep('entry');
    setCandidates([]);
    setError(null);
  };

  // Save the party. When existingContactId is set, the secretary has deliberately
  // chosen an existing office contact rather than creating a possible duplicate.
  const save = (existingContactId?: string) => {
    startTransition(async () => {
      setError(null);
      const res = await addIntakeParty({
        intakeId,
        contactName: name,
        role,
        isAdverse,
        phone: phone.trim() || undefined,
        email: email.trim() || undefined,
        existingContactId,
      });
      if (res.ok) {
        resetForm();
      } else {
        setError(res.message ?? 'This person could not be added. Please try again.');
      }
    });
  };

  // Before creating a new person, check whether the office already has someone who
  // looks like the same person, so the secretary can pick the existing record.
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!hasSearchableContact(name, phone, email)) {
      save();
      return;
    }

    startTransition(async () => {
      const res = await findContactDuplicates({
        name,
        phone: phone.trim() || undefined,
        email: email.trim() || undefined,
      });
      if (!res.ok) {
        // If the check itself cannot run, do not silently create a duplicate — tell
        // the secretary in ordinary language and let her decide.
        setError(res.message ?? 'The check for an existing person could not run.');
        return;
      }
      const found = res.candidates as DuplicateCandidate[];
      if (found.length === 0) {
        save();
        return;
      }
      setCandidates(found);
      setStep('reviewing');
    });
  };

  if (step === 'reviewing') {
    return (
      <div className="mt-4 border-t border-border pt-4">
        <h4 className="mb-1 text-sm font-semibold">Is this someone the office already knows?</h4>
        <p className="mb-3 text-xs text-muted-foreground">
          We found {candidates.length === 1 ? 'a person' : 'people'} who may be the same as{' '}
          <span className="font-medium">{name}</span>. Use an existing record if it is the same
          person, or add this as a new person.
        </p>
        <ul className="grid gap-2">
          {candidates.map((candidate) => {
            const hint = contactHint(candidate);
            return (
              <li
                key={candidate.id}
                className="flex items-center justify-between gap-3 rounded-md border border-border bg-background px-3 py-2"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{candidate.display_name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {candidate.match_reason}
                    {hint ? ` · ${hint}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => save(candidate.id)}
                  className="shrink-0 rounded-md bg-secondary px-3 py-1.5 text-xs font-medium text-secondary-foreground hover:bg-secondary/80 disabled:opacity-50"
                >
                  Use this person
                </button>
              </li>
            );
          })}
        </ul>
        {error ? <p className="mt-3 text-xs text-destructive">{error}</p> : null}
        <div className="mt-3 flex gap-2">
          <button
            type="button"
            disabled={isPending}
            onClick={() => save()}
            className="rounded-md border border-input px-3 py-1.5 text-xs font-medium hover:bg-accent disabled:opacity-50"
          >
            {isPending ? 'Adding...' : 'None of these — add as a new person'}
          </button>
          <button
            type="button"
            disabled={isPending}
            onClick={() => setStep('entry')}
            className="rounded-md px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground disabled:opacity-50"
          >
            Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mt-4 border-t border-border pt-4">
      <h4 className="mb-3 text-sm font-semibold">Add Party</h4>
      <div className="grid gap-3">
        <div>
          <label htmlFor="add-party-name" className="text-xs font-medium text-muted-foreground">Contact Name</label>
          <input
            id="add-party-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            placeholder="John Doe"
          />
        </div>
        <div className="flex gap-3">
          <div className="flex-1">
            <label htmlFor="add-party-phone" className="text-xs font-medium text-muted-foreground">Phone (optional)</label>
            <input
              id="add-party-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              placeholder="e.g. 0917 123 4567"
            />
          </div>
          <div className="flex-1">
            <label htmlFor="add-party-email" className="text-xs font-medium text-muted-foreground">Email (optional)</label>
            <input
              id="add-party-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              placeholder="e.g. name@example.com"
            />
          </div>
        </div>
        <div className="flex gap-3">
          <div className="flex-1">
            <label htmlFor="add-party-role" className="text-xs font-medium text-muted-foreground">Role</label>
            <input
              id="add-party-role"
              type="text"
              required
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              placeholder="e.g. Client, Officer, Spouse"
            />
          </div>
          <div className="flex items-center pt-5">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={isAdverse}
                onChange={(e) => setIsAdverse(e.target.checked)}
                className="rounded border-input"
              />
              Adverse?
            </label>
          </div>
        </div>
        {error ? <p className="text-xs text-destructive">{error}</p> : null}
        <button
          type="submit"
          disabled={isPending || !name}
          className="mt-2 rounded-md bg-secondary px-4 py-2 text-sm font-medium text-secondary-foreground hover:bg-secondary/80 disabled:opacity-50"
        >
          {isPending ? 'Checking...' : 'Add Party'}
        </button>
      </div>
    </form>
  );
}
