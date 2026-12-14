'use strict';
const fs = require('fs');
const path = require('path');

const SCRIPT = `#!/bin/sh
# Blackstone (Linux): adds the options Steam and the Steam Deck's Game Mode need, then starts Blackstone.
# (made by scripts/linux-wrapper.js when the AppImage was built)
here="$(dirname "$(readlink -f "$0")")"
nosb=""
if [ -n "\${SteamGameId}\${SteamClientLaunch}\${SteamEnv}\${SteamGamepadUI}\${SteamAppId}" ]; then nosb=1; fi
# (beta.12) desktop distros that block Chromium's sandbox (Ubuntu 24.04+ AppArmor, no user namespaces): an AppImage can't
# bring the setuid helper, so it would close at start. BLACKSTONE_SANDBOX=on / off decides it by hand
if [ -z "$nosb" ] && [ "\${BLACKSTONE_SANDBOX}" != "on" ]; then
  if [ "\${BLACKSTONE_SANDBOX}" = "off" ]; then nosb=1
  elif [ "$(cat /proc/sys/kernel/apparmor_restrict_unprivileged_userns 2>/dev/null)" = "1" ]; then nosb=1
  elif [ "$(cat /proc/sys/kernel/unprivileged_userns_clone 2>/dev/null)" = "0" ]; then nosb=1
  elif command -v unshare >/dev/null 2>&1 && ! unshare -Ur true >/dev/null 2>&1; then nosb=1
  fi
fi
x11=""
if [ "\${XDG_CURRENT_DESKTOP}" = "gamescope" ] || [ -n "\${GAMESCOPE_WAYLAND_DISPLAY}" ] || [ -n "\${SteamGamepadUI}" ]; then x11=1; fi
# (beta.12) a Wayland desktop: on Wayland the shelf can't bring itself back to the front after a game; X11 (XWayland) can.
# BLACKSTONE_WAYLAND=1 keeps Wayland
if [ -z "$x11" ] && [ -n "\${WAYLAND_DISPLAY}" ] && [ -n "\${DISPLAY}" ] && [ "\${BLACKSTONE_WAYLAND}" != "1" ]; then x11=1; fi
if [ -n "$nosb" ]; then set -- --no-sandbox "$@"; fi
if [ -n "$x11" ]; then set -- --ozone-platform=x11 "$@"; fi
exec "$here/@BIN@" "$@"
`;
const ARCH = { 0: 'ia32', 1: 'x64', 2: 'armv7l', 3: 'arm64', 4: 'universal' };

function wrap(dir, name) {
  const bin = path.join(dir, name), real = path.join(dir, name + '-bin');
  if (!fs.existsSync(bin)) throw new Error('linux-wrapper: the program ' + bin + ' is missing');
  const head = Buffer.alloc(4); const fd = fs.openSync(bin, 'r'); fs.readSync(fd, head, 0, 4, 0); fs.closeSync(fd);
  if (!head.equals(Buffer.from([0x7f, 0x45, 0x4c, 0x46]))) { if (fs.existsSync(real)) return false; throw new Error('linux-wrapper: ' + bin + ' is not the program'); }
  if (fs.existsSync(real)) fs.rmSync(real);
  fs.renameSync(bin, real);
  fs.writeFileSync(bin, SCRIPT.replace(/@BIN@/g, name + '-bin'), { mode: 0o755 });
  return true;
}

module.exports = async function linuxWrapper(event) {
  if (!event || event.targetPresentableName !== 'AppImage') return;
  const arch = ARCH[event.arch] || 'x64', out = path.dirname(event.file);
  const dir = [path.join(out, arch === 'x64' ? 'linux-unpacked' : `linux-${arch}-unpacked`), path.join(out, 'linux-unpacked')].find(d => fs.existsSync(d));
  if (!dir) throw new Error('linux-wrapper: the unpacked app was not found beside ' + event.file);
  let name = 'blackstone'; try { name = String(require(path.join(__dirname, '..', 'package.json')).name || name); } catch {}
  if (wrap(dir, name)) console.log('  • linux-wrapper: Steam / Game Mode launch wrapper put in for', name);
};
module.exports.SCRIPT = SCRIPT;
module.exports.wrap = wrap;
