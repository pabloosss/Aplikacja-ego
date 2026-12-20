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
  'Każdy dostaje 10 żetonów. Osoba czytająca zaznacza swoją odpowiedź. Pozostali próbują ją odgadnąć i stawiają 1 albo 2 żetony. Trafienie dodaje stawkę, pudło ją zabiera. Osoba czytająca zyskuje po żetonie za każdy trafiony typ.';

export const modes: Record<Mode, Description> = {
  bets: {
    title: 'Zakłady',
    hint: 'Jak dobrze znasz ekipę? Postaw żetony na odpowiedź.',
    color: '#C9B9FF',
    min: 2,
    max: 8,
    rules: betting,
  },
  who: {
    title: 'Kto z nas?',
    hint: 'Wskaż osobę, do której najlepiej pasuje opis.',
    color: '#FFE18A',
    min: 3,
    max: 8,
    rules:
      'Przeczytajcie na głos pytanie z osobnej talii. Każdy po kolei wskazuje jedną osobę poza sobą. Każdy otrzymany głos daje punkt. Po odkryciu karty widzicie liczbę głosów, a wybory poszczególnych osób pozostają ukryte. Wygrywa osoba z największą liczbą nominacji.',
  },
  bluff: {
    title: 'Prawda czy blef?',
    hint: 'Powiedz prawdę lub zmyśl. Kto da się nabrać?',
    color: '#FFA694',
    min: 2,
    max: 8,
    rules:
      'Osoba czytająca wybiera prawdziwą odpowiedź, a potem wersję dla ekipy. Może wybrać to samo albo blefować. Pozostali oceniają wiarygodność tej deklaracji. Każdy trafny werdykt daje punkt, a za każdą pomyłkę punkt zyskuje osoba czytająca.',
  },
  duo: {
    title: 'Zgrany duet',
    hint: 'Sprawdźcie, czy potraficie czytać sobie w myślach.',
    color: '#FFAED7',
    min: 2,
    max: 2,
    rules:
      'Każde z was odpowiada za siebie i przewiduje odpowiedź drugiej osoby. Za trafny typ dostajecie punkt. Wspólny wynik to odsetek trafnych typów. Osobno sprawdzicie, ile razy naprawdę wybraliście to samo.',
  },
  quick: {
    title: 'Na trzy!',
    hint: 'Pokażcie typ palcami. Telefon zostaje w jednej ręce.',
    color: '#D7F878',
    min: 2,
    max: 8,
    rules:
      'Osoba z kartą czyta pytanie i trzy możliwości na głos, a potem ukrywa swój wybór. Reszta na wspólny sygnał pokazuje 1, 2 lub 3 palce. Osoba czytająca wpisuje typy. Za każde trafienie zgadujący dostaje 2 punkty, a osoba czytająca 1 punkt. Przekażcie telefon dopiero przy następnej karcie.',
  },
  majority: {
    title: 'Głos ekipy',
    hint: 'Co wybierze reszta przy stole? Przewiduj wynik głosowania.',
    color: '#9FDFD3',
    min: 3,
    max: 8,
    rules:
      'Każdy odpowiada za siebie i typuje najczęstszy wybór pozostałych. Twój głos pomijamy przy sprawdzaniu Twojego typu. Za trafienie samodzielnego lidera dostajesz 2 punkty. Jeśli kilka odpowiedzi dzieli pierwsze miejsce, trafienie jednej z nich daje 1 punkt. Za pudło dostajesz 0.',
  },
  ally: {
    title: 'Tajny sojusz',
    hint: 'Obstawiaj i wybierz, kto Cię rozgryzie. Bonus dla obojga!',
    color: '#AACCFF',
    min: 2,
    max: 8,
    rules:
      betting +
      ' Dodatkowo osoba czytająca wskazuje w tajemnicy sojusznika. Gdy sojusznik trafi, obie osoby dostają po dodatkowym żetonie.',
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
          Wybierz zasady, które chcesz poznać. Po każdym tajnym wyborze przekazujecie telefon zgodnie z
          instrukcją na ekranie.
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
                        Na start w puli jest 10 żetonów na osobę. Przy saldzie 0 lub 1 obstawiasz jeden i
                        nie możesz spaść poniżej zera. Jeśli pula się wyczerpie, dogrywacie kolejkę z
                        gwarantowanymi wypłatami.
                      </T>
                    )}
                    <T>
                      {id === 'duo'
                        ? 'Wybierzcie 4, 8 albo 12 kart.'
                        : 'W każdej kolejce każdy czyta jedną kartę. Na koniec najwyższy wynik wygrywa, a remis oznacza wspólne zwycięstwo.'}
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
