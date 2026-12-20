import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { filterCards, orderCards, parseDeck, parsePaste } from '../src/deck.ts';
import { start, type Card } from '../src/game.ts';
import { startParty } from '../src/party.ts';

const abc: Card[] = JSON.parse(readFileSync(new URL('../src/seed.json', import.meta.url), 'utf8'));
const questions: Omit<Card, 'answers'>[] = JSON.parse(
  readFileSync(new URL('../src/who.json', import.meta.url), 'utf8'),
);
const who = questions.map((c) => ({ ...c, answers: [] }));
const categories = ['Na luzie', 'Dylematy', 'W ekipie', 'Z życia', 'Między nami', 'Niezręcznie'];

test('Identyfikatory i pytania są unikalne w obu taliach, a karty ABC można wkleić z arkusza', () => {
  const all = [...abc, ...who];
  assert.equal(new Set(all.map((c) => c.id)).size, all.length);
  const keys = all.map((c) =>
    c.question
      .normalize()
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, ''),
  );
  assert.equal(new Set(keys).size, all.length);
  assert.deepEqual(parseDeck({ version: 1, cards: abc }), abc);
  const tsv = abc
    .map((c) => ['Opublikuj', c.category, c.question, ...c.answers, c.id].join('\t'))
    .join('\n');
  assert.deepEqual(parsePaste(tsv), abc);
  for (const c of who) assert.match(c.question, /^Kto z nas .+\?$/);
});

test('Każda kategoria wystarcza dla ośmiu osób na trzy kolejki bez duplikatów', () => {
  const names = Array.from({ length: 8 }, (_, i) => 'Gracz ' + (i + 1));
  for (const deck of [abc, who]) {
    assert.deepEqual([...new Set(deck.map((c) => c.category))], categories);
    for (const category of categories) {
      const cards = filterCards(
        deck,
        categories.filter((c) => c !== category),
        false,
      );
      assert.equal(cards.length, 24);
      const game = deck === abc ? start(names, cards, 3) : startParty('who', names, cards, 3);
      assert.equal(new Set(game.cards.map((c) => c.id)).size, 24);
    }
  }
});

test('Tylko nowe działa z kategoriami i nie przywraca starych pytań po rewanżu', () => {
  for (const deck of [abc, who]) {
    const fresh = filterCards(deck, [], true);
    assert.equal(fresh.length, 96);
    assert.deepEqual(fresh, deck.slice(48));
    const seen = fresh.slice(0, 24).map((c) => c.id);
    assert.ok(
      orderCards(fresh, seen)
        .slice(0, 24)
        .every((c) => !seen.includes(c.id)),
    );
    assert.equal(filterCards(deck, categories.slice(0, 4), true).length, 48);
    assert.deepEqual(filterCards(deck, [], false), deck);
  }
});
