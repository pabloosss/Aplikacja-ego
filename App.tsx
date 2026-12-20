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
import { orderCards } from './src/deck';
import { useDeck } from './src/useDeck';

type Screen = 'home' | 'setup' | 'rules' | 'deck' | 'game';

function Rules({ back }: { back: () => void }) {
  const rules = [
    [
      'Czyja to karta?',
      'Każdy zaczyna z 10 żetonami, a w puli jest po 10 na osobę. Kolejno czytacie pytanie i trzy możliwości na głos. Osoba z kartą potajemnie zaznacza własną odpowiedź.',
    ],
    [
      'Tajne zakłady',
      'Podawajcie sobie telefon. Każdy z pozostałych graczy typuje wybór osoby czytającej i stawia 1 lub 2 żetony.',
    ],
    [
      'Wspólne odkrycie',
      'Po ostatnim typie odkryjcie kartę razem. Za trafienie zyskujesz tyle, ile postawisz. Za pudło tracisz stawkę. Osoba czytająca dostaje po żetonie za każdy trafiony typ.',
    ],
    [
      'Ostatnia szansa',
      'Przy jednym żetonie obstawiasz tylko jeden. Jeśli dojdziesz do zera, nadal zgadujesz za jeden i nic nie stracisz przy pudle.',
    ],
    [
      'Tajny sojusz',
      'Opcjonalnie osoba czytająca wybiera, kto ją rozgryzie. Jeśli ta osoba trafi, obie dostają po dodatkowym żetonie.',
    ],
    [
      'Kto wygrywa?',
      'W kolejce każdy raz czyta kartę. Po ustalonej liczbie kolejek wygrywa najwyższe saldo. Jeśli w trakcie zabraknie żetonów w puli, kończymy bieżącą kolejkę z pełnymi wypłatami. Remis oznacza wspólne zwycięstwo.',
    ],
  ];
  return (
    <>
      <Header title="Jak grać?" back={back} />
      {rules.map(([title, text], i) => (
        <View key={title} style={s.gap}>
          <View style={s.row}>
            <Badge i={i} text={String(i + 1)} />
            <T style={[s.h2, s.grow]}>{title}</T>
          </View>
          <T>{text}</T>
        </View>
      ))}
      <Btn label="Rozumiem" action={back} kind="lime" />
    </>
  );
}

function AppBody() {
  const [fonts, err] = useFonts({
    Display: Unbounded_800ExtraBold,
    DM: DMSans_500Medium,
    Bold: DMSans_700Bold,
  });
  const [page, setPage] = useState<Screen>('home');
  const [game, setGame] = useState<Game | null>(null);
  const [names, setNames] = useState(['', '', '']);
  const [cycles, setCycles] = useState(2);
  const [ally, setAlly] = useState(false);
  const [excluded, setExcluded] = useState<string[]>([]);
  const [notice, setNotice] = useState('');
  const deck = useDeck();
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const starting = useRef(false);
  const { width, height } = useWindowDimensions();
  const categories = Array.from(new Set(deck.source.cards.map((c) => c.category)));
  const active = deck.source.cards.filter((c) => !excluded.includes(c.category));
  const titleSize = Math.min(41, Math.round((width - 44) / 8.6));
  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [page, game?.index, game?.phase]);
  function go(p: Screen) {
    setPage(p);
    setNotice('');
    deck.tell('');
    if (p === 'home') setGame(null);
  }
  async function begin() {
    if (starting.current) return;
    const players = names.map((n, i) => n.trim() || 'Gracz ' + (i + 1));
    if (new Set(players.map((s) => s.normalize().toLowerCase())).size !== players.length) {
      setNotice('Dwie osoby mają ten sam nick. Wpisz różne imiona.');
      return;
    }
    starting.current = true;
    setNotice('');
    try {
      const changed =
        deck.source.mode === 'google' ? await deck.change('google', deck.source.url) : deck.source;
      const available = (changed ?? deck.source).cards.filter((c) => !excluded.includes(c.category));
      const ordered = orderCards(available, deck.history.current);
      const g = start(players, ordered, cycles, ally);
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
  function advance(g: Game) {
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
                maxWidth: 500,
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
                    Zgaduj, obstawiaj i odkryj,{'\n'}kto najlepiej zna ekipę.
                  </T>
                  <Btn kind="lime" label="Nowa gra" icon="arrow" action={() => go('setup')} />
                  <View style={s.row}>
                    <View style={s.grow}>
                      <Btn kind="light" label="Talie" icon="cards" action={() => go('deck')} />
                    </View>
                    <View style={s.grow}>
                      <Btn kind="light" label="Jak grać?" icon="help" action={() => go('rules')} />
                    </View>
                  </View>
                  <T style={[s.center, s.sub]}>
                    {deck.source.cards.length} kart ·{' '}
                    {deck.source.mode === 'google'
                      ? 'Arkusze Google'
                      : deck.source.mode === 'paste'
                        ? 'Własna talia'
                        : 'Gotowe offline'}
                  </T>
                  <Message text={deck.message} error={deck.bad} />
                </>
              )}
              {page === 'rules' && <Rules back={() => go('home')} />}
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
                  <Header title="Nowa gra" back={() => go('home')} />
                  <View style={s.gap}>
                    <T style={s.h1}>Kto gra?</T>
                    <T style={s.sub}>Wpisz imiona lub zostaw domyślne nazwy.</T>
                    {names.map((name, i) => (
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
                        {names.length > 2 && (
                          <CircleButton
                            label={'Usuń gracza ' + (i + 1)}
                            name="close"
                            action={() => setNames(names.filter((_, j) => i !== j))}
                          />
                        )}
                      </View>
                    ))}
                    {names.length < 8 && (
                      <Btn
                        label="Dodaj gracza"
                        kind="light"
                        icon="plus"
                        action={() => setNames(names.concat(''))}
                      />
                    )}
                  </View>
                  <View style={s.gap}>
                    <T style={s.h2}>Ile kolejek?</T>
                    <View style={s.row}>
                      {[1, 2, 3].map((n) => (
                        <Chip
                          key={n}
                          label={String(n)}
                          flex
                          on={n === cycles}
                          action={() => setCycles(n)}
                        />
                      ))}
                    </View>
                    <T style={s.sub}>Każda osoba czyta po jednej karcie w kolejce.</T>
                  </View>
                  <View style={s.gap}>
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
                      Dostępne karty: {active.length} · w partii: {names.length * cycles}
                    </T>
                  </View>
                  <View style={s.gap}>
                    <T style={s.h2}>Zasady</T>
                    <View style={s.wrap}>
                      <Chip label="Zakłady" on={!ally} action={() => setAlly(false)} />
                      <Chip label="Tajny sojusz" on={ally} action={() => setAlly(true)} />
                    </View>
                    <T style={s.sub}>
                      {ally
                        ? 'Wybierz osobę, która Cię rozgryzie. Jeśli trafi, oboje zyskacie po dodatkowym żetonie.'
                        : 'Obstawiaj 1 lub 2 żetony. Za każdą osobę, która Cię rozgryzie, dostajesz jeden żeton.'}
                    </T>
                  </View>

                  {active.length < names.length * cycles && (
                    <T style={s.sub}>
                      Za mało kart? Wybierz więcej kategorii, zmniejsz liczbę kolejek lub odśwież talię z
                      arkusza.
                    </T>
                  )}
                </View>
              )}
              {page === 'game' && game && (
                <Match
                  g={game}
                  update={advance}
                  exit={() => go('home')}
                  rematch={begin}
                  notice={notice}
                  working={deck.busy}
                />
              )}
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
