import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start, openTurn, submit, reveal, next, type Card, type Game } from '../src/game.ts';

function cards(length = 24): Card[] {
  return Array.from({ length }, (_, i) => ({
    id: String(i),
    category: 'Próba',
    question: 'Pytanie ' + i,
    answers: ['A', 'B', 'C'],
  }));
}

function play(game: Game, answer: number, param: number) {
  return submit(openTurn(game), answer, param);
}

test('Start zachowuje kolejność i tworzy własną kopię kart i graczy', () => {
  const roster = ['  Ada', 'Wojtek '];
  const source = cards();
  const game = start(roster, source, 2);
  roster.reverse();
  source[0]!.answers[1] = 'Zmiana w arkuszu';
  source[1]!.question = 'Inna karta';
  assert.deepEqual(game.names, ['Ada', 'Wojtek']);
  assert.deepEqual(game.cards, cards(4));
  assert.deepEqual(game.scores, [10, 10]);
  assert.equal(game.pool, 20);
  assert.equal(game.withAlly, false);
  assert.deepEqual(game.votes, [null, null]);
  assert.equal(game.phase, 'pass');
});

test('Błędny skład, liczba kolejek lub talia uniemożliwiają start', () => {
  const deck = cards();
  const names = ['Ada', 'Łukasz'];
  for (const roster of [[], ['A'], ['A', ' '], [' ŁuKaSz ', 'łukasz'], Array.from('123456789')]) {
    assert.throws(() => start(roster, deck, 1));
  }
  for (const n of [0, -1, 4, 1.5, NaN]) assert.throws(() => start(names, deck, n));
  assert.throws(() => start(names, cards(3), 2));
  deck[0]!.answers = ['A', 'B'];
  assert.throws(() => start(names, deck, 1));
  deck[0]!.answers = ['A', 'B', '   '];
  assert.throws(() => start(names, deck, 1));
});

test('Głosy nie zmieniają wyniku przed odsłonięciem. Sojusz daje punkt każdej ze stron', () => {
  const initial = start(['Ada', 'Kasia', 'Michał', 'Ania'], cards(), 1, true);
  const chosen = play(initial, 0, 3);
  const first = play(chosen, 0, 1);
  const second = play(first, 1, 2);
  const ready = play(second, 0, 2);
  assert.equal(initial.answer, null);
  assert.equal(first.votes[2], null);
  assert.equal(ready.phase, 'ready');
  assert.deepEqual(ready.scores, [10, 10, 10, 10]);
  assert.equal(ready.pool, 40);
  assert.deepEqual(ready.deltas, [0, 0, 0, 0]);
  const shown = reveal(ready);
  assert.deepEqual(shown.deltas, [3, 1, -2, 3]);
  assert.deepEqual(shown.scores, [13, 11, 8, 13]);
  assert.equal(shown.pool, 35);
  assert.deepEqual(ready.scores, [10, 10, 10, 10]);
  const fresh = next(shown);
  assert.equal(fresh.leader, 1);
  assert.equal(fresh.actor, 1);
  assert.equal(fresh.index, 1);
  assert.equal(fresh.answer, null);
  assert.equal(fresh.ally, null);
  assert.deepEqual(fresh.deltas, [0, 0, 0, 0]);
  assert.deepEqual(fresh.votes, [null, null, null, null]);
  assert.deepEqual(fresh.scores, shown.scores);
  assert.equal(fresh.pool, 35);
  assert.equal(fresh.withAlly, true);
});

test('Pudło sojusznika nie zmienia zwykłej punktacji pozostałych graczy', () => {
  const game = start(['Ada', 'Basia', 'Czarek'], cards(), 1, true);
  const ready = play(play(play(game, 2, 2), 2, 2), 0, 1);
  assert.deepEqual(reveal(ready).deltas, [1, 2, -1]);
});

