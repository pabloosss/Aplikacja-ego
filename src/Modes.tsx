import React, { useState } from 'react';
import { Pressable, View, useWindowDimensions } from 'react-native';
import type { PartyMode } from './party';
import { ModeArt } from './ModeArt';
import { Icon } from './Art';
import { Btn, Header, T, ink, s } from './ui';

export type Mode = 'bets' | 'ally' | PartyMode;

type Description = {
  title: string;
  hint: string;
  color: string;
  min: number;
  max: number;
  rules: string;
};
const betting =
  'Każdy zaczyna z 10 żetonami. Gdy czytasz kartę, zaznacz swoją odpowiedź po cichu. Reszta zgaduje, co wybierasz. Za każdą osobę, która trafi, dostajesz żeton. Gdy zgadujesz, stawiasz 1 albo 2 żetony. Jeśli trafisz, tyle wygrywasz. Jeśli się pomylisz, tracisz stawkę.';

export const modes: Record<Mode, Description> = {
  bets: {
    title: 'Zakłady',
    hint: 'Ile postawisz, że wiesz, co wybierze druga osoba?',
    color: '#C9B9FF',
    min: 2,
    max: 8,
    rules: betting,
  },
  who: {
    title: 'Kto z nas?',
    hint: 'Do kogo z was najlepiej pasuje ten opis?',
    color: '#FFE18A',
    min: 3,
    max: 8,
    rules:
      'Przeczytajcie pytanie na głos i podajcie sobie telefon. Każdy po cichu głosuje na jedną osobę. Na siebie głosować nie można. Za każdy głos dostajesz punkt. Zobaczycie, ile głosów kto dostał, ale kto na kogo głosował, zostaje tajemnicą.',
  },
  bluff: {
    title: 'Prawda czy blef?',
    hint: 'Uwierzą ci, nawet jeśli zmyślasz?',
    color: '#FFA694',
    min: 2,
    max: 8,
    rules:
      'Gdy czytasz kartę, najpierw odpowiedz szczerze. Potem wybierz odpowiedź, którą zobaczą inni. Możesz zostać przy swojej albo blefować. Kto zgadnie, czy mówisz prawdę, dostaje punkt. Za każdą osobę, która się pomyli, punkt dostajesz ty.',
  },
  duo: {
    title: 'Zgrany duet',
    hint: 'Ty wiesz, co wybierze druga osoba. A ona wie, co wybierzesz ty?',
    color: '#FFAED7',
    min: 2,
    max: 2,
    rules:
      'Każde z was odpowiada za siebie, a potem zgaduje, co wybierze druga osoba. Trafienie daje punkt. Na koniec zobaczycie, jaki procent odpowiedzi udało wam się odgadnąć i ile razy wybraliście to samo.',
  },
  quick: {
    title: 'Na trzy!',
    hint: 'Raz, dwa, trzy! Pokażcie odpowiedź na palcach.',
    color: '#D7F878',
    min: 2,
    max: 8,
    rules:
      'Przeczytaj na głos pytanie i trzy odpowiedzi. Zaznacz swoją i ukryj ją. Policz do trzech. Na „trzy” reszta pokazuje jeden, dwa albo trzy palce. Wpisz, co pokazała każda osoba. Kto trafi, dostaje 2 punkty, a ty po 1 punkcie za każde trafienie. Teraz podaj telefon dalej.',
  },
  majority: {
    title: 'Głos ekipy',
    hint: 'Którą odpowiedź wybierze najwięcej osób poza tobą?',
    color: '#9FDFD3',
    min: 3,
    max: 8,
    rules:
      'Odpowiedz za siebie, a potem zgadnij, na co najczęściej zagłosują pozostali. Twój głos się tu nie liczy. Jeśli trafisz, dostajesz 2 punkty. Przy remisie na pierwszym miejscu wystarczy wskazać jedną z wygrywających odpowiedzi za 1 punkt.',
  },
  ally: {
    title: 'Tajny sojusz',
    hint: 'Kto najlepiej cię zna? Jeśli zgadnie, oboje zyskacie.',
    color: '#AACCFF',
    min: 2,
    max: 8,
    rules:
      betting +
      ' Zanim inni zaczną zgadywać, wybierz po cichu sojusznika. Jeśli odgadnie twoją odpowiedź, każde z was dostanie dodatkowy żeton.',
  },
};

