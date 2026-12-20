const fs = require('node:fs'),
  path = require('node:path');
process.chdir(path.join(__dirname, '..'));
const folder = 'dist';
let html = fs.readFileSync(folder + '/index.html', 'utf-8').replace('lang="en"', 'lang="pl"');
const match = html.match(/<script src="(.*?)" defer><\/script>/);
if (!match) throw new Error('Eksport Expo nie zawiera skryptu aplikacji.');
let js = fs.readFileSync(folder + match[1], 'utf8');
js = js.replace(/"\/assets\/[^"]+?\.ttf"/g, (item) => {
  const font = fs.readFileSync(folder + JSON.parse(item)).toString('base64');
  return JSON.stringify('data:font/ttf;base64,' + font);
});
let notices = '';
for (const pkg of [
  '@expo-google-fonts/dm-sans',
  '@expo-google-fonts/unbounded',
  'react',
  'react-dom',
  'react-native',
  'react-native-svg',
  'react-native-web',
  '@react-native-async-storage/async-storage',
  'react-native-safe-area-context',
  'expo',
  'expo-font',
  'expo-linear-gradient',
  'expo-status-bar',
  'expo-modules-core',
]) {
  let dir = 'node_modules/' + pkg + '/';
  let f = fs
    .readdirSync(dir)
    .find(
      (x) =>
        /^LICENSE(_FONT|\.md|\.txt)?$/i.test(x) &&
        (pkg.startsWith('@expo-google') ? x === 'LICENSE_FONT' : true),
    );
  if (f) notices += pkg + '\n' + fs.readFileSync(dir + f, 'utf8') + '\n';
}
html = html
  .replace(match[0], () => '<script>' + js.replace(/<\/script/gi, '<\\/script') + '</script>')
  .replace(
    '</body>',
    () =>
      '<template id="licencje">' +
      notices.replaceAll('&', '&amp;').replaceAll('<', '&lt;') +
      '</template></body>',
  );
const filename = path.join(folder, 'Na_ile_mnie_znasz_3.html');
fs.writeFileSync(filename, html);
console.log('Gotowy plik WWW', filename);
