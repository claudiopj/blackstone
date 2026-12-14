





const path = require('path');

const GENERIC_STEM = /^(game|default|eboot|disc|dvd|boot|main|rom|image|iso)\s*\d*$/i;
const LAYOUT_DIR = /^(usrdir|ps3_game|code|exefs|content|meta|sce_sys|app|files|sys)$/i;
function fileKey(file) {
  const f = String(file || ''), base = path.basename(f), stem = base.replace(/\.[^.]*$/, '');
  if (!GENERIC_STEM.test(stem)) return base.toLowerCase();
  let d = path.dirname(f);
  for (let i = 0; i < 4 && LAYOUT_DIR.test(path.basename(d)); i++) { const up = path.dirname(d); if (up === d) break; d = up; }
  const dn = path.basename(d);
  return ((dn ? dn + '/' : '') + base).toLowerCase();
}
function gameKey(sysId, game) { const f = String((game && game.file) || ''); return sysId + '|' + (f ? fileKey(f) : 't:' + String((game && game.title) || '').toLowerCase()); }

module.exports = { gameKey, fileKey };
