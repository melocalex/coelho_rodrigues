import { useSyncExternalStore } from 'react';
import { z } from 'zod';

/** Conveniências guardadas só neste aparelho. Se o navegador bloquear, a tela segue sem elas. */

const pinSchema = z.object({ id: z.number(), name: z.string() });
export type Pin = z.infer<typeof pinSchema>;

interface Store<T> {
  read: () => T | null;
  write: (value: T | null) => void;
  subscribe: (listener: () => void) => () => void;
}

export function createStore<T>(key: string, schema: z.ZodType<T>): Store<T> {
  const listeners = new Set<() => void>();
  // O mesmo texto devolve o mesmo objeto; sem isso, useSyncExternalStore entra em laço.
  let last: { raw: string | null; value: T | null } = { raw: null, value: null };

  return {
    read() {
      try {
        const raw = localStorage.getItem(key);
        if (raw !== last.raw) last = { raw, value: raw === null ? null : (schema.safeParse(JSON.parse(raw)).data ?? null) };
        return last.value;
      } catch {
        return null;
      }
    },
    write(value) {
      try {
        if (value === null) localStorage.removeItem(key);
        else localStorage.setItem(key, JSON.stringify(value));
      } catch {
        return;
      }
      for (const listener of listeners) listener();
    },
    subscribe(listener) {
      listeners.add(listener);
      window.addEventListener('storage', listener);
      return () => {
        listeners.delete(listener);
        window.removeEventListener('storage', listener);
      };
    },
  };
}

const me = createStore('cr.eu', pinSchema);
const chapter = createStore('cr.livro', z.number());
const recent = createStore('cr.recentes', z.array(pinSchema));

export const useMe = (): Pin | null => useSyncExternalStore(me.subscribe, me.read);
export const setMe = me.write;

/** O último capítulo aberto do livro. */
export const useChapter = (): number | null => useSyncExternalStore(chapter.subscribe, chapter.read);
export const setChapter = chapter.write;

export const useRecent = (): Pin[] | null => useSyncExternalStore(recent.subscribe, recent.read);
export function remember(pin: Pin): void {
  const rest = (recent.read() ?? []).filter((item) => item.id !== pin.id);
  recent.write([pin, ...rest].slice(0, 6));
}
