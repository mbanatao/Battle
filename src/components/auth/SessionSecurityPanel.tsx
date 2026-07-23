'use client';

import { useState } from 'react';
import { Laptop, Loader2, LogOut, ShieldCheck } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { createClient } from '@/lib/supabase/client';

export function SessionSecurityPanel() {
  const router = useRouter();
  const [busyAction, setBusyAction] = useState<'others' | 'global' | null>(null);
  const [confirmEverywhere, setConfirmEverywhere] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function signOutOtherDevices() {
    setBusyAction('others');
    setError(null);
    setNotice(null);

    try {
      const supabase = createClient();
      const result = await supabase.auth.signOut({ scope: 'others' });

      if (result.error) {
        setError('Other signed-in sessions could not be revoked. Try again from a stable connection.');
        return;
      }

      setNotice('Other signed-in sessions were revoked. This browser remains signed in.');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Session controls are temporarily unavailable.');
    } finally {
      setBusyAction(null);
    }
  }

  async function signOutEverywhere() {
    setBusyAction('global');
    setError(null);
    setNotice(null);

    try {
      const supabase = createClient();
      const result = await supabase.auth.signOut({ scope: 'global' });

      if (result.error) {
        setError('All signed-in sessions could not be revoked. Sign in again and retry.');
        return;
      }

      router.replace('/login?reason=signed-out-everywhere');
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Session controls are temporarily unavailable.');
    } finally {
      setBusyAction(null);
    }
  }

  return (
    <section className="border border-border bg-card p-5 md:p-6">
      <div className="flex items-start gap-3">
        <Laptop className="mt-1 h-5 w-5 text-secondary" aria-hidden="true" />
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-secondary">Signed-in devices</p>
          <h2 className="mt-3 text-xl font-semibold">Control active office sessions</h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
            Revoke sessions after using a shared computer, losing a device or seeing account activity you do not recognize. Other devices may remain on their current screen until a short-lived access token expires, but their session cannot refresh after revocation.
          </p>
        </div>
      </div>

      {error ? (
        <div className="mt-5 border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive" role="alert">
          {error}
        </div>
      ) : null}

      {notice ? (
        <div className="mt-5 flex items-start gap-3 border border-emerald-400 bg-emerald-50 p-4 text-sm text-emerald-900" role="status">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      ) : null}

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <article className="border border-border bg-background p-4">
          <h3 className="font-semibold">Keep this browser signed in</h3>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            End every other office session while keeping the current browser active.
          </p>
          <Button
            type="button"
            variant="outline"
            className="mt-4"
            onClick={signOutOtherDevices}
            disabled={busyAction !== null}
          >
            {busyAction === 'others' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <LogOut className="mr-2 h-4 w-4" />}
            Sign out other devices
          </Button>
        </article>

        <article className="border border-destructive/40 bg-destructive/5 p-4">
          <h3 className="font-semibold">Emergency sign-out</h3>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            End all office sessions, including this browser. You will need your password and authenticator to return.
          </p>

          {confirmEverywhere ? (
            <div className="mt-4 space-y-3 border border-destructive/40 bg-background p-4">
              <p className="text-sm font-semibold text-destructive">
                Confirm that every device should be signed out now.
              </p>
              <div className="flex flex-wrap gap-3">
                <Button
                  type="button"
                  variant="destructive"
                  onClick={signOutEverywhere}
                  disabled={busyAction !== null}
                >
                  {busyAction === 'global' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <LogOut className="mr-2 h-4 w-4" />}
                  Confirm sign out everywhere
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setConfirmEverywhere(false)}
                  disabled={busyAction !== null}
                >
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <Button
              type="button"
              variant="destructive"
              className="mt-4"
              onClick={() => {
                setError(null);
                setNotice(null);
                setConfirmEverywhere(true);
              }}
              disabled={busyAction !== null}
            >
              <LogOut className="mr-2 h-4 w-4" />
              Sign out everywhere
            </Button>
          )}
        </article>
      </div>
    </section>
  );
}