export function playersFor(mode: Mode) {
  const { min, max } = modes[mode];
  return min === max ? '2 osoby' : min + '–' + max + ' osób';
}

export function ModePicker({
  choose,
  back,
  info = false,
}: {
  choose: (id: Mode) => void;
  back: () => void;
  info?: boolean;
}) {
  const [detail, setDetail] = useState<Mode | null>(null);
  const { width } = useWindowDimensions();
  const narrow = width < 365;
  const wide = !info && width >= 800;
  return (
    <>
      <Header title={info ? 'Jak grać?' : 'Wybierz tryb'} back={back} />
      {info && (
        <T>
          Wybierz tryb, żeby zobaczyć, jak się gra i za co dostajecie punkty.
        </T>
      )}
      <View
        style={{
          gap: 12,
          flexDirection: wide ? 'row' : 'column',
          flexWrap: wide ? 'wrap' : 'nowrap',
          justifyContent: 'center',
        }}
      >
        {(Object.keys(modes) as Mode[]).map((id) => {
          const item = modes[id];
          const open = info && detail === id;
          return (
            <View
              key={id}
              style={{
                width: wide ? '49%' : '100%',
                backgroundColor: ink,
                borderRadius: 21,
                paddingBottom: 3,
              }}
            >
              <View
                style={{
                  borderRadius: 21,
                  borderColor: ink,
                  borderWidth: 1.75,
                  backgroundColor: item.color,
                  flexGrow: 1,
                }}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={item.title}
                  accessibilityHint={item.hint + ' ' + playersFor(id)}
                  accessibilityState={info ? { expanded: open } : {}}
                  onPress={() => (info ? setDetail(open ? null : id) : choose(id))}
                  style={({ pressed }) => [
                    s.row,
                    {
                      flexGrow: 1,
                      padding: narrow ? 10 : 13,
                      gap: narrow ? 9 : 13,
                      opacity: pressed ? 0.65 : 1,
                    },
                  ]}
                >
                  <ModeArt mode={id} size={narrow ? 50 : 64} />
                  <View style={[s.grow, { gap: 3 }]}>
                    <T style={[s.label, { fontSize: 11, lineHeight: 15, letterSpacing: 1.15 }]}>
                      {playersFor(id)}
                    </T>
                    <T style={[s.h2, { fontSize: narrow ? 15 : 17, lineHeight: narrow ? 20 : 22 }]}>
                      {item.title}
                    </T>
                    {!info && <T style={{ fontSize: 14, lineHeight: 18 }}>{item.hint}</T>}
                  </View>
                  <Icon name={info ? (open ? 'close' : 'plus') : 'arrow'} size={18} />
                </Pressable>
                {open && (
                  <View style={{ paddingHorizontal: 15, paddingBottom: 15, gap: 12 }}>
                    <T>{item.rules}</T>
                    {(id === 'bets' || id === 'ally') && (
                      <T>
                        W puli jest po 10 żetonów na gracza. Jeśli masz tylko jeden żeton albo nie masz już żadnego, grasz o jeden. Poniżej zera nie spadniesz. Gdy pula się skończy, dokończcie kolejkę. Każdy dostanie swoją wygraną.
                      </T>
                    )}
                    <T>
                      {id === 'duo'
                        ? 'Wybierzcie 4, 8 albo 12 kart.'
                        : 'W jednej kolejce każdy czyta po jednej karcie. Wygrywa ten, kto ma najwięcej punktów lub żetonów. Przy remisie wygrywacie razem.'}
                    </T>
                    <Btn label="Zagraj w ten tryb" icon="arrow" action={() => choose(id)} />
                  </View>
                )}
              </View>
            </View>
          );
        })}
      </View>
    </>
  );
}
