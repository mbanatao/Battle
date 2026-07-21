'use client';

import { useState, useTransition } from 'react';
import { scheduleConsultation } from '@/app/actions/consultation-actions';

type LawyerOption = {
  user_id: string;
  profiles: { display_name: string | null } | null;
};

export function ScheduleConsultationForm({ intakeId, lawyers }: { intakeId: string; lawyers: LawyerOption[] }) {
  const [isPending, startTransition] = useTransition();
  const [lawyerId, setLawyerId] = useState('');
  const [scheduledStart, setScheduledStart] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [location, setLocation] = useState('Office');

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    startTransition(async () => {
      const isoStart = new Date(scheduledStart).toISOString();
      const result = await scheduleConsultation({
        intakeId,
        lawyerId,
        scheduledStart: isoStart,
        durationMinutes,
        location,
      });

      if (!result.ok) {
        alert(result.message);
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="grid gap-4">
      <div>
        <label className="text-xs font-medium text-muted-foreground">Assign Lawyer</label>
        <select
          required
          value={lawyerId}
          onChange={(event) => setLawyerId(event.target.value)}
          className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
        >
          <option value="" disabled>Select a lawyer...</option>
          {lawyers.map((lawyer) => (
            <option key={lawyer.user_id} value={lawyer.user_id}>
              {lawyer.profiles?.display_name || 'Unknown Lawyer'}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="text-xs font-medium text-muted-foreground">Date & Time</label>
          <input
            type="datetime-local"
            required
            value={scheduledStart}
            onChange={(event) => setScheduledStart(event.target.value)}
            className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="text-xs font-medium text-muted-foreground">Duration (Minutes)</label>
          <input
            type="number"
            required
            min={15}
            max={480}
            value={durationMinutes}
            onChange={(event) => setDurationMinutes(Number.parseInt(event.target.value, 10))}
            className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
          />
        </div>
      </div>

      <div>
        <label className="text-xs font-medium text-muted-foreground">Location / Meeting Link</label>
        <input
          type="text"
          required
          value={location}
          onChange={(event) => setLocation(event.target.value)}
          className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
        />
      </div>

      <button
        type="submit"
        disabled={isPending || !lawyerId || !scheduledStart}
        className="mt-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
      >
        {isPending ? 'Scheduling...' : 'Book Consultation'}
      </button>
    </form>
  );
}
