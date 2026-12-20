const test = require('node:test');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');

const source = readFileSync(join(__dirname, '../sheets/Code.gs'), 'utf8');
const headers = ['Status', 'Kategoria', 'Pytanie', 'Odpowiedź A', 'Odpowiedź B', 'Odpowiedź C', 'ID'];
const card = ['Opublikuj', 'Z życia', 'Który deser wybieram?', 'Lody', 'Szarlotkę', 'Tort', 'k001'];

function spreadsheet(rows, title = headers) {
  const values = [title, ...rows];
  const formulas = values.map((row) => row.map((v) => (v.startsWith('=') ? v : '')));
  const sheet = {
    getLastRow: () => values.length,
    getRange(firstRow, firstColumn, height, width) {
      assert.deepEqual([firstRow, firstColumn, height, width], [1, 1, values.length, 7]);
      return {
        getDisplayValues: () => values.map((row) => row.slice(0, width)),
        getFormulas: () => formulas.map((row) => row.slice(0, width)),
      };
    },
  };
  const id = 'private-book';
  const book = { getId: () => id, getSheetByName: (name) => (name === 'Pytania' ? sheet : null) };
  let saved;
  let writes = 0;
  let inEditor = false;
  const script = vm.createContext({
    SpreadsheetApp: {
      getActiveSpreadsheet: () => (inEditor ? book : null),
      openById(key) {
        if (key !== id) throw new Error('not supported');
        return book;
      },
    },
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: () => saved,
        setProperty: (_, value) => {
          saved = value;
          writes++;
        },
      }),
    },
    Utilities: {
      Charset: { UTF_8: 'utf8' },
      DigestAlgorithm: { SHA_256: 'sha256' },
      computeDigest: (method, text, encoding) =>
        Array.from(new Int8Array(createHash(method).update(text, encoding).digest())),
    },
    ContentService: {
      MimeType: { JSON: 'application/json' },
      createTextOutput: (text) => ({ setMimeType: (mime) => ({ mime, text }) }),
    },
  });
  vm.runInContext(source, script);
  return {
    setup() {
      inEditor = true;
      try {
        script.setup();
      } finally {
        inEditor = false;
      }
    },
    read() {
      const result = script.doGet({ parameter: { sheet: 'Szkic', id: 'foreign', status: 'Szkic' } });
      assert.equal(result.mime, 'application/json');
      return JSON.parse(result.text);
    },
    writes: () => writes,
  };
}

test('GET publikuje wyłącznie jawne pola zatwierdzonych kart, bez zapisu', () => {
  const rows = ['Szkic', 'Wyłącz', '', 'opublikuj', ' Opublikuj', 'Opublikuj '].map((status, i) => [
    status,
    'Test',
    'Prywatne ' + i,
    'a',
    'b',
    'c',
    'draft' + i,
  ]);
  const db = spreadsheet([...rows, [...card, 'prywatna notatka']]);
  assert.deepEqual(db.read(), { version: 1, error: 'unavailable' });
  assert.equal(db.writes(), 0);
  db.setup();
  assert.deepEqual(db.read(), {
    version: 1,
    cards: [{ id: 'k001', category: 'Z życia', question: card[2], answers: card.slice(3, 6) }],
  });
  assert.equal(db.writes(), 1);
});

test('kolejny odczyt uwzględnia zmianę statusu bez ponownego wdrożenia', () => {
  const item = [...card];
  const db = spreadsheet([item]);
  db.setup();
  item[0] = 'Wyłącz';
  assert.deepEqual(db.read(), { version: 1, cards: [] });
  item[0] = 'Opublikuj';
  assert.equal(db.read().cards.length, 1);
});

test('puste pola, formuły, zduplikowane odpowiedzi i wadliwe identyfikatory są odrzucane', () => {
  const bad = [
    [1, ' '],
    [2, ''],
    [3, '=A100'],
    [4, ' lODY '],
    [5, ''],
    [6, '?a=b'],
    [1, 'x'.repeat(65)],
    [2, 'q'.repeat(281)],
    [3, 'a'.repeat(141)],
    [6, 'z'.repeat(65)],
  ];
  const db = spreadsheet(bad.map(([index, value]) => card.with(index, value)));
  db.setup();
  assert.deepEqual(db.read().cards, []);
});

test('duplikaty pytania oraz ID pomijamy, brakujące ID jest stabilne', () => {
  const item = card.with(6, '');
  const duplicate = card.with(2, '  KTÓRY  DESER WYBIERAM? ');
  const db = spreadsheet([item, duplicate, card.with(2, 'Drugie?'), card.with(2, 'Trzecie?')]);
  db.setup();
  const ids = db.read().cards.map((c) => c.id);
  assert.equal(ids.length, 2);
  assert.match(ids[0], /^auto-[0-9a-f]{24}$/);
  assert.equal(ids[1], 'k001');
  item[2] = 'który  deser wybieram?';
  item[5] = 'Budyń';
  assert.equal(db.read().cards[0].id, ids[0]);
});

test('błędne nagłówki powodują zatrzymanie publikacji', () => {
  const title = [...headers];
  const db = spreadsheet([card], title);
  db.setup();
  title[1] = 'Prywatne';
  assert.deepEqual(db.read(), { version: 1, error: 'unavailable' });
  assert.throws(() => db.setup(), /nagłówki/);
});

test('maksymalnie 3000 poprawnych kart', () => {
  const rows = Array.from({ length: 3001 }, (_, i) => card.with(2, 'Pytanie ' + i).with(6, 'id' + i));
  const db = spreadsheet([card.with(0, 'Szkic'), ...rows]);
  db.setup();
  assert.equal(db.read().cards.length, 3000);
});

test('karty startowe zachowują format aplikacji po odczycie z arkusza', () => {
  const seed = require('../src/seed.json');
  const db = spreadsheet(seed.map((c) => ['Opublikuj', c.category, c.question, ...c.answers, c.id]));
  db.setup();
  assert.deepEqual(db.read().cards, seed);
});
