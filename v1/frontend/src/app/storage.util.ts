import { Signal, signal } from '@angular/core';

/**
 * État réactif persisté dans localStorage.
 *
 * - toutes les lectures passent par un Signal : les écrans se mettent à jour tout seuls ;
 * - l'événement « storage » resynchronise aussi les autres onglets du navigateur ;
 * - si localStorage est indisponible, l'état reste simplement en mémoire.
 */
export interface PersistedState<T> {
  readonly value: Signal<T>;
  set(next: T): void;
  update(fn: (current: T) => T): void;
}

export function persisted<T>(key: string, fallback: T, migrate?: (raw: unknown) => T): PersistedState<T> {
  const read = (): T => {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return fallback;
      const parsed: unknown = JSON.parse(raw);
      return migrate ? migrate(parsed) : (parsed as T);
    } catch {
      return fallback;
    }
  };

  const state = signal<T>(read());

  if (typeof window !== 'undefined') {
    window.addEventListener('storage', event => {
      if (event.key === key || event.key === null) state.set(read());
    });
  }

  const write = (next: T): void => {
    state.set(next);
    try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* stockage indisponible */ }
  };

  return { value: state.asReadonly(), set: write, update: fn => write(fn(state())) };
}
