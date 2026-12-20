import type { Card } from './game.ts';

const LIMIT = 3000;
const ENDPOINT = /^https:\/\/script\.google\.com\/macros\/s\/[a-zA-Z0-9_-]+\/exec$/;

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function clean(value: unknown): string {
  return typeof value === 'string'
    ? value
        .normalize('NFC')
        .replace(/[\u200B\uFEFF]/g, '')
        .trim()
        .replace(/\s+/g, ' ')
    : '';
}

// Import bez serwera nie wymaga ID. To lokalny znacznik historii, a nie sekret.
function pasteId(question: string): string {
  let hash = 2166136261;
  for (let i = 0; i < question.length; i++) {
    hash = Math.imul(hash ^ question.charCodeAt(i), 16777619);
  }
  return 'paste-' + (hash >>> 0).toString(16);
}

function collector() {
  const cards: Card[] = [];
  const ids = new Set<string>();
  const questions = new Set<string>();
  function add(raw: unknown, fromPaste = false): boolean {
    if (!record(raw) || !Array.isArray(raw.answers) || raw.answers.length !== 3) return false;
    const category = clean(raw.category);
    const question = clean(raw.question);
    const answers = Array.from(raw.answers, clean);
    const key = question.toLowerCase();
    const id = clean(raw.id) || (fromPaste ? pasteId(key) : '');
    if (
      !category ||
      category.length > 64 ||
      !question ||
      question.length > 280 ||
      answers.some((a) => !a || a.length > 140) ||
      new Set(answers.map((a) => a.toLowerCase())).size !== 3 ||
      !/^[a-zA-Z0-9._-]{1,64}$/.test(id) ||
      ids.has(id) ||
      questions.has(key)
    )
      return false;
    ids.add(id);
    questions.add(key);
    cards.push({ id, category, question, answers });
    return true;
  }
  return { cards, add };
}

// Przy pobraniu odrzucamy cały wadliwy dokument, aby nie nadpisać dobrej kopii.
export function parseDeck(data: unknown): Card[] {
  if (!record(data) || 'error' in data || data.version !== 1 || !Array.isArray(data.cards)) {
    throw new Error('Brak prawidłowej talii. Sprawdź wdrożenie skryptu i nagłówki w arkuszu.');
  }
  if (data.cards.length > LIMIT) throw new Error('Talia może zawierać do 3000 kart.');
  const result = collector();
  for (const card of data.cards) {
    if (!result.add(card)) throw new Error('Talia zawiera niepoprawne lub powtórzone karty.');
  }
  return result.cards;
}

// Arkusze mogą umieścić tabulator lub znak nowego wiersza w komórce w cudzysłowie.
function* rows(text: string): Generator<string[]> {
  const tsv = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n') + '\n';
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < tsv.length; i++) {
    const char = tsv[i]!;
    if (quoted) {
      if (char !== '"') cell += char;
      else if (tsv[i + 1] === '"') {
        cell += '"';
        i++;
      } else quoted = false;
    } else if (char === '"' && !cell) {
      quoted = true;
    } else if (char === '\t' || char === '\n') {
      row.push(cell);
      cell = '';
      if (char === '\n') {
        yield row;
        row = [];
      }
    } else {
      cell += char;
    }
  }
  if (quoted) throw new Error('Niepełna komórka. Skopiuj jeszcze raz całe wiersze z kolumn A–G.');
}

export function parsePaste(text: string): Card[] {
  const result = collector();
  for (const row of rows(text)) {
    if (
      row[0] !== 'Opublikuj' ||
      row.length < 6 ||
      row.slice(0, 7).some((cell) => clean(cell).startsWith('='))
    )
      continue;
    const [, category, question, a, b, c, id] = row;
    result.add({ id, category, question, answers: [a, b, c] }, true);
    if (result.cards.length === LIMIT) break;
  }
  if (!result.cards.length) {
    throw new Error(
      'Skopiuj kolumny A–G. Potrzebna jest karta ze statusem „Opublikuj”, kategorią, pytaniem i trzema różnymi odpowiedziami.',
    );
  }
  return result.cards;
}

export async function downloadDeck(url: string): Promise<Card[]> {
  if (!ENDPOINT.test(url)) {
    throw new Error('Wklej adres wdrożenia https://script.google.com/macros/s/…/exec.');
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  let data: unknown;
  try {
    const response = await fetch(url, { signal: controller.signal, credentials: 'omit' });
    if (!response.ok) throw new Error();
    data = await response.json();
  } catch {
    if (controller.signal.aborted) {
      throw new Error('Minęło 8 sekund. Sprawdź połączenie z internetem i spróbuj ponownie.');
    }
    throw new Error(
      'Nie udało się pobrać talii. Sprawdź połączenie i dostęp do adresu /exec bez logowania.',
    );
  } finally {
    clearTimeout(timeout);
  }
  return parseDeck(data);
}

// W wydaniu 0.2 obie talie miały po 48 kart. Filtr dotyczy tylko wbudowanych zestawów.
export function filterCards(cards: Card[], excluded: string[], onlyNew: boolean): Card[] {
  return cards.filter(({ category, id }) => {
    if (excluded.includes(category)) return false;
    if (!onlyNew) return true;
    const match = /^(?:who|k)(\d+)$/.exec(id);
    return !!match && Number(match[1]) > 48;
  });
}

export function orderCards(cards: Card[], history: string[]): Card[] {
  const seen = new Map<string, number>();
  history.forEach((id, i) => seen.set(id, i));
  const fresh: Card[] = [];
  const used: Card[] = [];
  for (const card of cards) (seen.has(card.id) ? used : fresh).push(card);
  for (let i = fresh.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [fresh[i], fresh[j]] = [fresh[j]!, fresh[i]!];
  }
  used.sort((a, b) => seen.get(a.id)! - seen.get(b.id)!);
  return fresh.concat(used);
}
