// Jednorazowo uruchom setup w edytorze powiązanym z arkuszem.
const HEADERS = ['Status', 'Kategoria', 'Pytanie', 'Odpowiedź A', 'Odpowiedź B', 'Odpowiedź C', 'ID'];
const SHEET_KEY = 'QUESTION_BOOK_ID';

function setup() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  if (!book) throw new Error('Otwórz Apps Script z menu Rozszerzenia w arkuszu.');
  const cards = readCards_(book);
  PropertiesService.getScriptProperties().setProperty(SHEET_KEY, book.getId());
  console.log('Gotowe. Liczba kart do publikacji: ' + cards.length);
}

// Aplikacja internetowa nie ma aktywnego arkusza. Identyfikator ustala wyłącznie setup.
function doGet() {
  try {
    const id = PropertiesService.getScriptProperties().getProperty(SHEET_KEY);
    if (!id) throw new Error();
    const cards = readCards_(SpreadsheetApp.openById(id));
    return json_({ version: 1, cards });
  } catch (_) {
    // Odróżnij awarię od pustej talii bez ujawniania szczegółów błędu.
    return json_({ version: 1, error: 'unavailable' });
  }
}

function json_(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(
    ContentService.MimeType.JSON,
  );
}

function readCards_(book) {
  const sheet = book.getSheetByName('Pytania');
  if (!sheet) throw new Error('Brakuje zakładki Pytania.');
  const range = sheet.getRange(1, 1, Math.max(sheet.getLastRow(), 1), HEADERS.length);
  const rows = range.getDisplayValues();
  const formulas = range.getFormulas();
  if (HEADERS.some((name, i) => rows[0][i] !== name)) {
    throw new Error('Sprawdź nagłówki A1:G1 w zakładce Pytania.');
  }

  const cards = [];
  const questions = new Set();
  const ids = new Set();
  for (let i = 1; i < rows.length && cards.length < 3000; ++i) {
    if (rows[i][0] !== 'Opublikuj' || formulas[i].some(Boolean)) continue;
    const [, category, question, a, b, c, providedId] = rows[i].map(clean_);
    const answers = [a, b, c];
    if (
      !category ||
      category.length > 64 ||
      !question ||
      question.length > 280 ||
      answers.some((text) => !text || text.length > 140) ||
      new Set(answers.map(key_)).size !== 3
    )
      continue;

    const questionKey = key_(question);
    const id = providedId || autoId_(questionKey);
    if (!/^[A-Za-z0-9._-]{1,64}$/.test(id) || ids.has(id) || questions.has(questionKey)) continue;
    ids.add(id);
    questions.add(questionKey);
    cards.push({ id, category, question, answers });
  }
  return cards;
}

function clean_(text) {
  return text
    .normalize('NFC')
    .replace(/[\u200B\uFEFF]/g, '')
    .trim()
    .replace(/\s+/g, ' ');
}

function key_(text) {
  return text.toLowerCase();
}

function autoId_(key) {
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, key, Utilities.Charset.UTF_8);
  return (
    'auto-' +
    bytes
      .slice(0, 12)
      .map((b) => (b & 255).toString(16).padStart(2, '0'))
      .join('')
  );
}
