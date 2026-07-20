'use client';

import { useState, useTransition } from 'react';
import { recordConflictDecision } from '@/app/actions/conflict-actions';

export function LawyerDecisionForm({ intakeId, checkId, disabled }: { intakeId: string, checkId?: string, disabled: boolean }) {
  const [isPending, startTransition] = useTransition();
  const [disposition, setDisposition] = useState<'clear' | 'block' | 'request_info'>('clear');
  const [conditions, setConditions] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkId) return;
    
    startTransition(async () => {
      const res = await recordConflictDecision({ intakeId, checkId, disposition, conditions });
      if (!res.ok) {
        alert(res.message);
      }
    });
  };

  if (disabled) {
    return <p className="text-sm text-muted-foreground">Conflict search must be completed before recording a decision.</p>;
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-3">
      <div>
        <label className="text-xs font-medium text-muted-foreground">Decision</label>
        <select
          value={disposition}
          onChange={(e: any) => setDisposition(e.target.value)}
          className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
        >
          <option value="clear">Clear Conflict (Proceed to Consult)</option>
          <option value="request_info">Request Clarification</option>
          <option value="block">Block Intake (Reject)</option>
        </select>
      </div>
      <div>
        <label className="text-xs font-medium text-muted-foreground">Conditions / Written Reason</label>
        <textarea
          value={conditions}
          onChange={(e) => setConditions(e.target.value)}
          className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-2 text-sm h-24"
          placeholder="Document the legal reasoning for this decision..."
          required={disposition !== 'clear'}
        />
      </div>
      <button
        type="submit"
        disabled={isPending}
        className="mt-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
      >
        {isPending ? 'Recording...' : 'Record Decision'}
      </button>
    </form>
  );
}
