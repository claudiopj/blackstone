const fs = require('fs');
const path = require('path');
const file = path.join(__dirname, '..', 'node_modules', 'app-builder-lib', 'out', 'util', 'normalizePackageData.js');
let src;
try {
  src = fs.readFileSync(file, 'utf8');
} catch (e) {
  console.log('allow-quad-version: app-builder-lib not present, skipped');
  process.exit(0);
}
if (src.includes('quadVersionPatch')) {
  console.log('allow-quad-version: already applied');
  process.exit(0);
}
const re = /if \(!semver\.valid\(data\.version, loose\)\) \{\s*throw new Error\(`Invalid version: "\$\{data\.version\}"`\);\s*\}\s*data\.version = semver\.clean\(data\.version, loose\);/;
if (!re.test(src)) {
  console.error('allow-quad-version: pattern not found in normalizePackageData.js');
  process.exit(1);
}
const repl = [
  'if (!semver.valid(data.version, loose)) {',
  '            if (!/^\\d+\\.\\d+\\.\\d+\\.\\d+$/.test(data.version)) {',
  '                throw new Error(`Invalid version: "${data.version}"`);',
  '            }',
  '        } else {',
  '            data.version = semver.clean(data.version, loose);',
  '        }',
  '        const quadVersionPatch = true;'
].join('\n');
fs.writeFileSync(file, src.replace(re, () => repl));
console.log('allow-quad-version: applied');
