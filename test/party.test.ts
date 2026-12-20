import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  cast,
  majorityPoints,
  nextParty,
  openParty,
  revealParty,
  showQuick,
  startParty,
  type Party,
  type PartyMode,
} from '../src/party.ts';

function cards(length = 24, who = false) {
  return Array.from({ length }, (_, i) => ({
    id: 'k' + i,
    category: 'Test',
    question: 'Pytanie ' + i,
    answers: who ? [] : ['A', 'B', 'C'],
  }));
}

function setup(mode: PartyMode, n: number, cycles = 1) {
  const names = Array.from({ length: n }, (_, i) => 'Gracz ' + i);
  return startParty(mode, names, cards(24, mode === 'who'), cycles);
}

function pick(g: Party, answer: number, prediction?: number) {
  return cast(openParty(g), answer, prediction);
}

test('Start wymaga właściwego składu, liczby kolejek i kart danego trybu', () => {
  assert.throws(() => setup('who', 2));
  assert.throws(() => setup('majority', 2));
  assert.throws(() => setup('duo', 3));
  assert.throws(() => setup('bluff', 1));
  assert.throws(() => setup('quick', 9));
  assert.throws(() => setup('invalid' as PartyMode, 3));
  for (const n of [0, 4, NaN, 1.5]) assert.throws(() => setup('duo', 2, n));
  for (const names of [
    ['', 'B'],
    ['Łukasz', ' łukasz '],
  ]) {
    assert.throws(() => startParty('quick', names, cards(), 1));
  }
  const names = ['Ada', 'Jan', 'Ewa'];
  assert.throws(() => startParty('duo', names.slice(0, 2), cards(11), 3));
  assert.throws(() => startParty('who', names, cards(), 1));
  assert.throws(() => startParty('bluff', names, cards(3, true), 1));
  const invalid = cards();
  invalid[0]!.answers[1] = ' a ';
  assert.throws(() => startParty('majority', names, invalid, 1));
  const original = cards();
  const game = startParty('quick', names, original, 1);
  names.reverse();
  original[0]!.answers[1] = 'Zmienione';
  assert.deepEqual(game.names, ['Ada', 'Jan', 'Ewa']);
  assert.deepEqual(game.cards, cards(3));
});

test('Nie można głosować na siebie. Punkty za nominacje pojawiają się po odsłonięciu', () => {
  const first = setup('who', 4);
  for (const bad of [-1, 0, 4, 1.5, NaN]) assert.throws(() => pick(first, bad));
  const saved = pick(first, 3);
  assert.throws(() => pick(saved, 1));
  const ready = pick(pick(pick(saved, 3), 3), 0);
  assert.deepEqual(saved.choices, [3, null, null, null]);
  assert.deepEqual(ready.choices, [3, 3, 3, 0]);
  assert.deepEqual(ready.scores, [0, 0, 0, 0]);
  assert.deepEqual(revealParty(ready).deltas, [1, 0, 0, 3]);
  assert.deepEqual(ready.deltas, [0, 0, 0, 0]);
});

test('Blef i prawda rozliczają każdego gracza, również po zmianie prowadzącego', () => {
  const start = setup('bluff', 4);
  assert.throws(() => pick(start, 0));
  assert.throws(() => pick(start, 3, 0));
  const bluff = pick(start, 0, 2);
  assert.deepEqual(bluff.predictions, [2, null, null, null]);
  assert.throws(() => pick(bluff, 2));
  const shown = revealParty(pick(pick(pick(bluff, 0), 1), 0));
  assert.deepEqual(shown.deltas, [2, 0, 1, 0]);
  const second = nextParty(shown);
  assert.equal(second.actor, 1);
  const truth = pick(second, 2, 2);
  const result = revealParty(pick(pick(pick(truth, 0), 0), 1));
  assert.deepEqual(result.deltas, [0, 1, 1, 1]);
  assert.deepEqual(result.scores, [2, 1, 2, 1]);
});

test('Duet zlicza osobno trafienia i zgodność odpowiedzi w całej partii', () => {
  const first = setup('duo', 2);
  assert.throws(() => pick(first, 1));
  const ready = pick(pick(first, 2, 0), 0, 2);
  assert.equal(ready.hits, 0);
  const shown = revealParty(ready);
  assert.equal(shown.hits, 2);
  assert.equal(shown.twins, 0);
  const second = revealParty(pick(pick(nextParty(shown), 1, 2), 1, 1));
  assert.equal(second.hits, 3);
  assert.equal(second.twins, 1);
  assert.deepEqual(second.deltas, [1, 0]);
  assert.deepEqual(second.scores, [2, 1]);
  const third = nextParty(second);
  assert.deepEqual(third.predictions, [null, null]);
  assert.deepEqual(third.choices, [null, null]);
  assert.deepEqual(third.deltas, [0, 0]);
  assert.equal(third.hits, 3);
  assert.equal(third.twins, 1);
});

