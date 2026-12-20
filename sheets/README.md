# Pytania z Arkuszy Google

Arkusz zostaje prywatny. **Po wdrożeniu każdy, kto zna adres aplikacji internetowej, może pobrać wszystkie opublikowane karty.** Używaj tego źródła do darmowej talii. Dostęp do edycji arkusza i powiązanego skryptu dawaj tylko zaufanym osobom.

## Jednorazowe połączenie

1. Na komputerze otwórz arkusz z zakładką **Pytania**. Wybierz **Rozszerzenia → Apps Script**.
2. W nowym projekcie zastąp przykładową funkcję w pliku `Code.gs` całą zawartością [Code.gs](Code.gs) i zapisz.
3. Na pasku u góry wybierz funkcję **setup** i kliknij **Uruchom**. Sprawdź uprawnienia i zezwól na dostęp do arkusza. W dzienniku wykonania zobaczysz liczbę kart do publikacji. Funkcja zapamiętuje identyfikator tego arkusza w ustawieniach skryptu.
4. Wybierz **Wdróż → Nowe wdrożenie**. Przy wyborze typu kliknij koło zębate i wybierz **Aplikacja internetowa**. Uruchamiaj jako właściciel arkusza. Dla odbiorców wybierz **Każdy** z dostępem bez logowania. Kliknij **Wdróż**. Jeśli administrator konta wyłączył tę opcję, pozostaw arkusz prywatny i korzystaj z talii wbudowanej do czasu skonfigurowania dostępu.
5. Skopiuj adres aplikacji internetowej kończący się na `/exec`. Otwórz go w oknie prywatnym. Powinien pojawić się tekst zaczynający się od `{"version":1,"cards":[`. Jeśli Google prosi o zalogowanie, sprawdź ustawienia dostępu we wdrożeniu.
6. W grze wybierz **Talie → Połącz arkusz**, wklej pełny adres i naciśnij **Sprawdź i zapisz**. Żeby nowa wersja gry miała to źródło ustawione domyślnie, przed jej zbudowaniem dodaj w lokalnym pliku `.env` wpis `EXPO_PUBLIC_CARDS_URL=https://script.google.com/macros/s/TWOJE_WDROZENIE/exec`, podstawiając swój adres. Ta wartość jest widoczna dla użytkowników gry.

## Dodawanie kart z telefonu

W zakładce **Pytania** wpisz nowy wiersz. Zostaw status **Szkic**, uzupełnij kategorię, pytanie i trzy różne odpowiedzi. Na końcu zmień status na **Opublikuj**. Po zapisaniu w Google karta pojawi się przy następnym pobraniu talii. Aby ją wycofać, ustaw **Wyłącz**. Zmiany treści nie wymagają ponownego wdrożenia skryptu.

Zachowaj w pierwszym wierszu poniższe nagłówki i kolejność kolumn.

| Status | Kategoria | Pytanie | Odpowiedź A | Odpowiedź B | Odpowiedź C | ID |
| --- | --- | --- | --- | --- | --- | --- |
| Szkic | Z życia | Który deser wybieram? | Lody | Szarlotkę | Tort | |

- **ID** możesz zostawić puste. Skrypt wyliczy je z pytania. Jeśli po poprawce tekstu chcesz zachować ten sam identyfikator, wpisz stałe ID, np. `wlasne-001`. Użyj do 64 liter bez polskich znaków, cyfr, kropek, myślników lub podkreśleń.
- Limity to 64 znaki w kategorii, 280 w pytaniu i 140 w każdej odpowiedzi. Skrypt pomija wiersze z formułami, błędami długości i brakami. Przy powtórzonym pytaniu lub ID zachowuje pierwszą poprawną kartę. Udostępnia maksymalnie 3000 kart.
- Jeśli widzisz `unavailable`, sprawdź nazwę zakładki i nagłówki. Uruchom ponownie **setup**. Jeśli zmieniasz kod skryptu, wejdź w **Wdróż → Zarządzaj wdrożeniami** i zaktualizuj bieżące wdrożenie do nowej wersji, aby zachować adres.

## Prywatny import bez wdrażania skryptu

Zaznacz w arkuszu wypełnione wiersze z kolumn A–G, skopiuj komórki i w grze wybierz **Talie → Wklej z arkusza**. Nagłówek jest opcjonalny. Gra wczyta poprawne wiersze ze statusem **Opublikuj** bez publicznego udostępniania arkusza. Po kolejnych zmianach powtórz kopiowanie. Wpisz stałe ID, jeśli chcesz zachować historię karty po przejściu na automatyczną synchronizację.
