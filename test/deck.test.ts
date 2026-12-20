import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { downloadDeck, orderCards, parseDeck, parsePaste } from '../src/deck.ts';
import type { Card } from '../src/game.ts';

const deck: Card[] = JSON.parse(readFileSync(new URL('../src/seed.json', import.meta.url), 'utf8'));
const payload = { version: 1, cards: deck };
const url = 'https://script.google.com/macros/s/Abc1-D_e/exec';
const row = 'Opublikuj\tW ekipie\tCo wybieram?\tRolki\tRowery\tWrotki';

test('sprawdzony pusty zestaw jest prawidłowy, awaria nie zastępuje talii', () => {
  assert.deepEqual(parseDeck(payload), deck);
  assert.deepEqual(parseDeck({ version: 1, cards: [] }), []);
  for (const invalid of [
    null,
    {},
    false,
    { version: '1', cards: [] },
    { version: 2, cards: [] },
    { version: 1, cards: '[]' },
    { ...payload, error: 'awaria' },
    { version: 1, cards: new Array(3001) },
  ]) {
    assert.throws(() => parseDeck(invalid));
  }
});

test('pobieranie uszkodzonej lub powtórzonej karty unieważnia cały import', () => {
  const valid = deck[0]!;
  for (const bad of [
    null,
    {},
    { ...valid, answers: ['A', 'a', 'C'] },
    { ...valid, answers: [1, 2, 3] },
    { ...valid, answers: ['a', 'b'] },
    { ...valid, answers: ['a', 'b', 'c'.repeat(141)] },
    { ...valid, id: 'źle' },
    { ...valid, id: undefined },
    { ...valid, id: 'i'.repeat(65) },
    { ...valid, category: 'a'.repeat(65) },
    { ...valid, question: 'a'.repeat(281) },
  ]) {
    assert.throws(() => parseDeck({ version: 1, cards: [deck[1], bad] }));
  }
  assert.throws(() => parseDeck({ version: 1, cards: [valid, { ...valid, id: 'another' }] }));
  assert.throws(() => parseDeck({ version: 1, cards: [valid, { ...valid, question: 'Drugie?' }] }));
});

test('import wszystkich kart z kolumn A–G działa z nagłówkiem lub bez niego', () => {
  const lines = deck.map((c) => ['Opublikuj', c.category, c.question, ...c.answers, c.id].join('\t'));
  assert.deepEqual(parsePaste(lines.join('\n')), deck);
  const title = 'Status\tKategoria\tPytanie\tOdpowiedź A\tOdpowiedź B\tOdpowiedź C\tID';
  assert.deepEqual(parsePaste([title, ...lines, ''].join('\r\n')), deck);
});

test('wklejanie odrzuca błędne i prywatne wiersze, obsługuje wielowierszowe komórki', () => {
  const skipped = ['Szkic', 'Wyłącz', 'Opublikuj ', 'opublikuj'].map((x) => row.replace('Opublikuj', x));
  skipped.push(
    row.replace('Rolki', '=A4'),
    row.replace('Rolki', ' wrotki '),
    row.replace('Rolki', '  '),
  );
  assert.throws(() => parsePaste(skipped.join('\n')), /Opublikuj/);
  const valid = 'Opublikuj\tZ życia\t"Co mówię,\ngdy jest ""dobrze""?"\tA\tB\tC\tk100';
  const lines = [...skipped, '', valid, valid, row + '\tk100', row + '\t', row.toLowerCase()];
  const cards = parsePaste(lines.join('\r\n'));
  assert.equal(cards.length, 2);
  assert.equal(cards[0]!.question, 'Co mówię, gdy jest "dobrze"?');
  assert.equal(cards[1]!.id, parsePaste(row)[0]!.id);
  assert.match(cards[1]!.id, /^paste-/);
  assert.throws(() => parsePaste('Opublikuj\tZ życia\t"niepełny wiersz'), /Niepełna/);
});

test('tylko pełny adres HTTPS wdrożenia jest akceptowany', async (t) => {
  const mock = t.mock.method(globalThis, 'fetch', async () => Response.json(payload));
  for (const bad of [
    url + '/',
    url + '#x',
    url + '?x',
    url.replace('https:', 'http:'),
    url.replace('.com', '.com.test'),
    url.replace('Abc1-D_e', '../inne'),
    url.replace('/exec', '/dev'),
    url.replace('script.', 'foo@script.'),
    'https://docs.google.com/spreadsheets/d/example/edit',
  ]) {
    await assert.rejects(() => downloadDeck(bad), /adres wdrożenia/);
  }
  assert.equal(mock.mock.callCount(), 0);
  assert.deepEqual(await downloadDeck(url), deck);
  assert.equal(mock.mock.callCount(), 1);
});

test('błędy serwera i strona logowania powodują odrzucenie pobrania', async (t) => {
  const responses = [
    new Response('Awaria', { status: 500 }),
    new Response('<html>login</html>'),
    Response.json({ version: 1, error: 'unavailable' }),
  ];
  t.mock.method(globalThis, 'fetch', async () => responses.shift());
  for (let i = 0; i < 3; i++) await assert.rejects(() => downloadDeck(url));
});

test('po 8 sekundach funkcja przerywa oczekiwanie na odpowiedź', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  t.mock.method(
    globalThis,
    'fetch',
    (_url, { signal }) =>
      new Promise((_, reject) => {
        signal.addEventListener('abort', () => reject(new Error('abort')));
      }),
  );
  const pending = downloadDeck(url);
  t.mock.timers.tick(8000);
  await assert.rejects(pending, /8 sekund/);
});

test('nowe pytania są tasowane, później wracają najdawniej oglądane karty', (t) => {
  const cards = deck.slice(0, 5);
  const history = ['k001', 'k002', 'nieobecna', 'k001', 'k004'];
  t.mock.method(Math, 'random', () => 0);
  const result = orderCards(cards, history);
  assert.deepEqual(
    result.map((c) => c.id),
    ['k005', 'k003', 'k002', 'k001', 'k004'],
  );
  assert.deepEqual(cards, deck.slice(0, 5));
  assert.deepEqual(orderCards([], history), []);
});
