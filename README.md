# Na ile mnie znasz?

Polska karcianka dla 2–8 osób na jednym telefonie lub komputerze. Gra działa offline, bez zakładania konta. Wybierzcie **Nowa gra**, tryb, imiona, długość rozgrywki i kategorie. Przycisk **Rozdaj karty** rozpoczyna partię. W menu **Jak grać?** można przeczytać zasady każdego trybu.

## Siedem trybów

| Tryb | Osoby | Jak gracie |
| --- | --- | --- |
| Zakłady | 2–8 | Przewidujecie wybór osoby czytającej i stawiacie 1 lub 2 żetony. |
| Kto z nas? | 3–8 | Każdy po cichu wskazuje inną osobę pasującą do opisu. Każdy otrzymany głos daje 1 punkt. Gra pokazuje liczbę wskazań bez ujawniania, kto na kogo głosował. |
| Prawda czy blef? | 2–8 | Osoba czytająca zaznacza swój prawdziwy wybór i wersję dla ekipy. Trafna ocena daje zgadującemu 1 punkt. Za każdą pomyłkę 1 punkt zdobywa osoba czytająca. |
| Zgrany duet | 2 | Odpowiadacie za siebie i typujecie wybór drugiej osoby. Każde trafienie daje 1 punkt. Na końcu zobaczycie procent trafnych przewidywań oraz liczbę identycznych odpowiedzi. |
| Na trzy! | 2–8 | Osoba czytająca ukrywa swój wybór i uruchamia odliczanie. Pozostali pokazują 1, 2 lub 3 palce. Osoba z telefonem wpisuje typy. Za trafienie zgadujący dostaje 2 punkty, a osoba czytająca 1 punkt. |
| Głos ekipy | 3–8 | Wybieracie odpowiedź i typujecie najczęstszy wybór pozostałych osób. Trafienie daje 2 punkty, przy remisie na pierwszym miejscu 1 punkt. Przy sprawdzaniu typu pomijamy własny głos. |
| Tajny sojusz | 2–8 | Do zakładów dochodzi wskazanie sojusznika, który może wywalczyć dodatkowy żeton dla każdej z dwóch osób. |

W duecie wybieracie 4, 8 albo 12 kart. W pozostałych trybach gracie od jednej do trzech kolejek. Każdy czyta jedną kartę na kolejkę. Po wynikach możecie wybrać **Rewanż** lub **Zmień tryb**. Imiona zostają na czas sesji.

## Pierwsze uruchomienie

Zainstaluj Node.js 24 LTS i Git. W PowerShellu albo terminalu wykonaj poniższe polecenia.

```sh
git clone https://github.com/pabloosss/Aplikacja-ego.git
cd Aplikacja-ego
npm ci
npm start
```

- **Telefon** — uruchom Expo Go zgodne z SDK 58. Podłącz komputer i telefon do tej samej sieci Wi-Fi. Na Androidzie zeskanuj kod QR w Expo Go, a na iOS użyj aparatu. Jeśli iPhone wymaga logowania, użyj tego samego konta w Expo Go i w terminalu przez `npx expo login`.
- **Przeglądarka** — w terminalu Expo naciśnij `w` lub uruchom `npm run web`.
- **Pojedynczy plik do gry offline** — po `npm ci` uruchom `npm run demo`. Otwórz `dist/Na_ile_mnie_znasz_3.html` w Chrome. Plik zawiera kod gry, obie talie startowe, grafikę i fonty. Możesz go przenieść na komputer bez Node.js.
- **Sprawdzenie wersji** — [instrukcja Expo](https://docs.expo.dev/troubleshooting/expo-go-version-mismatch/) opisuje zgodność między projektem i aplikacją na telefonie.

## Karty i Arkusze Google

Gra zawiera 288 autorskich kart. Sześć trybów korzysta ze 144 pytań z odpowiedziami A, B i C. **Kto z nas?** ma oddzielną talię 144 pytań w [src/who.json](src/who.json), w których wybiera się gracza.

Każda talia zawiera po 24 karty w sześciu kategoriach. Do **Na luzie**, **Dylematów**, **W ekipie** i **Z życia** doszły **Między nami** oraz **Niezręcznie**. W ustawieniach partii przy talii startowej wybierz **Tylko nowe**, żeby losować wyłącznie spośród 96 kart dodanych do danej talii w wersji 0.3. Wybór **Wszystkie** przywraca pełen zestaw. W obu przypadkach gra najpierw podaje karty, których jeszcze nie widzieliście.

Import z Arkuszy Google zastępuje wyłącznie karty ABC. Edytor pytań to arkusz z zakładką **Pytania**. Jego adres, szkice i dane logowania pozostają poza projektem.

| A | B | C | D | E | F | G |
| --- | --- | --- | --- | --- | --- | --- |
| Status | Kategoria | Pytanie | Odpowiedź A | Odpowiedź B | Odpowiedź C | ID |

1. Ustaw **Szkic**, uzupełnij kategorię, pytanie i trzy różne odpowiedzi. ID jest opcjonalne.
2. Zmień status na **Opublikuj**, gdy wpis jest gotowy. **Wyłącz** wycofuje kartę z następnego pełnego importu.
3. **Prywatnie** — skopiuj wszystkie wypełnione wiersze A–G i w grze wybierz **Talie → Wklej z arkusza → Sprawdź i zapisz**. Ta operacja zastępuje talię na urządzeniu. Żadne komórki nie są wysyłane do serwera gry.
4. **Automatycznie** — opcjonalny [skrypt i instrukcja](sheets/README.md) udostępniają tylko karty oznaczone do publikacji. Tę opcję włącz wyłącznie dla publicznych pytań. Po wdrożeniu wpisz adres zakończony `/exec` w **Talie → Połącz arkusz**. Teraz gra sprawdza aktualizacje przed rozdaniem i przy rewanżu. Brak internetu oznacza grę z ostatniej poprawnej kopii.

Podczas partii zestaw kart jest stały. Urządzenie zapamiętuje talię i identyfikatory ostatnio odkrytych kart, aby najpierw podawać nowe pytania. Nie zapisuje imion, odpowiedzi ani wyników po zamknięciu gry. Kopia talii pozostaje na urządzeniu do czasu jej zastąpienia lub usunięcia danych aplikacji.

## Żetony w Zakładach i Tajnym sojuszu

Każdy zaczyna z 10 żetonami, a wspólna pula z 10 na osobę. Trafienie dodaje stawkę, pudło ją odejmuje. Czytający otrzymuje po żetonie za każdy trafiony typ. W wariancie **Tajny sojusz** wskazuje też jedną osobę, która jego zdaniem trafi. Jeśli tak się stanie, oboje zyskują po dodatkowym żetonie.

Gracz z jednym żetonem może zagrać tylko za jeden. Gracz z zerem ma szansę odzyskać żeton bez dalszej straty. Po wyczerpaniu puli kończymy bieżącą kolejkę z gwarantowanymi wypłatami, żeby każdy przeczytał tyle samo kart. Najwyższy wynik wygrywa, dopuszczamy remisy.

## Weryfikacja

```sh
npm run typecheck
npm test
npx expo export --platform all
```

Testy obejmują przebieg partii, rozliczanie zakładów, historię kart, import komórek, odpowiedzi usługi i filtrowanie szkiców w lokalnym modelu Arkuszy Google. Eksport daje pakiety kodu dla Androida, iOS i WWW. Do instalacji bez Expo Go potrzebna jest osobna kompilacja natywna.

Wersja 0.3 działa na wspólnym urządzeniu bez kont. Pokoje sieciowe, logowanie i płatności pozostają poza tą wersją.
