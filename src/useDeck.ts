import { useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { parseDeck, downloadDeck, parsePaste } from './deck';
import type { Card } from './game';
import seed from './seed.json';

type Source = { mode: 'local' | 'google' | 'paste'; url: string; cards: Card[]; saved: number };
const defaultURL = process.env.EXPO_PUBLIC_CARDS_URL?.trim() || '';
const local: Source = { mode: 'local', url: '', cards: seed, saved: 0 };
const key = 'deck:v1';
const historyKey = 'seen:v1';

function restore(raw: string | null): Source {
  if (!raw) return defaultURL ? { ...local, mode: 'google', url: defaultURL } : local;
  const item = JSON.parse(raw);
  if (item.mode === 'local') return local;
  if (
    (item.mode !== 'google' && item.mode !== 'paste') ||
    typeof item.url !== 'string' ||
    !Number.isFinite(item.saved)
  )
    throw new Error('Zły format kopii.');
  return { ...item, cards: parseDeck(item) };
}

export function useDeck() {
  const [source, setSource] = useState(local);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [bad, setBad] = useState(false);
  const history = useRef<string[]>([]);
  const locked = useRef(false);
  function tell(text: string, error = false) {
    setBad(error);
    setMessage(text);
  }
  useEffect(() => {
    async function init() {
      try {
        const raw = await AsyncStorage.getItem(key);
        setSource(restore(raw));
        const recent: unknown = JSON.parse((await AsyncStorage.getItem(historyKey)) ?? '[]');
        if (Array.isArray(recent))
          history.current = recent.filter((x) => typeof x === 'string').slice(-3000);
      } catch {
        tell('Brak dostępu do części zapisanych danych. Możesz nadal grać.', true);
      } finally {
        setLoaded(true);
      }
    }
    void init();
  }, []);
  function remember(id: string) {
    history.current = history.current
      .filter((h) => h !== id)
      .concat(id)
      .slice(-3000);
    void AsyncStorage.setItem(historyKey, JSON.stringify(history.current)).catch(() =>
      tell('Historia kart nie została zapisana na urządzeniu.', true),
    );
  }
  async function save(next: Source) {
    setSource(next);
    tell('Zapisano talię. Liczba kart w grze: ' + next.cards.length + '.');
    try {
      await AsyncStorage.setItem(
        key,
        JSON.stringify(next.mode === 'local' ? { mode: 'local' } : { ...next, version: 1 }),
      );
    } catch {
      tell('Talia działa do zamknięcia gry. Brak miejsca lub dostępu do pamięci.', true);
    }
  }
  async function change(mode: Source['mode'], value: string): Promise<Source | null> {
    if (locked.current) return null;
    locked.current = true;
    setBusy(true);
    tell('');
    try {
      const url = mode === 'google' ? value.trim() : '';
      const next: Source =
        mode === 'local'
          ? local
          : {
              mode,
              url,
              cards: mode === 'google' ? await downloadDeck(url) : parsePaste(value),
              saved: Date.now(),
            };
      await save(next);
      return next;
    } catch (error) {
      tell(
        (error instanceof Error ? error.message : 'Błąd odczytu.') +
          ' Poprzednia talia pozostaje dostępna.',
        true,
      );
      return null;
    } finally {
      setBusy(false);
      locked.current = false;
    }
  }
  return { source, history, loaded, busy, bad, message, tell, remember, change };
}
export type DeckManager = ReturnType<typeof useDeck>;
