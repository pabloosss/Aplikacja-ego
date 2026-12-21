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
import { LinearGradient } from 'expo-linear-gradient';
import { useFonts } from 'expo-font';
import { DMSans_500Medium } from '@expo-google-fonts/dm-sans/500Medium';
import { DMSans_700Bold } from '@expo-google-fonts/dm-sans/700Bold';
import { Unbounded_800ExtraBold } from '@expo-google-fonts/unbounded/800ExtraBold';
import { Art, Icon } from './src/Art';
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
  const titleSize = Math.min(41, Math.round((width - 44) / 8.6));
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
    <LinearGradient
      style={s.grow}
      colors={home ? ['#BDAAFF', '#D7C6FF', '#F9E8ED'] : ['#FDF8EF', paper]}
    >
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
                  <View style={[s.row, { justifyContent: 'center', gap: 6 }]}>
                    <Icon name="phone" size={17} />
                    <T style={[s.label, { letterSpacing: 1.1 }]}>Jeden telefon</T>
                    <T>·</T>
                    <Icon name="people" size={18} />
                    <T style={[s.label, { letterSpacing: 1.1 }]}>2–8 osób</T>
                  </View>
                  <View style={{ transform: [{ rotate: '-3deg' }] }}>
                    <T
                      style={[
                        s.h1,
                        s.center,
                        { fontSize: titleSize, lineHeight: titleSize * 1.14, letterSpacing: -1.6 },
                      ]}
                    >
                      NA ILE MNIE
                    </T>
                    <T
                      style={[
                        s.h1,
                        s.center,
                        {
                          fontSize: titleSize * 1.16,
                          lineHeight: titleSize * 1.33,
                          letterSpacing: -1.6,
                        },
                      ]}
                    >
                      ZNASZ?
                    </T>
                  </View>
                  <Art compact={height < 660} />
                  <T style={[s.center, s.bold, { fontSize: 17 }]}>
                    Kto z was wie,{'\n'}co wybierze reszta?
                  </T>
                  <Btn kind="lime" label="Nowa gra" icon="arrow" action={() => go('modes')} />
                  <View style={s.row}>
                    <View style={s.grow}>
                      <Btn kind="light" label="Talie" icon="cards" action={() => go('deck')} />
                    </View>
                    <View style={s.grow}>
                      <Btn kind="light" label="Jak grać?" icon="help" action={() => go('rules')} />
                    </View>
                  </View>
                  <T style={[s.center, s.sub]}>
                    {Object.keys(modes).length} trybów · {deck.source.cards.length + nominations.length}{' '}
                    kart ·{' '}
                    {deck.source.mode === 'google'
                      ? 'Arkusze Google'
                      : deck.source.mode === 'paste'
                        ? 'Własna talia'
                        : 'Gotowe offline'}
                  </T>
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
    </LinearGradient>
  );
}
export default function App() {
  return (
    <SafeAreaProvider>
      <AppBody />
    </SafeAreaProvider>
  );
}
