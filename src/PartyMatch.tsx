import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, View } from 'react-native';
import { Icon } from './Art';
import { ModeArt } from './ModeArt';
import { modes } from './Modes';
import { Badge, Btn, Chip, CircleButton, Message, T, ink, lime, s, white } from './ui';
import { cast, nextParty, openParty, revealParty, showQuick, type Party } from './party';

type Turn = { g: Party; update: (g: Party) => void };
type Props = Turn & {
  exit: () => void;
  rematch: () => void;
  switchMode: () => void;
  working: boolean;
  notice: string;
};

function option(index: number) {
  return 'ABC'[index];
}

function Question({ g }: { g: Party }) {
  const card = g.cards[g.index];
  return (
    <View style={[s.pop, { backgroundColor: modes[g.mode].color }]}>
      <T style={s.label}>{card.category}</T>
      <T style={s.h2}>{card.question}</T>
    </View>
  );
}

function Options({
  items,
  pick,
  selected,
  numbered = false,
  omit = -1,
}: {
  items: string[];
  pick: (i: number) => void;
  selected: number;
  numbered?: boolean;
  omit?: number;
}) {
  return (
    <View style={s.gap}>
      {items.map((item, i) => {
        if (i === omit) return null;
        const letter = omit >= 0 ? item.slice(0, 1).toUpperCase() : numbered ? String(i + 1) : option(i);
        const chosen = selected === i;
        return (
          <Pressable
            key={i}
            accessibilityRole="button"
            accessibilityLabel={omit >= 0 ? item : letter + '. ' + item}
            accessibilityState={{ selected: chosen }}
            onPress={() => pick(i)}
            style={({ pressed }) => [
              s.row,
              {
                backgroundColor: chosen ? lime : white,
                borderWidth: 1.6,
                borderColor: ink,
                borderRadius: 17,
                padding: 11,
                opacity: pressed ? 0.7 : 1,
              },
            ]}
          >
            <Badge i={i} text={letter} />
            <T style={[s.grow, s.bold]}>{item}</T>
            {chosen && <Icon name="check" />}
          </Pressable>
        );
      })}
    </View>
  );
}

function PrivateTurn({ g, update }: Turn) {
  const { mode, names, actor, leader } = g;
  const [picked, setPicked] = useState(-1);
  const [second, setSecond] = useState(-1);
  const bluffJury = mode === 'bluff' && actor !== leader;
  const needsSecond = mode === 'majority' || mode === 'duo' || (mode === 'bluff' && !bluffJury);
  const card = g.cards[g.index];
  const prompt =
    mode === 'who'
      ? 'Wskaż inną osobę'
      : bluffJury
        ? 'Wierzysz w tę wersję?'
        : mode === 'bluff'
          ? 'Twój prawdziwy wybór'
          : mode === 'quick'
            ? 'Przeczytaj pytanie i opcje'
            : 'Twoja odpowiedź';
  return (
    <>
      <View style={s.gap}>
        <T style={s.bold}>
          {names[actor]} · {prompt}
        </T>
        <Question g={g} />
        {bluffJury ? (
          <>
            <View style={s.panel}>
              <T style={s.label}>Deklaracja · {names[leader]}</T>
              <T style={s.h2}>{card.answers[g.predictions[leader]!]}</T>
            </View>
            <View style={s.row}>
              <Chip label="Prawda" flex on={picked === 0} action={() => setPicked(0)} />
              <Chip label="Blef" flex on={picked === 1} action={() => setPicked(1)} />
            </View>
          </>
        ) : (
          <Options
            items={mode === 'who' ? names : card.answers}
            pick={setPicked}
            selected={picked}
            omit={mode === 'who' ? actor : -1}
            numbered={mode === 'quick'}
          />
        )}
      </View>
      {needsSecond && (
        <View style={s.gap}>
          <T style={s.h2}>
            {mode === 'bluff'
              ? 'Co powiesz ekipie?'
              : mode === 'duo'
                ? 'Co wybierze ' + names[1 - actor] + '?'
                : 'Co wybierze reszta?'}
          </T>
          <View style={s.row}>
            {card.answers.map((_, i) => (
              <Chip key={i} label={option(i)} flex on={second === i} action={() => setSecond(i)} />
            ))}
          </View>
          <T style={s.sub}>
            {second < 0
              ? mode === 'bluff'
                ? 'Powtórz prawdziwą odpowiedź lub wybierz inną, żeby blefować.'
                : mode === 'duo'
                  ? 'Wskaż literę odpowiedzi drugiej osoby.'
                  : 'Typuj najpopularniejszą odpowiedź bez Twojego głosu.'
              : (mode === 'bluff' && picked >= 0
                  ? second === picked
                    ? 'Prawda'
                    : 'Blef'
                  : 'Twój typ') +
                ' · ' +
                card.answers[second]}
          </T>
        </View>
      )}
      {mode === 'who' && <T style={s.sub}>Po głosowaniu pokażemy wyłącznie liczbę wskazań.</T>}
      <Btn
        label="Zatwierdź i ukryj"
        kind="lime"
        icon="lock"
        disabled={picked < 0 || (needsSecond && second < 0)}
        action={() => update(cast(g, picked, needsSecond ? second : undefined))}
      />
    </>
  );
}

