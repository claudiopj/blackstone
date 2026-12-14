const path = require('path');
const fs = require('fs');
const { isFile, isDir } = require('./paths');

const REGIONS = ['USA', 'EUR', 'JAP'];

function userDirs(dolphinExe) {
  const base = dolphinExe ? path.dirname(dolphinExe) : '';
  const used = require('./emucfg').dolphinUserDirs(dolphinExe);
  const dirs = [...used, ...require('./emucfg').dolphinUserDirs('')];
  if (base && isDir(path.join(base, 'User'))) dirs.push(path.join(base, 'User'));
  const all = [...new Set(dirs)]; all.used = used; return all;
}

function findIpl(dolphinExe) {
  const dirs = userDirs(dolphinExe);
  const found = [];
  for (const d of dirs) for (const r of REGIONS) {
    const f = path.join(d, 'GC', r, 'IPL.bin');
    if (isFile(f)) found.push({ region: r, file: f });
  }

  const used = dirs.used || dirs, home = used.find(isDir) || used[used.length - 1];
  return { found, userDir: home, usaFolder: path.join(home, 'GC', 'USA') };
}

function ensureIplFolder(dolphinExe, region = 'USA') {
  const { userDir } = findIpl(dolphinExe);
  const dir = path.join(userDir, 'GC', REGIONS.includes(region) ? region : 'USA');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

module.exports = { findIpl, ensureIplFolder };
