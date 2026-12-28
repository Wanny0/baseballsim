import { useEffect, useRef } from 'react';

interface BackHandlerEntry {
  id: number;
  onBack: () => void;
}

const GUARD_STATE_KEY = 'agyBackGuard';
const ACTIVATED_STATE_KEY = 'agyActivated';
const handlerStack: BackHandlerEntry[] = [];
let nextHandlerId = 1;
let initialized = false;

function armSentinel(requireActivated = false): void {
  if (typeof window === 'undefined' || !window.history?.pushState) return;
  try {
    const currentState = window.history.state as Record<string, unknown> | null;
    const hasGuard = currentState?.[GUARD_STATE_KEY] === true;
    const hasActivated = currentState?.[ACTIVATED_STATE_KEY] === true;

    if (requireActivated) {
      if (!hasActivated) {
        window.history.pushState(
          { ...(currentState ?? {}), [GUARD_STATE_KEY]: true, [ACTIVATED_STATE_KEY]: true },
          '',
        );
      }
      return;
    }

    if (!hasGuard) {
      window.history.pushState(
        { ...(currentState ?? {}), [GUARD_STATE_KEY]: true, [ACTIVATED_STATE_KEY]: false },
        '',
      );
    }
  } catch {
    // Ignore history API errors in restricted environments
  }
}

/**
 * Registers a LIFO back-button handler while `active` is true.
 * Closing via UI buttons simply unregisters without calling history.back(),
 * preventing corrupted history stacks on mobile Chrome.
 */
export function useBackHandler(active: boolean, onBack: () => void): void {
  const onBackRef = useRef(onBack);
  onBackRef.current = onBack;

  useEffect(() => {
    if (!active) return;
    const id = nextHandlerId++;
    const entry: BackHandlerEntry = {
      id,
      onBack: () => onBackRef.current(),
    };
    handlerStack.push(entry);
    armSentinel(false);

    return () => {
      const idx = handlerStack.findIndex((item) => item.id === id);
      if (idx !== -1) {
        handlerStack.splice(idx, 1);
      }
    };
  }, [active]);
}

/**
 * Initializes global popstate interception.
 * When Back is pressed:
 *  1) Pops and executes the topmost registered modal/overlay handler.
 *  2) Otherwise invokes `onFallback()`; if it returns true, re-arms the sentinel.
 *     If it returns false, allows normal browser navigation/exit.
 */
export function initBackNavigation(onFallback: () => boolean): () => void {
  if (typeof window === 'undefined') return () => {};
  if (initialized) {
    armSentinel(false);
  }
  initialized = true;

  armSentinel(false);

  const handleUserActivation = () => {
    armSentinel(true);
  };

  const handlePopState = () => {
    if (handlerStack.length > 0) {
      const top = handlerStack.pop()!;
      top.onBack();
      armSentinel(true);
      return;
    }

    const handled = onFallback();
    if (handled) {
      armSentinel(true);
    }
  };

  window.addEventListener('pointerdown', handleUserActivation, { passive: true, once: true });
  window.addEventListener('keydown', handleUserActivation, { passive: true, once: true });
  window.addEventListener('popstate', handlePopState);

  return () => {
    window.removeEventListener('pointerdown', handleUserActivation);
    window.removeEventListener('keydown', handleUserActivation);
    window.removeEventListener('popstate', handlePopState);
    initialized = false;
  };
}