function QuickVote({ g, update }: Turn) {
  const [guesses, setGuesses] = useState(() => g.names.map(() => -1));
  const [count, setCount] = useState<number | null>(null);
  useEffect(() => {
    if (count === null || count === 0) return;
    const timer = setTimeout(() => setCount(count - 1), 850);
    return () => clearTimeout(timer);
  }, [count]);
  return (
    <>
      <View style={s.gap}>
        <Question g={g} />
        {g.cards[g.index].answers.map((answer, i) => (
          <View key={i} style={s.row}>
            <Badge i={i} text={String(i + 1)} />
            <T style={[s.bold, s.grow]}>{answer}</T>
          </View>
        ))}
      </View>
      {count === null ? (
        <View style={s.gap}>
          <T style={s.bold}>
            Wszyscy poza osobą czytającą pokazują 1, 2 albo 3 palce na wspólny sygnał.
          </T>
          <Btn label="Odliczaj" kind="lime" action={() => setCount(3)} />
        </View>
      ) : count > 0 ? (
        <T accessibilityLiveRegion="polite" style={[s.h1, s.center, { fontSize: 64, lineHeight: 88 }]}>
          {count}
        </T>
      ) : (
        <>
          <View style={s.gap}>
            <T style={[s.h2, s.center]}>Pokażcie palce!</T>
            <T style={s.sub}>{g.names[g.leader]} · Zaznacz, ile palców pokazuje każda osoba.</T>
            {g.names.map((name, i) =>
              i === g.leader ? null : (
                <View key={i} style={s.row}>
                  <T style={[s.bold, s.grow]}>{name}</T>
                  {[0, 1, 2].map((n) => (
                    <Pressable
                      key={n}
                      accessibilityRole="button"
                      accessibilityLabel={name + ' · ' + (n + 1)}
                      accessibilityState={{ selected: guesses[i] === n }}
                      style={[s.icon, { backgroundColor: guesses[i] === n ? lime : white }]}
                      onPress={() => setGuesses(guesses.map((a, j) => (j === i ? n : a)))}
                    >
                      <T style={s.bold}>{n + 1}</T>
                    </Pressable>
                  ))}
                </View>
              ),
            )}
          </View>
          <Btn
            label="Zapisz typy"
            kind="lime"
            disabled={guesses.some((v, i) => i !== g.leader && v === -1)}
            action={() => update(showQuick(g, guesses))}
          />
        </>
      )}
    </>
  );
}

function BetweenTurns({ g, update, notice }: Turn & { notice: string }) {
  const ready = g.phase === 'ready';
  const first = g.actor === g.leader;
  const claim = !ready && !first && g.mode === 'bluff';
  const tip = ready
    ? 'Połóż telefon na środku stołu.'
    : first
      ? 'Przeczytaj na głos ' + (g.mode === 'who' ? 'pytanie.' : 'pytanie i trzy odpowiedzi.')
      : g.mode === 'who'
        ? 'Zagłosuj tak, żeby nikt nie widział.'
        : g.mode === 'duo'
          ? 'Wybierz swoją odpowiedź i odgadnij drugą.'
          : g.mode === 'majority'
            ? 'Odpowiedz za siebie i obstaw wybór reszty.'
            : 'Zdecyduj, czy to blef.';
  return (
    <>
      <View
        style={[
          s.pop,
          { backgroundColor: modes[g.mode].color, alignItems: 'center', paddingVertical: 24 },
        ]}
      >
        <T style={[s.label, s.center]}>{ready ? 'Wszyscy gotowi' : 'Telefon przejmuje'}</T>
        <T style={[s.h1, s.center]}>{ready ? 'Odkrywamy?' : g.names[g.actor]}</T>
        <ModeArt mode={g.mode} size={claim ? 85 : 128} />
        {claim && (
          <View style={[s.panel, { alignSelf: 'stretch', gap: 6 }]}>
            <T style={s.label}>{g.names[g.leader]} mówi</T>
            <T style={s.h2}>{g.cards[g.index].answers[g.predictions[g.leader]!]}</T>
          </View>
        )}
        <T style={[s.bold, s.center]}>{tip}</T>
      </View>
      {first && !ready && g.index === 0 && <Message text={notice} />}
      <Btn
        label={!ready ? 'Mam telefon' : g.mode === 'who' ? 'Odkryj głosy' : 'Odkryj odpowiedzi'}
        kind="lime"
        icon={ready ? 'arrow' : 'lock'}
        action={() => update(ready ? revealParty(g) : openParty(g))}
      />
    </>
  );
}

