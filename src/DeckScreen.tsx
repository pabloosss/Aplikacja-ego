import React, { useState } from 'react';
import { TextInput, View } from 'react-native';
import { Btn, Header, T, Message, s } from './ui';
import prompts from './who.json';
import type { DeckManager } from './useDeck';

export function DeckScreen({ deck, back }: { deck: DeckManager; back: () => void }) {
  const { source, busy, change, message, bad, tell } = deck;
  const [edit, setEdit] = useState<'google' | 'paste' | null>(null);
  const [input, setInput] = useState('');
  const categories = [...new Set(source.cards.map((card) => card.category))];
  function form(which: 'google' | 'paste' | null) {
    setEdit(which);
    setInput(which === 'google' ? source.url : '');
    tell('');
  }
  const counts = new Map<string, number>();
  for (const card of source.cards) counts.set(card.category, (counts.get(card.category) ?? 0) + 1);
  return (
    <>
      <Header
        title="Talie"
        back={() => {
          if (!busy) {
            if (edit) form(null);
            else back();
          }
        }}
      />
      <View style={s.pop}>
        <T style={s.label}>
          {source.mode === 'local'
            ? 'Zestaw startowy'
            : source.mode === 'paste'
              ? 'Kopia z arkusza'
              : 'Arkusze Google'}
        </T>
        <T style={s.h1}>Karty ABC · {source.cards.length}</T>
        <T>Osobna talia „Kto z nas?” · {prompts.length} kart. Import zmienia tylko karty ABC.</T>
        {!!source.saved && <T>Aktualizacja: {new Date(source.saved).toLocaleString('pl-PL')}</T>}
        {source.mode === 'google' && (
          <T>Sprawdzamy zmiany przed każdą partią. Bez internetu użyjemy ostatniej kopii.</T>
        )}
      </View>
      {edit && (
        <View style={s.gap}>
          <T style={s.h2}>{edit === 'google' ? 'Połącz arkusz' : 'Wklej z arkusza'}</T>
          <T>
            {edit === 'google'
              ? 'Wklej adres wdrożenia Apps Script kończący się na /exec. Zwykły link do arkusza nie zadziała.'
              : 'Skopiuj wszystkie wiersze z kolumn A–G razem i wklej poniżej. Wczytamy tylko poprawne karty ze statusem „Opublikuj”.'}
          </T>
          <T style={s.sub}>
            Po zapisaniu nowa talia zastąpi obecną na tym urządzeniu.
            {edit === 'paste' ? ' Automatyczne pobieranie będzie wyłączone.' : ''}
          </T>
          <TextInput
            value={input}
            onChangeText={setInput}
            autoCorrect={false}
            autoCapitalize="none"
            multiline
            accessibilityLabel={edit === 'google' ? 'Adres wdrożenia' : 'Wiersze z arkusza'}
            editable={!busy}
            placeholderTextColor="#766F7D"
            style={[s.input, { minHeight: 105, maxHeight: 170, textAlignVertical: 'top' }]}
            placeholder={
              edit === 'google'
                ? 'https://script.google.com/macros/s/…/exec'
                : 'Zaznacz komórki w arkuszu i wklej tutaj'
            }
          />
          <Btn
            label={busy ? 'Sprawdzam…' : 'Sprawdź i zapisz'}
            kind="lime"
            icon="check"
            disabled={busy || !input.trim()}
            action={async () => {
              if (await change(edit, input)) {
                setInput('');
                setEdit(null);
              }
            }}
          />
        </View>
      )}
      <Message error={bad} text={message} />
      {!edit && (
        <>
          {source.mode === 'google' && (
            <Btn
              label={busy ? 'Pobieram…' : 'Odśwież teraz'}
              disabled={busy}
              icon="sync"
              action={() => change('google', source.url)}
            />
          )}
          <Btn
            label="Wklej z arkusza"
            disabled={busy}
            icon="cards"
            kind="lime"
            action={() => form('paste')}
          />
          <Btn
            label="Połącz arkusz"
            disabled={busy}
            icon="sync"
            kind="light"
            action={() => form('google')}
          />
          {source.mode !== 'local' && (
            <Btn
              label="Wróć do talii startowej"
              disabled={busy}
              kind="plain"
              action={() => change('local', '')}
            />
          )}
          <View style={s.gap}>
            <T style={s.label}>Kategorie</T>
            {categories.map((cat) => (
              <View key={cat} style={s.row}>
                <T style={s.grow}>{cat}</T>
                <T style={s.bold}>{counts.get(cat)}</T>
              </View>
            ))}
          </View>
        </>
      )}
    </>
  );
}
