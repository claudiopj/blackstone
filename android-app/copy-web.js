const fs = require('fs'), path = require('path');
const src = fs.realpathSync(path.join(__dirname, '..', 'renderer')), dst = path.join(__dirname, 'www');
const SKIP = new Set();
fs.rmSync(dst, { recursive: true, force: true });
fs.cpSync(src, dst, { recursive: true, dereference: true, filter: s => !SKIP.has(path.relative(src, s).split(path.sep)[0]) });

for (const f of fs.readdirSync(path.join(__dirname, 'web-extras'))) fs.copyFileSync(path.join(__dirname, 'web-extras', f), path.join(dst, f));
const idx = path.join(dst, 'index.html'), html = fs.readFileSync(idx, 'utf8'), tag = '<script src="js/boot/platform.js"></script>';
if (!html.includes(tag)) throw new Error('index.html has no platform.js tag; is renderer/ up to date?');

fs.cpSync(path.join(__dirname, '..', 'shared'), path.join(dst, 'shared'), { recursive: true, dereference: true });
fs.copyFileSync(require.resolve('@capacitor/core/dist/capacitor.js'), path.join(dst, 'capacitor.js'));
const mockTag = '<script src="js/boot/mock.js"></script>';
if (!html.includes(mockTag)) throw new Error('index.html has no mock.js tag');
const build = require('./package.json').version + (process.env.GITHUB_SHA ? ' (' + process.env.GITHUB_SHA.slice(0, 7) + ')' : ' (local)');
fs.writeFileSync(path.join(dst, 'build-info.js'), `window.BS_BUILD = ${JSON.stringify(build)};\n`);
const androidTags = ['build-info.js', 'capacitor.js', 'shared/titles.js', 'android-systems.js', 'android-api.js', 'android-bottom.js', 'android-studio.js', 'android-wizard.js'].map(f => `<script src="${f}"></script>`).join('\n');
const VIEWPORT = '<meta name="viewport" content="width=device-width,initial-scale=1">';
if (!html.includes(VIEWPORT)) throw new Error('index.html viewport tag changed; update copy-web.js');

const CSP = html.match(/<meta http-equiv="Content-Security-Policy"[^>]*>/);
if (!CSP) throw new Error('index.html has no CSP meta tag; update copy-web.js');

const CSP_A = CSP[0].replace(/(content="[^"]*)"/, "$1; frame-src 'self' https://www.youtube-nocookie.com\"");
fs.writeFileSync(idx, html.replace(CSP[0], CSP_A + '\n<script src="android-early.js"></script>\n<script src="perf-meter.js"></script>').replace(VIEWPORT, '<meta name="viewport" content="width=1440,user-scalable=no">').replace('</head>', '<link rel="stylesheet" href="android.css">\n<link rel="stylesheet" href="android-studio.css">\n</head>').replace(mockTag, mockTag + '\n' + androidTags).replace(tag, tag + '\n<script src="thor-hud.js"></script>\n<script src="android-touch.js"></script>'));

{ const h = fs.readFileSync(idx, 'utf8'), after = '<script src="android-wizard.js"></script>';
  if (!h.includes(after)) throw new Error('index.html has no android-wizard.js tag; update copy-web.js');
  fs.writeFileSync(idx, h.replace(after, after + '\n<script src="android-reading.js"></script>\n<script src="android-settings.js"></script>').replace('</head>', '<link rel="stylesheet" href="android-reading.css">\n</head>')); }

{ const h = fs.readFileSync(idx, 'utf8'), at = '<script src="android-settings.js"></script>';
  if (!h.includes(at)) throw new Error('index.html has no android-settings.js tag; update copy-web.js');
  fs.writeFileSync(idx, h.replace(at, '<script src="android-ra.js"></script>\n' + at)); }

let n = 0; (function count(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) e.isDirectory() ? count(path.join(d, e.name)) : n++; })(dst);
console.log(`copied renderer -> www (${n} files)`);