function revealDetails(g: Party) {
  const { mode, choices, leader, predictions, deltas, names } = g;
  const card = g.cards[g.index];
  const answer = choices[leader]!;
  if (mode === 'who') {
    const top = Math.max(...deltas);
    const winners = names.filter((_, i) => deltas[i] === top);
    return {
      heading: winners.length === 1 ? 'Najwięcej głosów' : 'Remis w głosowaniu',
      result: winners.join(', '),
      note: card.question,
    };
  }
  if (mode === 'bluff') {
    return {
      heading: answer === predictions[leader] ? 'To była prawda!' : 'To był blef!',
      result: card.answers[answer],
      note: 'Deklaracja · ' + card.answers[predictions[leader]!],
    };
  }
  if (mode === 'duo') {
    const hits = deltas[0] + deltas[1];
    return {
      heading: 'Trafienia · ' + hits + ' / 2',
      result: ['Tym razem pudło!', 'Jedno trafienie!', 'Czytacie sobie w myślach!'][hits],
      note: card.question,
    };
  }
  if (mode === 'majority') {
    const counts = card.answers.map((_, i) => choices.filter((a) => a === i).length);
    return {
      heading: 'Głosy całej ekipy',
      result: counts.map((n, i) => option(i) + ' × ' + n).join('     '),
      note: 'Punktacja pomija własny głos. Za trafiony remis dostajesz jeden punkt.',
    };
  }
  return {
    heading: 'Wybór · ' + names[leader],
    result: answer + 1 + '. ' + card.answers[answer],
    note: card.question,
  };
}

function lineFor(g: Party, i: number) {
  const mine = g.choices[i]!,
    pred = g.predictions[i]!;
  if (g.mode === 'who') return 'Głosy na tej karcie';
  if (g.mode === 'quick') return (g.leader === i ? 'Wybór ' : 'Typ ') + (mine + 1);
  if (g.mode === 'bluff')
    return i === g.leader
      ? 'Liczba pomyłek ekipy · ' + g.deltas[i]
      : 'Typ · ' + (mine === 0 ? 'Prawda' : 'Blef');
  return 'Wybór ' + option(mine) + ' · typ ' + option(pred);
}

function PartyResult({ g, update }: Turn) {
  const { heading, result, note } = revealDetails(g);
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const motion = Animated.spring(anim, {
      toValue: 1,
      damping: 13,
      stiffness: 150,
      useNativeDriver: false,
    });
    motion.start();
    return () => motion.stop();
  }, [anim]);
  const showKey = g.mode === 'duo' || g.mode === 'majority';
  return (
    <>
      <Animated.View
        style={[
          s.pop,
          {
            backgroundColor: modes[g.mode].color,
            transform: [{ scale: anim.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] }) }],
          },
        ]}
      >
        <T style={s.label}>{heading}</T>
        <T style={s.h2}>{result}</T>
        <T>{note}</T>
      </Animated.View>
      {showKey && (
        <View style={s.gap}>
          {g.cards[g.index].answers.map((a, i) => (
            <T key={i} style={s.sub}>
              {option(i)}. {a}
            </T>
          ))}
        </View>
      )}
      <View style={s.gap}>
        <View style={s.row}>
          <T style={[s.label, s.grow]}>Wyniki</T>
          <T style={s.sub}>Karta / Suma</T>
        </View>
        {g.names.map((name, i) => (
          <View key={i} style={s.row}>
            <Badge i={i} text={name.charAt(0).toUpperCase()} />
            <View style={s.grow}>
              <T style={s.bold}>{name}</T>
              {g.mode === 'who' ? (
                <View style={[s.bar, { marginTop: 4 }]}>
                  <View
                    style={{
                      height: 7,
                      backgroundColor: '#7151D7',
                      width: `${(g.deltas[i] / (g.names.length - 1)) * 100}%`,
                    }}
                  />
                </View>
              ) : (
                <T style={s.sub}>{lineFor(g, i)}</T>
              )}
            </View>
            <T style={[s.bold, { color: g.deltas[i] ? '#126442' : '#635D6E' }]}>+{g.deltas[i]}</T>
            <T style={[s.bold, { minWidth: 42, textAlign: 'right' }]}>{g.scores[i]}</T>
          </View>
        ))}
      </View>
      <Btn
        label={g.index + 1 === g.cards.length ? 'Pokaż wyniki' : 'Kolejna karta'}
        icon="arrow"
        kind="lime"
        action={() => update(nextParty(g))}
      />
    </>
  );
}

