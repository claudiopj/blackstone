const path = require('path');
const fs = require('fs');
const os = require('os');
const { spawnSync } = require('child_process');

const isLinux = process.platform === 'linux';

function appRoot(isPackaged, devDir) {
  if (!isPackaged) return devDir;
  const img = process.env.APPIMAGE;
  if (img) { const beside = path.dirname(img); try { if (fs.statSync(path.join(beside, 'data')).isDirectory()) return beside; } catch {} }
  const home = path.join(os.homedir(), 'Blackstone');
  try { fs.mkdirSync(home, { recursive: true }); } catch {}
  return home;
}

const isRetroArch = exe => /^(retroarch|org\.libretro\.retroarch|retroarch.*\.appimage)$/i.test(path.basename(String(exe || '')));

function retroCore(exe, core) {
  const home = os.homedir(), dir = path.dirname(String(exe || ''));

  const img = /\.appimage$/i.test(String(exe || '')) ? String(exe) : '';

  const cfgs = [...(img ? [[path.join(img + '.config', 'retroarch'), home], [path.join(img + '.home', '.config', 'retroarch'), img + '.home']] : []),
    [path.join(home, '.config', 'retroarch'), home], [path.join(home, '.var', 'app', 'org.libretro.RetroArch', 'config', 'retroarch'), home]];
  const dirs = [];
  for (const [c, h] of [...cfgs, [dir, home]]) {
    let t = ''; try { t = fs.readFileSync(path.join(c, 'retroarch.cfg'), 'utf8'); } catch { continue; }
    const m = /^\s*libretro_directory\s*=\s*"([^"]*)"/m.exec(t);
    if (m && m[1] && m[1] !== 'default') dirs.push(m[1].replace(/^~(?=\/|$)/, h).replace(/^:\/?/, dir + '/'));
  }
  dirs.push(...cfgs.map(([c]) => path.join(c, 'cores')), path.join(dir, 'cores'), '/usr/lib/libretro', '/usr/lib/x86_64-linux-gnu/libretro', '/usr/lib64/libretro');
  for (const d of dirs) { const f = path.join(d, core + '_libretro.so'); try { if (fs.statSync(f).isFile()) return f; } catch {} }
  return null;
}

function unzip(file, dest) {
  fs.mkdirSync(dest, { recursive: true });
  const tries = [['bsdtar', ['-xf', file, '-C', dest]], ['unzip', ['-o', '-q', file, '-d', dest]], ['python3', ['-m', 'zipfile', '-e', file, dest]]];
  for (const [cmd, args] of tries) { const r = spawnSync(cmd, args, { stdio: 'ignore', timeout: 10 * 60e3 }); if (!r.error && r.status === 0) return true; }
  return false;
}

function unzipAsync(file, dest, member, signal) {
  const { execFile } = require('child_process');
  try { fs.mkdirSync(dest, { recursive: true }); } catch {}
  const m = member ? [member] : [];
  const tries = [['bsdtar', ['-xf', file, '-C', dest, ...m]], ['unzip', ['-o', '-q', file, ...m, '-d', dest]],
    ['python3', ['-c', 'import sys,zipfile;z=zipfile.ZipFile(sys.argv[1]);(z.extract(sys.argv[3],sys.argv[2]) if len(sys.argv)>3 else z.extractall(sys.argv[2]))', file, dest, ...m]]];
  return new Promise(resolve => {
    const next = i => { if (i >= tries.length || (signal && signal.aborted)) return resolve(false);
      execFile(tries[i][0], tries[i][1], { timeout: 10 * 60e3, ...(signal ? { signal } : {}) }, err => err ? next(i + 1) : resolve(true)); };
    next(0);
  });
}

function zipList(file) {
  const tries = [['bsdtar', ['-tf', file]], ['unzip', ['-Z1', file]], ['python3', ['-c', 'import sys,zipfile;print("\\n".join(zipfile.ZipFile(sys.argv[1]).namelist()))', file]]];
  for (const [cmd, args] of tries) { const r = spawnSync(cmd, args, { encoding: 'utf8', timeout: 60e3, maxBuffer: 64e6 }); if (!r.error && r.status === 0) return String(r.stdout).split(/\r?\n/).filter(Boolean); }
  return null;
}

function stableAppImage(env = process.env, home = os.homedir()) {
  if (!isLinux && !env.BS_FAKE_LINUX) return '';
  const cur = env.APPIMAGE; if (!cur) return '';
  let real = cur; try { real = fs.realpathSync(cur); } catch {}
  const link = path.join(env.XDG_DATA_HOME || path.join(home, '.local', 'share'), 'blackstone', 'Blackstone.AppImage');
  if (path.resolve(real) === path.resolve(link)) return link;
  try {
    let st = null; try { st = fs.lstatSync(link); } catch {}
    if (st && !st.isSymbolicLink()) return real;
    let now = null; try { now = fs.readlinkSync(link); } catch {}
    if (now !== real) { fs.mkdirSync(path.dirname(link), { recursive: true }); if (st) { try { fs.unlinkSync(link); } catch {} } fs.symlinkSync(real, link); }
    return link;
  } catch { return real; }
}
module.exports = { isLinux, appRoot, isRetroArch, retroCore, unzip, unzipAsync, zipList, stableAppImage };
