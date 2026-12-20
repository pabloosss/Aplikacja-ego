import type { Card } from './game.ts';

export type PartyMode = 'who' | 'bluff' | 'duo' | 'majority' | 'quick';

export type Party = {
  mode: PartyMode;
  names: string[];
  cards: Card[];
  index: number;
  actor: number;
  leader: number;
  phase: 'pass' | 'pick' | 'ready' | 'reveal' | 'end' | 'show';
  scores: number[];
  deltas: number[];
  choices: (number | null)[];
  predictions: (number | null)[];
  hits: number;
  twins: number;
};

function requirePhase(g: Party, phase: Party['phase']) {
  if (g.phase !== phase) throw new Error('Nie można wykonać tej akcji na tym etapie gry.');
}

function beginCard(
  table: Pick<Party, 'mode' | 'names' | 'cards' | 'scores' | 'hits' | 'twins'>,
  index: number,
): Party {
  const { mode, names, cards, scores, hits, twins } = table;
  const leader = index % names.length;
  return {
    mode,
    names,
    cards,
    scores,
    hits,
    twins,
    index,
    leader,
    actor: leader,
    phase: 'pass',
    choices: names.map(() => null),
    predictions: names.map(() => null),
    deltas: names.map(() => 0),
  };
}

export function startParty(mode: PartyMode, names: string[], cards: Card[], cycles: number): Party {
  if (!['who', 'bluff', 'duo', 'majority', 'quick'].includes(mode)) {
    throw new Error('Nieznany tryb rozgrywki.');
  }
  const players = names.map((name) => name.trim());
  if (mode === 'duo' && players.length !== 2) throw new Error('W tym trybie grają dwie osoby.');
  const min = mode === 'majority' || mode === 'who' ? 3 : 2;
  if (players.length < min || players.length > 8) {
    throw new Error('W tym trybie potrzeba od ' + min + ' do 8 osób.');
  }
  const distinct = new Set(players.map((name) => name.normalize().toLowerCase()));
  if (players.includes('') || distinct.size !== players.length) {
    throw new Error('Każdy gracz musi mieć inny, niepusty nick.');
  }
  if (![1, 2, 3].includes(cycles)) throw new Error('Wybierz od 1 do 3 kolejek.');
  const count = players.length * cycles * (mode === 'duo' ? 2 : 1);
  if (cards.length < count) {
    throw new Error('Za mało kart. Dodaj kategorię lub zmniejsz liczbę kolejek.');
  }
  const deck = cards.slice(0, count).map((card) => {
    const answers = Array.from(card.answers, (answer) => answer.trim());
    if (!card.question.trim()) throw new Error('Każda karta musi zawierać pytanie.');
    if (mode === 'who') {
      if (answers.length) throw new Error('W tym trybie wybierasz gracza zamiast odpowiedzi.');
    } else if (
      answers.length !== 3 ||
      answers.includes('') ||
      new Set(answers.map((answer) => answer.toLowerCase())).size !== 3
    ) {
      throw new Error('Każda karta musi zawierać trzy różne odpowiedzi.');
    }
    return { ...card, answers };
  });
  return beginCard(
    { mode, names: players, cards: deck, scores: players.map(() => 0), hits: 0, twins: 0 },
    0,
  );
}

export function openParty(g: Party): Party {
  requirePhase(g, 'pass');
  return { ...g, phase: 'pick' };
}

function validIndex(value: number, size: number) {
  return Number.isInteger(value) && value >= 0 && value < size;
}

export function cast(g: Party, choice: number, prediction?: number): Party {
  requirePhase(g, 'pick');
  const { mode, names, leader, actor } = g;
  const votingOnBluff = mode === 'bluff' && actor !== leader;
  if (mode === 'who') {
    if (!validIndex(choice, names.length) || choice === actor) {
      throw new Error('Wskaż inną osobę.');
    }
  } else if (!validIndex(choice, votingOnBluff ? 2 : 3)) {
    throw new Error('Wybierz jedną z dostępnych odpowiedzi.');
  }
  const choices = [...g.choices];
  const predictions = [...g.predictions];
  choices[actor] = choice;
  if (mode === 'duo' || mode === 'majority' || (mode === 'bluff' && actor === leader)) {
    if (prediction === undefined || !validIndex(prediction, 3)) {
      throw new Error('Wybierz drugą odpowiedź.');
    }
    // W blefie gracz prowadzący decyduje, którą odpowiedź pokaże ekipie.
    predictions[actor] = prediction;
  }
  const saved = { ...g, choices, predictions };
  if (mode === 'quick') return { ...saved, phase: 'show' };
  const following = (actor + 1) % names.length;
  return following === leader
    ? { ...saved, phase: 'ready' }
    : { ...saved, actor: following, phase: 'pass' };
}

export function showQuick(g: Party, guesses: number[]): Party {
  requirePhase(g, 'show');
  if (g.mode !== 'quick' || guesses.length !== g.names.length || guesses[g.leader] !== -1) {
    throw new Error('Zaznacz typy wszystkich osób poza prowadzącym.');
  }
  const choices = g.names.map((_, i) => {
    if (i === g.leader) return g.choices[i]!;
    if (!validIndex(guesses[i]!, 3)) throw new Error('Brakuje odpowiedzi gracza ' + g.names[i] + '.');
    return guesses[i]!;
  });
  return { ...g, choices, phase: 'ready' };
}

export function majorityPoints(choices: (number | null)[], actor: number, prediction: number): number {
  if (!validIndex(actor, choices.length) || !validIndex(prediction, 3)) {
    throw new Error('Błędny gracz lub typ odpowiedzi.');
  }
  const counts = [0, 0, 0];
  choices.forEach((value, i) => {
    if (value === null || i === actor) return;
    if (!validIndex(value, 3)) throw new Error('Nieprawidłowa odpowiedź.');
    counts[value] = counts[value]! + 1;
  });
  const max = Math.max(...counts);
  if (!max || counts[prediction] !== max) return 0;
  return counts.filter((n) => n === max).length === 1 ? 2 : 1;
}

export function revealParty(g: Party): Party {
  requirePhase(g, 'ready');
  const { mode, choices, predictions, leader } = g;
  const deltas = g.names.map(() => 0);
  let { hits, twins } = g;
  for (const [i, choice] of choices.entries()) {
    if (choice === null) throw new Error('Brakuje głosu.');
    switch (mode) {
      case 'who':
        deltas[choice] = deltas[choice]! + 1;
        break;
      case 'bluff': {
        if (i === leader) break;
        const truth = choices[leader] === predictions[leader] ? 0 : 1;
        const winner = choice === truth ? i : leader;
        deltas[winner] = deltas[winner]! + 1;
        break;
      }
      case 'duo':
        if (predictions[i] === choices[1 - i]) {
          deltas[i] = 1;
          hits++;
        }
        break;
      case 'majority':
        deltas[i] = majorityPoints(choices, i, predictions[i]!);
        break;
      case 'quick':
        if (i !== leader && choice === choices[leader]) {
          deltas[i] = 2;
          deltas[leader] = deltas[leader]! + 1;
        }
        break;
    }
  }
  if (mode === 'duo' && choices[0] === choices[1]) twins++;
  const scores = g.scores.map((value, i) => value + deltas[i]!);
  return { ...g, phase: 'reveal', deltas, scores, hits, twins };
}

export function nextParty(g: Party): Party {
  requirePhase(g, 'reveal');
  return g.index + 1 === g.cards.length ? { ...g, phase: 'end' } : beginCard(g, g.index + 1);
}
