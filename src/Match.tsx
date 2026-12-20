import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, View } from 'react-native';
import { Art, Icon } from './Art';
import { Badge, Btn, Chip, CircleButton, Message, T, ink, lime, s, white } from './ui';
import { openTurn, submit, reveal, next, type Game } from './game';

type Props = {
  g: Game;
  update: (game: Game) => void;
  exit: () => void;
  rematch: () => void;
  switchMode: () => void;
  notice: string;
  working: boolean;
};

function PickChoice({ g, update }: PickProps) {
  const card = g.cards[g.index];
  const leading = g.actor === g.leader;
  const [picked, setPicked] = useState(-1);
  const [extra, setExtra] = useState(-1);
  const needsExtra = !leading || g.withAlly;
  const balance = g.scores[g.actor];
  return (
    <>
      <View style={s.gap}>
        <T style={s.bold}>
          {g.names[g.actor]} · {leading ? 'Przeczytaj kartę na głos' : 'Zgadnij odpowiedź'}
        </T>
        {!leading && <T style={s.sub}>Na pytanie odpowiada {g.names[g.leader]}.</T>}
        <View style={s.pop}>
          <T style={s.label}>{card.category}</T>
          <T style={s.h2}>{card.question}</T>
        </View>
        {card.answers.map((answer, i) => (
          <Pressable
            key={i}
            accessibilityRole="button"
            accessibilityState={{ selected: picked === i }}
            onPress={() => setPicked(i)}
            style={({ pressed }) => [
              s.row,
              {
                backgroundColor: picked === i ? lime : white,
                borderColor: ink,
                borderWidth: 1.6,
                borderRadius: 17,
                padding: 12,
                opacity: pressed ? 0.7 : 1,
              },
            ]}
          >
            <Badge i={i} text={'ABC'[i]} />
            <T style={[s.grow, s.bold]}>{answer}</T>
            {picked === i && <Icon name="check" />}
          </Pressable>
        ))}
      </View>
      {needsExtra && (
        <View style={s.gap}>
          <T style={s.h2}>{leading ? 'Kto Cię rozgryzie?' : 'Ile stawiasz?'}</T>
          <View style={s.wrap}>
            {leading
              ? g.names.map(
                  (n, i) =>
                    i !== g.leader && (
                      <Chip key={i} label={n} on={extra === i} action={() => setExtra(i)} />
                    ),
                )
              : [1, 2].map((n) => (
                  <Chip
                    key={n}
                    flex
                    label={n === 1 ? '1 żeton' : '2 żetony'}
                    disabled={n === 2 && balance < 2}
                    on={extra === n}
                    action={() => setExtra(n)}
                  />
                ))}
          </View>
          <T style={s.sub}>
            {leading
              ? 'Wybierz sojusznika. Gdy trafi, oboje dostaniecie po dodatkowym żetonie.'
              : balance === 0
                ? 'Ostatnia szansa. Przy trafieniu odzyskasz żeton, a przy pudle zostajesz na zerze.'
                : 'Masz ' + balance + ' żet. Za trafienie zyskujesz stawkę, za pudło ją tracisz.'}
          </T>
        </View>
      )}
      <Btn
        label="Zatwierdź i ukryj"
        kind="lime"
        icon="lock"
        disabled={picked === -1 || (needsExtra && extra === -1)}
        action={() => update(submit(g, picked, extra))}
      />
    </>
  );
}
type PickProps = Pick<Props, 'g' | 'update'>;
function Results({ g, update }: PickProps) {
  const card = g.cards[g.index];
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
  const finished =
    g.index + 1 === g.cards.length || (g.pool === 0 && (g.index + 1) % g.names.length === 0);
  return (
    <>
      <Animated.View
        style={[
          s.pop,
          {
            backgroundColor: lime,
            transform: [{ scale: anim.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] }) }],
          },
        ]}
      >
        <T style={s.label}>Wybór · {g.names[g.leader]}</T>
        <T>{card.question}</T>
        <T style={s.h2}>
          {'ABC'[g.answer!]}. {card.answers[g.answer!]}
        </T>
      </Animated.View>
      <View style={s.gap}>
        <T style={s.label}>Rozliczenie żetonów</T>
        {g.names.map((name, i) => {
          const vote = g.votes[i],
            diff = g.deltas[i];
          return (
            <View style={s.row} key={i}>
              <Badge i={i} text={name.charAt(0).toUpperCase()} />
              <View style={s.grow}>
                <T style={s.bold}>{name}</T>
                <T style={s.sub}>
                  {!vote
                    ? 'Czyta kartę'
                    : 'Typ ' +
                      'ABC'[vote.answer] +
                      ' · stawka ' +
                      vote.stake +
                      (i === g.ally ? ' · sojusz' : '')}
                </T>
              </View>
              <T style={[s.bold, { color: diff < 0 ? '#AC353A' : '#186248' }]}>
                {diff > 0 ? '+' : ''}
                {diff}
              </T>
              <View style={[s.row, { gap: 4, minWidth: 51, justifyContent: 'flex-end' }]}>
                <T style={s.bold}>{g.scores[i]}</T>
                <Icon name="coin" size={18} />
              </View>
            </View>
          );
        })}
      </View>
      {g.pool === 0 && !finished && (
        <T style={s.sub}>Pula jest pusta. Dokończcie kolejkę, każdy dostanie swoją wygraną.</T>
      )}
      <Btn
        label={finished ? 'Pokaż wyniki' : 'Kolejna karta'}
        action={() => update(next(g))}
        icon="arrow"
        kind="lime"
      />
    </>
  );
}