function Final({ g, notice, working, rematch, exit, switchMode }: Props) {
  const rank = g.names
    .map((name, i) => ({ name, i, total: g.scores[i] }))
    .sort((a, b) => b.total - a.total);
  const winners = rank.filter((p) => p.total === rank[0].total);
  const duo = g.mode === 'duo';
  return (
    <>
      <View style={[s.pop, { backgroundColor: modes[g.mode].color, alignItems: 'center' }]}>
        <T style={[s.label, s.center]}>
          {duo ? 'Jak dobrze się znacie?' : winners.length > 1 ? 'Wspólna wygrana' : 'Wygrywa'}
        </T>
        <T style={[s.h1, s.center]}>
          {duo
            ? Math.round((100 * g.hits) / (2 * g.cards.length)) + '%'
            : winners.map((w) => w.name).join(', ')}
        </T>
        <ModeArt mode={g.mode} size={116} />
        {duo && (
          <>
            <T style={s.bold}>
              Trafione typy · {g.hits} / {2 * g.cards.length}
            </T>
            <T style={s.center}>
              Identyczne odpowiedzi · {g.twins} / {g.cards.length}
            </T>
          </>
        )}
      </View>
      <T style={s.h2}>{duo ? 'Kto kogo rozgryzł?' : 'Wyniki końcowe'}</T>
      {rank.map((p) => (
        <View key={p.i} style={s.row}>
          <Badge
            i={p.i}
            text={
              duo
                ? p.name.charAt(0).toUpperCase()
                : String(rank.findIndex((r) => r.total === p.total) + 1)
            }
          />
          <T style={[s.bold, s.grow]}>{p.name}</T>
          <T style={s.bold}>
            {p.total}
            {duo ? ' / ' + g.cards.length : ' pkt'}
          </T>
        </View>
      ))}
      <Message error text={notice} />
      <Btn
        label={working ? 'Pobieram karty…' : 'Rewanż'}
        icon="sync"
        action={rematch}
        disabled={working}
        kind="lime"
      />
      <Btn label="Zmień tryb" icon="cards" action={switchMode} disabled={working} kind="light" />
      <Btn label="Wróć do menu" action={exit} disabled={working} kind="plain" />
    </>
  );
}

export function PartyMatch(props: Props) {
  const { g, update, exit, notice } = props;
  const [quit, setQuit] = useState(false);
  if (quit)
    return (
      <>
        <T style={s.h1}>Przerwać partię?</T>
        <T>Wyniki tej partii przepadną.</T>
        <Btn kind="lime" label="Gram dalej" action={() => setQuit(false)} />
        <Btn kind="light" label="Zakończ partię" action={exit} />
      </>
    );
  if (g.phase === 'end') return <Final {...props} />;
  return (
    <>
      <View style={s.gap}>
        <View style={s.row}>
          <CircleButton label="Przerwij grę" name="close" action={() => setQuit(true)} />
          <T style={[s.grow, s.bold]}>{modes[g.mode].title}</T>
          <T style={s.label}>
            {g.index + 1} / {g.cards.length}
          </T>
        </View>
        <View style={s.bar}>
          <View
            style={{
              backgroundColor: '#7350DC',
              height: 7,
              width: `${((g.index + 1) / g.cards.length) * 100}%`,
            }}
          />
        </View>
      </View>
      {(g.phase === 'pass' || g.phase === 'ready') && (
        <BetweenTurns g={g} update={update} notice={notice} />
      )}
      {g.phase === 'pick' && <PrivateTurn key={g.actor} g={g} update={update} />}
      {g.phase === 'show' && <QuickVote g={g} update={update} />}
      {g.phase === 'reveal' && <PartyResult g={g} update={update} />}
    </>
  );
}