test('Nie można ominąć kolejki, obstawić błędnej wartości ani rozliczyć karty ponownie', () => {
  const g = start(['Ada', 'Wojtek'], cards(), 1, true);
  assert.throws(() => submit(g, 1, 1));
  assert.throws(() => reveal(g));
  const picking = openTurn(g);
  assert.throws(() => openTurn(picking));
  for (const bad of [0, 1.5, -1, 2, NaN]) assert.throws(() => submit(picking, 1, bad));
  for (const bad of [-1, 1.5, 3, NaN]) assert.throws(() => submit(picking, bad, 1));
  const waiting = submit(picking, 2, 1);
  assert.throws(() => reveal(waiting));
  for (const bad of [0, 1.5, 3, -1, NaN]) assert.throws(() => play(waiting, 1, bad));
  const ready = play(waiting, 2, 1);
  assert.throws(() => next(ready));
  assert.throws(() => openTurn(ready));
  const shown = reveal(ready);
  assert.throws(() => reveal(shown));
  assert.throws(() => submit(shown, 0, 1));
});

test('Bez sojuszy liczy się tylko stawka i liczba trafień. Pudła zasilają pulę', () => {
  const g = start(['Ada', 'Basia', 'Czarek'], cards(), 1);
  const leader = play(g, 1, 1);
  assert.equal(leader.ally, null);
  const shown = reveal(play(play(leader, 1, 2), 0, 1));
  assert.deepEqual(shown.deltas, [1, 2, -1]);
  assert.deepEqual(shown.scores, [11, 12, 9]);
  assert.equal(shown.pool, 28);
  const second = reveal(play(play(play(next(shown), 2, -1), 0, 1), 1, 2));
  assert.deepEqual(second.deltas, [-2, 0, -1]);
  assert.equal(second.pool, 31);
});

test('Po wyczerpaniu puli każdy kończy obieg i otrzymuje pełną wypłatę', () => {
  const names = Array.from('ABCDEF');
  let g = start(names, cards(), 3);
  for (let index = 0; index < names.length; index++) {
    g = play(g, 0, -1);
    for (let step = 1; step < names.length; step++) {
      g = play(g, index === 5 ? 2 : 0, index === 0 && step === 1 ? 1 : 2);
    }
    const shown = reveal(g);
    assert.equal(shown.pool, [46, 31, 16, 1, 0, 0][index]);
    if (index === 4) assert.deepEqual(shown.deltas, [2, 2, 2, 2, 5, 2]);
    g = next(shown);
    assert.equal(g.phase, index === 5 ? 'end' : 'pass');
  }
  assert.equal(g.index, 5);
});

test('Przy 1 lub 0 żetonów stawka wynosi 1. Bez żetonów można wrócić do gry', () => {
  const before = start(['Ada', 'Basia'], cards(), 3);
  for (const balance of [1, 0]) {
    const bet = play({ ...before, scores: [10, balance] }, 1, 0);
    assert.throws(() => play(bet, 1, 2));
    const wrong = reveal(play(bet, 0, 1));
    assert.equal(wrong.scores[1], 0);
    assert.equal(wrong.pool, 20 + balance);
    const correct = reveal(play(bet, 1, 1));
    assert.equal(correct.scores[1], balance + 1);
    assert.equal(correct.pool, 18);
  }
});

test('Każdy jest liderem tyle samo razy. Bez żetonów też można grać, remis jest możliwy', () => {
  for (let count = 2; count <= 8; count++) {
    for (const cycles of [1, 2, 3]) {
      const names = Array.from({ length: count }, (_, i) => 'Gracz ' + i);
      let g = start(names, cards(), cycles);
      for (let index = 0; index < count * cycles; index++) {
        assert.equal(g.index, index);
        assert.equal(g.leader, index % count);
        for (let step = 0; step < count; step++) {
          assert.equal(g.actor, (index + step) % count);
          assert.equal(g.phase, 'pass');
          g = step === 0 ? play(g, 0, -1) : play(g, 1, g.scores[g.actor]! >= 2 ? 2 : 1);
        }
        assert.equal(g.phase, 'ready');
        g = next(reveal(g));
      }
      assert.equal(g.phase, 'end');
      const expected = Math.max(0, 10 - (count - 1) * cycles * 2);
      assert.deepEqual(
        g.scores,
        names.map(() => expected),
      );
      assert.equal(g.pool, (20 - expected) * count);
      assert.throws(() => next(g));
      assert.throws(() => openTurn(g));
    }
  }
});
