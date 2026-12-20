# Na ile mnie znasz?

Polska karcianka dla 2–8 osób przy jednym telefonie. Wybierzcie imiona, od jednej do trzech kolejek i kategorie. Jedna osoba czyta kartę, zapisuje swój wybór i przekazuje telefon. Pozostali w tajemnicy typują jej odpowiedź i stawiają 1 albo 2 żetony. Wynik odkrywacie razem.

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
- **Sprawdzenie wersji** — [instrukcja Expo](https://docs.expo.dev/troubleshooting/expo-go-version-mismatch/) opisuje zgodność między projektem i aplikacją na telefonie.

## Karty i Arkusze Google

Gra zawiera 48 autorskich kart w czterech kategoriach. Do pierwszej partii wystarczy zestaw startowy. Edytor pytań to arkusz z zakładką **Pytania**. Jego adres, szkice i dane logowania pozostają poza projektem.

| A | B | C | D | E | F | G |
| --- | --- | --- | --- | --- | --- | --- |
| Status | Kategoria | Pytanie | Odpowiedź A | Odpowiedź B | Odpowiedź C | ID |

1. Ustaw **Szkic**, uzupełnij kategorię, pytanie i trzy różne odpowiedzi. ID jest opcjonalne.
2. Zmień status na **Opublikuj**, gdy wpis jest gotowy. **Wyłącz** wycofuje kartę z następnego pełnego importu.
3. **Prywatnie** — skopiuj wszystkie wypełnione wiersze A–G i w grze wybierz **Talie → Wklej z arkusza → Sprawdź i zapisz**. Ta operacja zastępuje talię na urządzeniu. Żadne komórki nie są wysyłane do serwera gry.
4. **Automatycznie** — opcjonalny [skrypt i instrukcja](sheets/README.md) udostępniają tylko karty oznaczone do publikacji. Tę opcję włącz wyłącznie dla publicznych pytań. Po wdrożeniu wpisz adres zakończony `/exec` w **Talie → Połącz arkusz**. Teraz gra sprawdza aktualizacje przed rozdaniem i przy rewanżu. Brak internetu oznacza grę z ostatniej poprawnej kopii.

Podczas partii zestaw kart jest stały. Urządzenie zapamiętuje talię i identyfikatory ostatnio odkrytych kart, aby najpierw podawać nowe pytania. Nie zapisuje imion, odpowiedzi ani wyników po zamknięciu gry. Kopia talii pozostaje na urządzeniu do czasu jej zastąpienia lub usunięcia danych aplikacji.

## Punktacja

Każdy zaczyna z 10 żetonami, a wspólna pula z 10 na osobę. Trafienie dodaje stawkę, pudło ją odejmuje. Czytający otrzymuje po żetonie za każdy trafiony typ. W wariancie **Tajny sojusz** wskazuje też jedną osobę, która jego zdaniem trafi. Jeśli tak się stanie, oboje zyskują po dodatkowym żetonie.

Gracz z jednym żetonem może zagrać tylko za jeden. Gracz z zerem ma szansę odzyskać żeton bez dalszej straty. Po wyczerpaniu puli kończymy bieżącą kolejkę z gwarantowanymi wypłatami, żeby każdy przeczytał tyle samo kart. Najwyższy wynik wygrywa, dopuszczamy remisy.

## Weryfikacja

```sh
npm run typecheck
npm test
npx expo export --platform all
```

Testy obejmują przebieg partii, rozliczanie zakładów, historię kart, import komórek, odpowiedzi usługi i filtrowanie szkiców w lokalnym modelu Arkuszy Google. Eksport daje pakiety kodu dla Androida, iOS i WWW. Do instalacji bez Expo Go potrzebna jest osobna kompilacja natywna.

Wersja 0.1 działa na wspólnym urządzeniu bez kont. Pokoje sieciowe, logowanie i płatności pozostają poza tą wersją.
