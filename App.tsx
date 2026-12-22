import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import Svg, { G, Path, Rect, Ellipse } from 'react-native-svg';
import { useFonts } from 'expo-font';
import { DMSans_500Medium } from '@expo-google-fonts/dm-sans/500Medium';
import { DMSans_700Bold } from '@expo-google-fonts/dm-sans/700Bold';
import { Unbounded_800ExtraBold } from '@expo-google-fonts/unbounded/800ExtraBold';

import { Badge, Btn, Chip, CircleButton, Header, Message, T, ink, paper, s } from './src/ui';
import { DeckScreen } from './src/DeckScreen';
import { Match } from './src/Match';
import { start, type Game } from './src/game';
import { filterCards, orderCards } from './src/deck';
import { useDeck } from './src/useDeck';

import { ModePicker, modes, playersFor, type Mode } from './src/Modes';
import { ModeArt } from './src/ModeArt';
import { PartyMatch } from './src/PartyMatch';
import { startParty, type Party } from './src/party';
import prompts from './src/who.json';

const nominations = prompts.map((item) => ({ ...item, answers: [] }));
type Screen = 'home' | 'modes' | 'setup' | 'rules' | 'deck' | 'game';

function AppBody() {
  const [fonts, err] = useFonts({
    Display: Unbounded_800ExtraBold,
    DM: DMSans_500Medium,
    Bold: DMSans_700Bold,
  });
  const [page, setPage] = useState<Screen>('home');
  const [game, setGame] = useState<Game | Party | null>(null);
  const [names, setNames] = useState(['', '', '']);
  const [cycles, setCycles] = useState(2);
  const [mode, setMode] = useState<Mode>('bets');
  const [excluded, setExcluded] = useState<string[]>([]);
  const [onlyNew, setOnlyNew] = useState(false);
  const [notice, setNotice] = useState('');
  const deck = useDeck();
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const starting = useRef(false);
  const { width, height } = useWindowDimensions();
  const current = modes[mode];
  const roster = names.slice(0, current.max);
  const count = roster.length * cycles * (mode === 'duo' ? 2 : 1);
  const source = mode === 'who' ? nominations : deck.source.cards;
  const categories = Array.from(new Set(source.map((c) => c.category)));
  const builtIn = mode === 'who' || deck.source.mode === 'local';
  const active = filterCards(source, excluded, builtIn && onlyNew);
  const titleSize = Math.min(48, Math.round((width - 44) / 7.7));
  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [page, game?.index, game?.phase]);
  function go(p: Screen) {
    setPage(p);
    setNotice('');
    deck.tell('');
    if (p === 'home' || p === 'modes') setGame(null);
  }
  function choose(id: Mode) {
    if ((mode === 'who') !== (id === 'who')) setExcluded([]);
    if (names.length < modes[id].min) setNames([...names, '']);
    setMode(id);
    go('setup');
  }
  async function begin() {
    if (starting.current) return;
    const players = roster.map((n, i) => n.trim() || 'Gracz ' + (i + 1));
    if (new Set(players.map((s) => s.normalize().toLowerCase())).size !== players.length) {
      setNotice('To imię już jest na liście. Dopisz inicjał albo podaj ksywkę.');
      return;
    }
    starting.current = true;
    setNotice('');
    try {
      const changed =
        mode !== 'who' && deck.source.mode === 'google'
          ? await deck.change('google', deck.source.url)
          : deck.source;
      const available =
        mode !== 'who' && changed && changed !== deck.source
          ? filterCards(changed.cards, excluded, false)
          : active;
      const ordered = orderCards(available, deck.history.current);
      const g =
        mode === 'bets' || mode === 'ally'
          ? start(players, ordered, cycles, mode === 'ally')
          : startParty(mode, players, ordered, cycles);
      setGame(g);
      setPage('game');
      setNotice(
        changed
          ? ''
          : deck.source.saved
            ? 'Nie udało się odświeżyć pytań. Gracie z ostatniej kopii.'
            : 'Bez połączenia. Gracie z talią startową.',
      );
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Nie udało się rozpocząć partii.');
    } finally {
      starting.current = false;
    }
  }
  function advance(g: Game | Party) {
    if (g.phase === 'reveal') deck.remember(g.cards[g.index].id);
    if (g.phase === 'reveal') setNotice('');
    setGame(g);
  }
  if ((!fonts && !err) || !deck.loaded)
    return (
      <View style={[s.grow, { justifyContent: 'center' }]}>
        <ActivityIndicator color={ink} />
      </View>
    );
  const home = page === 'home';
  return (
    <View style={[s.grow, { backgroundColor: paper }]}>
      <SafeAreaView style={s.grow}>
        <StatusBar style="dark" />
        <KeyboardAvoidingView style={s.grow} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView
            ref={scroll}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            style={s.grow}
            contentContainerStyle={{
              flexGrow: 1,
              alignItems: 'center',
              justifyContent:
                home || (page === 'game' && game?.phase !== 'pick') ? 'center' : 'flex-start',
            }}
          >
            <View
              style={{
                width: '100%',
                maxWidth: page === 'modes' && width >= 800 ? 940 : 500,
                paddingHorizontal: width < 360 ? 15 : 22,
                paddingVertical: 20,
                gap: home ? 15 : 19,
              }}
            >
              {home && (
                <>
                  <View style={{ alignItems: 'center', gap: 5 }}>
                    <T style={[s.label, { color: '#49655C' }]}>2–8 osób   /   1 telefon</T>
                    <T accessibilityRole="header" style={[s.h1, s.center, {
                      fontSize: titleSize, lineHeight: titleSize * 1.12, letterSpacing: -1.8,
                    }]}>
                      Na ile mnie{'\n'}<T style={{ fontFamily: 'Display', fontSize: titleSize,
                        lineHeight: titleSize * 1.12, color: '#C33822' }}>znasz?</T>
                    </T>
                  </View>
                  <Cover height={Math.min(280, width * 0.72, Math.max(150, height * 0.32))} />
                  <Btn label="Nowa gra" icon="arrow" action={() => go('modes')} />
                  <View style={s.row}>
                    <View style={s.grow}>
                      <Btn kind="plain" label="Talie" icon="cards" action={() => go('deck')} />
                    </View>
                    <View style={{ height: 22, width: 1, backgroundColor: '#C6C7BB' }} />
                    <View style={s.grow}>
                      <Btn kind="plain" label="Jak grać?" icon="help" action={() => go('rules')} />
                    </View>
                  </View>
                  <Message text={deck.message} error={deck.bad} />
                </>
              )}
              {(page === 'rules' || page === 'modes') && (
                <ModePicker choose={choose} back={() => go('home')} info={page === 'rules'} />
              )}
              {page === 'deck' && (
                <DeckScreen
                  deck={deck}
                  back={() => {
                    setExcluded([]);
                    go('home');
                  }}
                />
              )}
              {page === 'setup' && (
                <View pointerEvents={deck.busy ? 'none' : 'auto'} style={{ gap: 19 }}>
                  <Header title={current.title} back={() => go('modes')} />
                  <View style={[s.pop, { backgroundColor: current.color, padding: 14, gap: 8 }]}>
                    <View style={s.row}>
                      <ModeArt mode={mode} size={49} />
                      <View style={s.grow}>
                        <T style={s.label}>{playersFor(mode)}</T>
                        <T style={s.bold}>{current.hint}</T>
                      </View>
                    </View>
                    <T style={{ fontSize: 14, lineHeight: 19 }}>{current.rules}</T>
                  </View>
                  <View style={s.gap}>
                    <T style={s.h1}>Kto gra?</T>
                    <T style={s.sub}>Wpiszcie imiona lub ksywki. Możecie też zostawić tak, jak jest.</T>
                    {roster.map((name, i) => (
                      <View key={i} style={s.row}>
                        <Badge i={i} text={String(i + 1)} />
                        <TextInput
                          value={name}
                          onChangeText={(t) => setNames(names.map((prev, j) => (j === i ? t : prev)))}
                          style={[s.input, s.grow]}
                          autoCorrect={false}
                          placeholder={'Gracz ' + (i + 1)}
                          placeholderTextColor="#796E80"
                          accessibilityLabel={'Imię gracza ' + (i + 1)}
                          maxLength={18}
                        />
                        {roster.length > current.min && (
                          <CircleButton
                            label={'Usuń gracza ' + (i + 1)}
                            name="close"
                            action={() => setNames(names.filter((_, j) => i !== j))}
                          />
                        )}
                      </View>
                    ))}
                    {roster.length < current.max && (
                      <Btn
                        label="Dodaj gracza"
                        kind="light"
                        icon="plus"
                        action={() => setNames(names.concat(''))}
                      />
                    )}
                  </View>
                  <View style={s.gap}>
                    <T style={s.h2}>{mode === 'duo' ? 'Ile kart?' : 'Ile kolejek?'}</T>
                    <View style={s.row}>
                      {[1, 2, 3].map((n) => (
                        <Chip
                          key={n}
                          label={String(mode === 'duo' ? 4 * n : n)}
                          flex
                          on={n === cycles}
                          action={() => setCycles(n)}
                        />
                      ))}
                    </View>
                    {mode !== 'duo' && (
                      <T style={s.sub}>W każdej kolejce każdy czyta po jednej karcie.</T>
                    )}
                  </View>
                  <View style={s.gap}>
                    {builtIn && (
                      <>
                        <T style={s.h2}>Które karty?</T>
                        <View style={s.row}>
                          <Chip flex label="Wszystkie" on={!onlyNew} action={() => setOnlyNew(false)} />
                          <Chip flex label="Tylko nowe" on={onlyNew} action={() => setOnlyNew(true)} />
                        </View>
                        {onlyNew && (
                          <T style={s.sub}>Gracie wyłącznie kartami z ostatniej aktualizacji.</T>
                        )}
                      </>
                    )}
                    <T style={s.h2}>Kategorie</T>
                    <View style={s.wrap}>
                      {categories.map((cat) => (
                        <Chip
                          key={cat}
                          label={cat}
                          on={!excluded.includes(cat)}
                          action={() =>
                            setExcluded(
                              excluded.includes(cat)
                                ? excluded.filter((c) => c !== cat)
                                : [...excluded, cat],
                            )
                          }
                        />
                      ))}
                    </View>
                    <T style={s.sub}>
                      Dostępne karty: {active.length} · w partii: {count}
                    </T>
                  </View>
                  {mode === 'who' && (
                    <T style={s.sub}>
                      Ten tryb ma własną talię. Pytań do wyboru · {nominations.length}
                    </T>
                  )}

                  {active.length < count && (
                    <T style={s.sub}>Wybierz więcej kategorii lub skróć rozgrywkę.</T>
                  )}
                </View>
              )}
              {page === 'game' &&
                game &&
                ('mode' in game ? (
                  <PartyMatch
                    g={game}
                    update={advance}
                    exit={() => go('home')}
                    rematch={begin}
                    switchMode={() => go('modes')}
                    notice={notice}
                    working={deck.busy}
                  />
                ) : (
                  <Match
                    g={game}
                    update={advance}
                    exit={() => go('home')}
                    rematch={begin}
                    switchMode={() => go('modes')}
                    notice={notice}
                    working={deck.busy}
                  />
                ))}
            </View>
          </ScrollView>
          {page === 'setup' && (
            <View
              style={{
                width: '100%',
                maxWidth: 500,
                alignSelf: 'center',
                paddingHorizontal: width < 360 ? 15 : 22,
                paddingTop: 10,
                paddingBottom: 14,
                gap: 8,
                borderTopWidth: 1,
                borderTopColor: '#DCD4CB',
              }}
            >
              <Message error text={notice} />
              <Btn
                label={deck.busy ? 'Sprawdzam talię…' : 'Rozdaj karty'}
                disabled={deck.busy}
                kind="lime"
                icon="arrow"
                action={begin}
              />
            </View>
          )}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}
