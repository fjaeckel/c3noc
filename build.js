/* Puts everything into one file: node build.js → dist/index.html. Fonts come from fonts/ (SIL Open Font License). */
const fs = require('fs'), path = require('path'), at = f => path.join(__dirname, f), rd = f => fs.readFileSync(at(f), 'utf8');
const face = (n, f, w) => `@font-face{font-family:'${n}';font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${fs.readFileSync(at('fonts/' + f)).toString('base64')}) format('woff2')}`;
/* a part that is missing or half-written is left out with a warning: the game runs without art, minis and stories */
const has = f => { if (!fs.existsSync(at(f))) return false; if (f.endsWith('.js')) try { new (require('vm').Script)(rd(f)); } catch (e) { console.error('left out ' + f + ': ' + e.message); if (process.env.CI) process.exit(1); return false; } return true; };
const js = ['data', 'art', 'crowd', 'mini', 'mini2', 'content', 'more', 'again', 'story', 'engine', 'life', 'teams', 'friends', 'depot', 'map', 'ui'].filter(f => has(`src/${f}.js`)).map(f => rd(`src/${f}.js`)).join('\n').replace(/<\/script/g, '<\\/script'), css = ['style', 'map', 'mini'].filter(f => has(`src/${f}.css`)).map(f => rd(`src/${f}.css`)).join('\n');
const version = JSON.parse(rd('package.json')).version, html = rd('src/index.html').replace('<!--FONTS-->', () => `<style>${face('Baloo 2', 'baloo-2-latin.woff2', '400 800')}${face('Nunito', 'nunito-latin.woff2', '200 1000')}</style>`).replace('<!--CSS-->', () => `<style>${css}</style>`).replace('<!--JS-->', () => `<script>const APP = '${version}';\n${js}</script>`);
fs.mkdirSync(at('dist'), {recursive:true}); fs.writeFileSync(at('dist/index.html'), html); 
/* what else the site serves: the picture for link previews, the font licences and the version that is live */
for (const f of ['OFL-baloo-2.txt', 'OFL-nunito.txt']) fs.copyFileSync(at('fonts/' + f), at('dist/' + f)); if (fs.existsSync(at('site'))) for (const f of fs.readdirSync(at('site'))) fs.copyFileSync(at('site/' + f), at('dist/' + f));
fs.writeFileSync(at('dist/version.json'), JSON.stringify({version}) + '\n');
console.log('dist/index.html', (html.length / 1024).toFixed(0) + ' kB');
