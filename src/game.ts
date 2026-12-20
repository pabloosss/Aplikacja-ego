export type Card = {
  id: string;
  category: string;
  question: string;
  answers: string[];
};

export type Game = {
  names: string[];
  scores: number[];
  withAlly: boolean;
  pool: number;
  cards: Card[];
  index: number;
  phase: 'pass' | 'pick' | 'ready' | 'reveal' | 'end';
  actor: number;
  leader: number;
  answer: number | null;
  ally: number | null;
  votes: ({ answer: number; stake: number } | null)[];
  deltas: number[];
};

function requirePhase(game: Game, expected: Game['phase']) {
  if (game.phase !== expected) {
    throw new Error('Nie można wykonać tej akcji na tym etapie gry.');
  }
}

function beginCard(
  table: Pick<Game, 'names' | 'cards' | 'scores' | 'pool' | 'withAlly'>,
  index: number,
): Game {
  const { names, cards, scores, pool, withAlly } = table;
  const leader = index % names.length;
  return {
    names,
    cards,
    scores,
    pool,
    withAlly,
    index,
    leader,
    actor: leader,
    phase: 'pass',
    answer: null,
    ally: null,
    votes: names.map(() => null),
    deltas: names.map(() => 0),
  };
}

export function start(names: string[], cards: Card[], cycles: number, withAlly = false): Game {
  const players = names.map((name) => name.trim());
  if (players.length < 2 || players.length > 8) {
    throw new Error('Do gry potrzeba od 2 do 8 osób.');
  }
  const distinct = new Set(players.map((name) => name.normalize().toLowerCase()));
  if (players.includes('') || distinct.size !== players.length) {
    throw new Error('Każdy gracz musi mieć inny, niepusty nick.');
  }
  if (![1, 2, 3].includes(cycles)) {
    throw new Error('Wybierz od 1 do 3 kolejek.');
  }
  const count = players.length * cycles;
  if (cards.length < count) {
    throw new Error('Za mało kart. Dodaj kategorię lub zmniejsz liczbę kolejek.');
  }
  // Zamrożenie składu talii na czas rozgrywki chroni ją przed zmianami w arkuszu.
  const deck = cards.slice(0, count).map((card) => {
    if (!card.question.trim() || card.answers.length !== 3 || card.answers.some((a) => !a.trim())) {
      throw new Error('Każda karta musi zawierać pytanie i trzy odpowiedzi.');
    }
    return { ...card, answers: [...card.answers] };
  });
  return beginCard(
    {
      names: players,
      cards: deck,
      scores: players.map(() => 10),
      pool: players.length * 10,
      withAlly,
    },
    0,
  );
}

export function openTurn(game: Game): Game {
  requirePhase(game, 'pass');
  return { ...game, phase: 'pick' };
}

export function submit(game: Game, answer: number, stakeOrAlly: number): Game {
  requirePhase(game, 'pick');
  if (![0, 1, 2].includes(answer)) {
    throw new Error('Wybierz jedną z trzech odpowiedzi.');
  }
  const { actor, leader, names } = game;
  const following = (actor + 1) % names.length;
  if (actor === leader) {
    if (
      game.withAlly &&
      (!Number.isInteger(stakeOrAlly) ||
        stakeOrAlly < 0 ||
        stakeOrAlly >= names.length ||
        stakeOrAlly === leader)
    ) {
      throw new Error('Wybierz innego gracza na sojusznika.');
    }
    const ally = game.withAlly ? stakeOrAlly : null;
    return { ...game, answer, ally, actor: following, phase: 'pass' };
  }
  if (stakeOrAlly !== 1 && stakeOrAlly !== 2) {
    throw new Error('Wybierz stawkę 1 lub 2.');
  }
  if (stakeOrAlly === 2 && game.scores[actor]! < 2) {
    throw new Error('Przy takim saldzie możesz zagrać tylko za 1 żeton.');
  }
  const votes = [...game.votes];
  votes[actor] = { answer, stake: stakeOrAlly };
  return following === leader
    ? { ...game, votes, phase: 'ready' }
    : { ...game, votes, actor: following, phase: 'pass' };
}

export function reveal(game: Game): Game {
  requirePhase(game, 'ready');
  const { votes, answer, ally, leader } = game;
  let leaderScore = 0;
  const deltas = votes.map((vote, player) => {
    if (!vote) return 0;
    if (vote.answer !== answer) return game.scores[player] === 0 ? 0 : -vote.stake;
    const bonus = player === ally ? 1 : 0;
    leaderScore += 1 + bonus;
    return vote.stake + bonus;
  });
  deltas[leader] = leaderScore;
  const scores = game.scores.map((score, i) => score + deltas[i]!);
  // Po wyczerpaniu puli dogrywamy bieżący obieg z gwarantowanymi wypłatami.
  const net = deltas.reduce((total, delta) => total + delta, 0);
  const pool = game.pool === 0 ? 0 : Math.max(0, game.pool - net);
  return { ...game, phase: 'reveal', deltas, scores, pool };
}

export function next(game: Game): Game {
  requirePhase(game, 'reveal');
  const following = game.index + 1;
  const lastCycle = game.pool === 0 && following % game.names.length === 0;
  if (following === game.cards.length || lastCycle) return { ...game, phase: 'end' };
  return beginCard(game, following);
}