export function Match({ g, update, exit, rematch, switchMode, notice, working }: Props) {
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
  if (g.phase === 'end') {
    const rank = g.names
      .map((name, i) => ({ name, i, total: g.scores[i] }))
      .sort((a, b) => b.total - a.total);
    const winners = rank.filter((p) => p.total === rank[0].total);
    return (
      <>
        <View style={[s.pop, { alignItems: 'center', backgroundColor: '#F7CF68' }]}>
          <T style={s.label}>{winners.length > 1 ? 'Remis na szczycie' : 'Wygrywa'}</T>
          <T style={[s.h1, s.center]}>{winners.map((w) => w.name).join(', ')}</T>
          <Art compact />
        </View>
        <T style={s.h2}>
          Wyniki · {g.index + 1} / {g.cards.length}
        </T>
        {rank.map((p) => (
          <View key={p.i} style={s.row}>
            <Badge i={p.i} text={String(rank.findIndex((r) => r.total === p.total) + 1)} />
            <T style={[s.bold, s.grow]}>{p.name}</T>
            <T style={s.bold}>{p.total}</T>
            <Icon name="coin" />
          </View>
        ))}
        <Message text={notice} error />
        <Btn
          label={working ? 'Pobieram karty…' : 'Rewanż'}
          icon="sync"
          disabled={working}
          action={rematch}
          kind="lime"
        />
        <Btn label="Zmień tryb" icon="cards" action={switchMode} disabled={working} kind="light" />
        <Btn label="Wróć do menu" action={exit} disabled={working} kind="plain" />
      </>
    );
  }
  return (
    <>
      <View style={s.gap}>
        <View style={s.row}>
          <CircleButton label="Przerwij grę" name="close" action={() => setQuit(true)} />
          <T style={[s.label, s.grow]}>
            Karta {g.index + 1} / {g.cards.length}
          </T>
          <Icon name="coin" />
          <T style={s.bold}>Pula {g.pool}</T>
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
        <>
          <View
            style={[
              s.pop,
              {
                backgroundColor: g.phase === 'pass' ? '#C5B6FF' : '#FFD676',
                gap: 6,
                paddingVertical: 27,
              },
            ]}
          >
            <T style={[s.label, s.center]}>
              {g.phase === 'pass' ? 'Telefon przejmuje' : 'Typy zapisane'}
            </T>
            <T style={[s.h1, s.center]}>{g.phase === 'pass' ? g.names[g.actor] : 'Czas na odkrycie!'}</T>
            <Art compact />
            <T style={[s.center, s.bold]}>
              {g.phase === 'ready'
                ? 'Połóż telefon na środku stołu.'
                : g.actor === g.leader
                  ? 'Twoja karta. Przeczytasz pytanie i odpowiedzi na głos.'
                  : 'Twoja kolej na tajny zakład.'}
            </T>
          </View>
          {g.phase === 'pass' && g.index === 0 && g.actor === g.leader && <Message text={notice} />}
          {g.phase === 'pass' ? (
            <Btn label="Mam telefon" icon="lock" kind="lime" action={() => update(openTurn(g))} />
          ) : (
            <Btn label="Odkryj odpowiedź" icon="arrow" kind="lime" action={() => update(reveal(g))} />
          )}
        </>
      )}
      {g.phase === 'pick' && <PickChoice key={g.actor} g={g} update={update} />}
      {g.phase === 'reveal' && <Results g={g} update={update} />}
    </>
  );
}