export default function App() {
  return (
    <SafeAreaProvider>
      <AppBody />
    </SafeAreaProvider>
  );
}

function Cover({ height }: { height: number }) {
  return (
    <Svg width="100%" height={height} viewBox="0 -14 340 262" accessible={false}>
      <Ellipse cx="170" cy="219" rx="114" ry="9" fill="#DDD8C8" />
      {[false, true].map((right) => (
        <G key={String(right)} transform={right ? 'translate(229 124) rotate(13)' : 'translate(111 120) rotate(-14)'}>
          <Rect x="-70" y="-94" width="140" height="194" rx="14" fill={ink} />
          <Rect x="-70" y="-98" width="140" height="194" rx="14"
            fill={right ? '#FF6041' : '#FFCF44'} stroke={ink} strokeWidth="3" />
          <G transform={right ? 'scale(-1 1)' : undefined}>
            <Path fill={ink} d="M-55 -70l8 -13 8 13-8 13zM55 70l-8 13-8-13 8-13z" />
            {[-17, 21].map(x => (
              <G key={x}>
                <Ellipse cx={x} cy="-14" rx="18" ry="29" fill={paper} stroke={ink} strokeWidth="3" />
                <Ellipse cx={x + 8} cy="-12" rx="9" ry="17" fill={ink} />
              </G>
            ))}
            <Path d={right ? 'M-29 34 Q-4 22 21 38' : 'M-31 24 Q-6 63 32 23'}
              stroke={ink} strokeWidth="5" strokeLinecap="round" fill="none" />
            <Path d={right ? 'M-39 -42l26 -10 M11 -54l25 10' : 'M-34 -49q12 -10 23 0 M10 -49q12 -10 23 0'}
              stroke={ink} strokeWidth="4" strokeLinecap="round" fill="none" />
          </G>
        </G>
      ))}
      <Path d="M161 12l-6 -13m15 12V-7m9 19 6 -13" stroke={ink} strokeWidth="4" strokeLinecap="round" />
    </Svg>
  );
}