test('Większość liczy pozostałych graczy, a przy remisie nagradza tylko liderów', () => {
  assert.equal(majorityPoints([0, 0, 1], 0, 0), 1);
  assert.equal(majorityPoints([0, 0, 1], 0, 2), 0);
  assert.equal(majorityPoints([0, 0, 1], 2, 0), 2);
  assert.equal(majorityPoints([0, 0, 1, 2], 0, 2), 1);
  assert.equal(majorityPoints([0, 1, null, null], 0, 1), 2);
  assert.equal(majorityPoints([2, null, null], 0, 2), 0);
  assert.throws(() => majorityPoints([0, 1, 2], -1, 0));
  const g = setup('majority', 3);
  assert.throws(() => pick(g, 0));
  assert.throws(() => pick(g, 0, 3));
  const shown = revealParty(pick(pick(pick(g, 0, 0), 0, 2), 1, 0));
  assert.deepEqual(shown.deltas, [1, 0, 2]);
});

test('Szybka karta potrzebuje kompletu typów i pomija prowadzącego', () => {
  const initial = setup('quick', 3);
  const show = pick(initial, 0);
  assert.equal(show.phase, 'show');
  assert.throws(() => showQuick(initial, [-1, 1, 2]));
  assert.throws(() => revealParty(show));
  for (const bad of [[-1], [1, 1, 1], [-1, -1, 0], [-1, 0.1, 0], [-1, 0, 3], [-1, 0, NaN]]) {
    assert.throws(() => showQuick(show, bad));
  }
  const answers = [-1, 0, 1];
  const ready = showQuick(show, answers);
  answers[1] = 2;
  assert.deepEqual(ready.choices, [0, 0, 1]);
  assert.equal(ready.phase, 'ready');
  assert.throws(() => showQuick(ready, answers));
  const shown = revealParty(ready);
  assert.deepEqual(shown.deltas, [1, 2, 0]);
  const second = showQuick(pick(nextParty(shown), 2), [2, -1, 2]);
  assert.deepEqual(revealParty(second).scores, [3, 4, 2]);
});

test('Na trzy! nagradza trafne zgadywanie także przy dwóch osobach', () => {
  const first = revealParty(showQuick(pick(setup('quick', 2), 0), [-1, 0]));
  const last = revealParty(showQuick(pick(nextParty(first), 1), [2, -1]));
  const result = nextParty(last);
  assert.equal(result.phase, 'end');
  assert.deepEqual(result.scores, [1, 2]);
});

test('Każdy tryb przechodzi pełne obiegi, bez powtórnego głosowania i naliczania punktów', () => {
  for (const mode of ['who', 'bluff', 'duo', 'majority', 'quick'] as const) {
    const n = mode === 'duo' ? 2 : 8;
    for (const cycles of [1, 2, 3]) {
      let g = setup(mode, n, cycles);
      const length = cycles * (mode === 'duo' ? 4 : n);
      assert.equal(g.cards.length, length);
      for (let i = 0; i < length; i++) {
        assert.equal(g.phase, 'pass');
        assert.equal(g.index, i);
        assert.equal(g.leader, i % n);
        assert.throws(() => cast(g, 0));
        assert.throws(() => revealParty(g));
        for (let turn = 0; turn < (mode === 'quick' ? 1 : n); turn++) {
          assert.equal(g.actor, (i + turn) % n);
          const picking = openParty(g);
          assert.throws(() => openParty(picking));
          g = cast(picking, mode === 'who' ? (g.actor + 1) % n : 1, 0);
        }
        if (mode === 'quick')
          g = showQuick(
            g,
            g.names.map((_, j) => (j === g.leader ? -1 : 0)),
          );
        assert.equal(g.phase, 'ready');
        assert.throws(() => nextParty(g));
        g = revealParty(g);
        assert.throws(() => revealParty(g));
        g = nextParty(g);
      }
      assert.equal(g.phase, 'end');
      assert.throws(() => nextParty(g));
      assert.throws(() => openParty(g));
    }
  }
});
