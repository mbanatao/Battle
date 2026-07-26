'use client';

import { useEffect, useState } from 'react';

const FOCUSABLE_SELECTOR = 'input, textarea, select, [contenteditable="true"]';
const KEYBOARD_OPEN_THRESHOLD_PX = 120;

export function MobileViewportController() {
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    const viewport = window.visualViewport;
    const isBattleAndroid = navigator.userAgent.includes('BattleAndroid/');

    const updateViewport = () => {
      const viewportHeight = Math.max(
        0,
        Math.round(viewport?.height ?? window.innerHeight),
      );
      const viewportOffsetTop = Math.max(0, Math.round(viewport?.offsetTop ?? 0));
      const keyboardInset = Math.max(
        0,
        Math.round(window.innerHeight - viewportHeight - viewportOffsetTop),
      );

      root.style.setProperty(
        '--battle-visual-viewport-height',
        `${viewportHeight}px`,
      );
      root.style.setProperty('--battle-keyboard-inset', `${keyboardInset}px`);
      root.dataset.battleKeyboardOpen =
        keyboardInset >= KEYBOARD_OPEN_THRESHOLD_PX ? 'true' : 'false';
      root.dataset.battleViewport = isBattleAndroid ? 'android' : 'web';
    };

    const updateNetworkState = () => {
      setIsOffline(!navigator.onLine);
    };

    const handleFocusIn = (event: FocusEvent) => {
      if (!isBattleAndroid) return;

      const target = event.target;
      if (!(target instanceof HTMLElement) || !target.matches(FOCUSABLE_SELECTOR)) {
        return;
      }

      window.setTimeout(() => {
        target.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
          inline: 'nearest',
        });
      }, 250);
    };

    updateViewport();
    updateNetworkState();

    viewport?.addEventListener('resize', updateViewport);
    viewport?.addEventListener('scroll', updateViewport);
    window.addEventListener('resize', updateViewport);
    window.addEventListener('online', updateNetworkState);
    window.addEventListener('offline', updateNetworkState);
    document.addEventListener('focusin', handleFocusIn);

    return () => {
      viewport?.removeEventListener('resize', updateViewport);
      viewport?.removeEventListener('scroll', updateViewport);
      window.removeEventListener('resize', updateViewport);
      window.removeEventListener('online', updateNetworkState);
      window.removeEventListener('offline', updateNetworkState);
      document.removeEventListener('focusin', handleFocusIn);
    };
  }, []);

  if (!isOffline) return null;

  return (
    <div className="battle-network-banner" role="status" aria-live="polite">
      <div>
        <p className="font-semibold">Battle is offline.</p>
        <p className="text-xs opacity-90">
          Do not enter or upload legal information until the secure connection returns.
        </p>
      </div>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="shrink-0 rounded-md border border-current px-3 py-2 text-xs font-semibold"
      >
        Try again
      </button>
    </div>
  );
}
