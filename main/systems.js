const VBA = ['visualboyadvance-m.exe', 're:^visualboyadvance[^\\\\]*\\.exe$'], VBA_DIRS = ['{app}\\VisualBoyAdvance-M', '{app}\\visualboyadvance-m', '%ProgramFiles%\\VisualBoyAdvance-M'];
const CONSOLES = [
  {
    id: 'gc', name: 'GameCube', emulatorName: 'Dolphin',
    exeNames: ['Dolphin.exe', 'DolphinQt.exe'],
    emulatorFolders: ['{app}\\Dolphin', '%ProgramFiles%\\Dolphin', '%ProgramFiles%\\Dolphin-x64', '%LOCALAPPDATA%\\Programs\\Dolphin'],
    romFolderNames: ['gamecube', 'gc', 'gcn', 'ngc'],
    extensions: ['rvz', 'iso', 'gcm', 'ciso', 'gcz', 'dol', 'elf'],
    gameArgs: '-b -C Dolphin.Display.Fullscreen=True -C Dolphin.Interface.ConfirmStop=False -e "{rom}"',
    emulatorArgs: '',
    coverSeconds: 4
  },
  {
    id: 'wii', name: 'Wii', emulatorName: 'Dolphin',
    exeNames: ['Dolphin.exe', 'DolphinQt.exe'],
    emulatorFolders: ['{app}\\Dolphin', '%ProgramFiles%\\Dolphin', '%ProgramFiles%\\Dolphin-x64', '%LOCALAPPDATA%\\Programs\\Dolphin'],
    romFolderNames: ['wii'],
    extensions: ['rvz', 'iso', 'wbfs', 'wia', 'ciso', 'gcz', 'wad'],
    gameArgs: '-b -C Dolphin.Display.Fullscreen=True -C Dolphin.Interface.ConfirmStop=False -e "{rom}"',
    emulatorArgs: '',
    coverSeconds: 4
  },
  {
    id: 'wiiu', name: 'Wii U', emulatorName: 'Cemu',
    exeNames: ['Cemu.exe', 'cemu.exe'],
    emulatorFolders: ['{app}\\Cemu', '{app}\\cemu', '%LOCALAPPDATA%\\Programs\\Cemu', '%ProgramFiles%\\Cemu', '%APPDATA%\\Cemu'],
    romFolderNames: ['wii u', 'wiiu', 'wii-u', 'cemu'],

    extensions: ['wua', 'wud', 'wux', 'rpx', 'tmd'], deep: true,
    gameArgs: '-f -g "{rom}"',
    emulatorArgs: '',
    coverSeconds: 5
  },
  {
    id: 'sw', name: 'Switch', emulatorName: 'Eden',
    exeNames: ['eden.exe', 'Eden.exe', 'citron.exe', 'Citron.exe', 'Ryujinx.exe', 'ryujinx.exe'],
    emulatorFolders: ['{app}\\Eden', '%LOCALAPPDATA%\\Programs\\Eden', '%ProgramFiles%\\Eden', '%APPDATA%\\Eden', '{app}\\Citron', '%LOCALAPPDATA%\\Programs\\Citron', '{app}\\Ryujinx', '%LOCALAPPDATA%\\Programs\\Ryujinx'],
    romFolderNames: ['switch', 'nsw', 'ns'],

    extensions: ['nsp', 'xci', 'nro'],

    gameArgs: '-f -g "{rom}"',
    emulatorArgs: '',
    coverSeconds: 6
  },
  {
    id: 'sw2', name: 'Switch 2', emulatorName: 'Eglantine',
    exeNames: ['eglantine.exe', 'Eglantine.exe'],
    emulatorFolders: ['{app}\\Switch 2 emu', '{app}\\Eglantine', '{app}\\Switch 2', '%LOCALAPPDATA%\\Programs\\Eglantine', '%ProgramFiles%\\Eglantine'],
    romFolderNames: ['switch 2', 'switch2', 'nsw2', 'ns2'],

    extensions: ['nsp', 'xci', 'nup'], deep: true, hint: 'unpacked game folders (exefs + romfs), or .nsp / .xci / .nup',
    gameArgs: '-f -g "{rom}"',
    emulatorArgs: '',
    coverSeconds: 10
  },
  {
    id: 'psp', name: 'PSP', emulatorName: 'PPSSPP',
    exeNames: ['PPSSPPWindows64.exe', 'PPSSPPWindows.exe'],
    emulatorFolders: ['{app}\\PPSPP', '{app}\\PPSSPP', '%ProgramFiles%\\PPSSPP', '%ProgramFiles(x86)%\\PPSSPP'],
    romFolderNames: ['psp'],
    extensions: ['iso', 'cso', 'chd', 'pbp'],
    gameArgs: '--fullscreen --pause-menu-exit "{rom}"',
    emulatorArgs: '',
    coverSeconds: 2
  },
  {
    id: 'ps2', name: 'PS2', emulatorName: 'PCSX2',
    exeNames: ['pcsx2-qt.exe', 'pcsx2-qtx64.exe', 'pcsx2-qtx64-avx2.exe', 'pcsx2.exe'],
    emulatorFolders: ['{app}\\PCSX2', '{app}\\pcsx2', '%ProgramFiles%\\PCSX2', '%ProgramFiles%\\PCSX2 1.7.0'],
    romFolderNames: ['ps2', 'playstation 2', 'pcsx2'],
    extensions: ['iso', 'chd', 'cso', 'zso', 'gz', 'bin'],

    gameArgs: '-fullscreen -nogui -batch -- "{rom}"',
    emulatorArgs: '',
    coverSeconds: 4
  },
  {
    id: 'ps3', name: 'PS3', emulatorName: 'RPCS3',
    exeNames: ['rpcs3.exe', 'RPCS3.exe'],
    emulatorFolders: ['{app}\\RPCS3', '{app}\\rpcs3', '%ProgramFiles%\\RPCS3', '%LOCALAPPDATA%\\RPCS3'],
    romFolderNames: ['ps3', 'playstation 3', 'rpcs3'],

    extensions: ['bin', 'iso'], gameFile: 'eboot.bin', alsoFiles: ['iso'], hint: 'game folders with EBOOT.BIN, or .iso',

    gameArgs: '--no-gui --fullscreen "{rom}"',
    emulatorArgs: '',
    coverSeconds: 6
  },
  {
    id: 'ps4', name: 'PS4', emulatorName: 'shadPS4',
    exeNames: ['shadPS4.exe', 'shadps4.exe', 'shadPS4-qt.exe'],
    emulatorFolders: ['{app}\\shadPS4', '{app}\\shadps4', '{app}\\ShadPS4', '%LOCALAPPDATA%\\shadPS4', '%ProgramFiles%\\shadPS4'],
    romFolderNames: ['ps4', 'playstation 4', 'shadps4'],

    extensions: ['bin', 'pkg'], gameFile: 'eboot.bin', hint: 'game folders with eboot.bin, or .pkg',
    gameArgs: '-f true -g "{rom}"',
    emulatorArgs: '',
    coverSeconds: 6
  },
  {
    id: 'ps5', name: 'PS5', emulatorName: 'Kyty',
    exeNames: ['kyty_emulator.exe'],

    emulatorFolders: ['{app}\\Kytyps5\\KytyJets', '{app}\\KytyJets', '{app}\\Kytyps5', '{app}\\Kyty', '{app}\\KytyPS5', '%LOCALAPPDATA%\\Kyty', '%ProgramFiles%\\Kyty'],
    romFolderNames: ['ps5', 'playstation 5', 'kyty'],

    extensions: ['bin'], gameFile: 'eboot.bin', hint: 'game folders with eboot.bin',
    gameArgs: '--game "{rom}"',
    emulatorArgs: '',
    coverSeconds: 10
  },
  {
    id: 'x360', name: 'Xbox 360', emulatorName: 'Xenia',
    exeNames: ['xenia_canary.exe', 'xenia.exe', 'xenia_canary_netplay.exe'],
    emulatorFolders: ['{app}\\Xenia', '{app}\\Xenia\\Emulators\\Xenia Canary', '{app}\\xenia', '{app}\\xenia_canary', '{app}\\Xenia Canary', '%ProgramFiles%\\Xenia'],
    romFolderNames: ['xbox 360', 'xbox360', 'x360', 'xenia'],

    extensions: ['iso', 'xex', 'zar'],
    gameArgs: '--fullscreen=true "{rom}"',
    emulatorArgs: '',
    coverSeconds: 6
  },
  {

    id: 'xbox', name: 'Xbox', emulatorName: 'xemu',
    exeNames: ['xemu.exe'],
    emulatorFolders: ['{app}\\xemu', '{app}\\Xemu', '{app}\\Emulators\\xemu', '%LOCALAPPDATA%\\Programs\\xemu', '%ProgramFiles%\\xemu', '%LOCALAPPDATA%\\xemu', '%APPDATA%\\xemu'],
    romFolderNames: ['xbox', 'xbox original', 'original xbox', 'og xbox', 'xemu'],
    extensions: ['iso', 'xiso'], hint: '.iso discs in XISO format (xemu can\'t start a plain Redump .iso: convert it with extract-xiso)',
    gameArgs: '-full-screen -dvd_path "{rom}"',
    emulatorArgs: '-full-screen',
    coverSeconds: 6
  },
  {
    id: 'n3ds', name: '3DS', emulatorName: 'Azahar',
    exeNames: ['azahar.exe', 'azahar-qt.exe', 'lime3ds.exe', 'lime3ds-gui.exe', 'citra-qt.exe'],
    emulatorFolders: ['{app}\\Azahar', '{app}\\azahar', '%ProgramFiles%\\Azahar', '%LOCALAPPDATA%\\Programs\\Azahar', '%LOCALAPPDATA%\\Azahar', '%APPDATA%\\Azahar', '{app}\\Citra', '%LOCALAPPDATA%\\Citra\\nightly', '%LOCALAPPDATA%\\Citra\\canary', '{app}\\Lime3DS'],
    romFolderNames: ['3ds', 'n3ds', 'nintendo 3ds', 'azahar', 'citra'],

    extensions: ['3ds', 'cci', 'cxi', '3dsx', 'zcci', 'zcxi', 'z3dsx', 'cia'],

    gameArgs: '-f "{rom}"',
    emulatorArgs: '',
    coverSeconds: 4
  },

  ...retro([

    ['psx', 'PlayStation', 'DuckStation', ['duckstation-qt-x64-ReleaseLTCG.exe', 'duckstation-qt-x64-ReleaseLTCG-SSE2.exe', 'duckstation-qt.exe', 're:^duckstation[^\\\\]*\\.exe$'], ['{app}\\DuckStation', '{app}\\duckstation', '{app}\\duckstation-windows-x64-release', '%LOCALAPPDATA%\\Programs\\DuckStation', '%ProgramFiles%\\DuckStation'],
      ['psx', 'ps1', 'playstation', 'playstation 1'], ['cue', 'chd', 'm3u', 'pbp', 'iso', 'ecm', 'mds', 'img', 'ccd'], '-fullscreen -batch -nogui -- "{rom}"', 'swanstation', true],
    ['nes', 'NES', 'RetroArch', [], [], ['nes', 'famicom', 'nintendo entertainment system'], ['nes', 'fds', 'unf', 'unif', 'zip', '7z'], '', 'mesen'],
    ['snes', 'SNES', 'RetroArch', [], [], ['snes', 'sfc', 'super nintendo', 'super famicom'], ['sfc', 'smc', 'fig', 'swc', 'bs', 'zip', '7z'], '', 'snes9x'],
    ['n64', 'Nintendo 64', 'RetroArch', ['RMG.exe'], ['{app}\\RMG', '{app}\\Rosalie\'s Mupen GUI', '%LOCALAPPDATA%\\Programs\\RMG'],
      ['n64', 'nintendo 64'], ['z64', 'n64', 'v64', 'zip', '7z'], '--fullscreen --quit-after-emulation --nogui "{rom}"', 'mupen64plus_next'],
    ['gb', 'Game Boy', 'RetroArch', ['mGBA.exe', ...VBA], ['{app}\\mGBA', ...VBA_DIRS], ['gb', 'gameboy', 'game boy'], ['gb', 'zip', '7z'], '', 'gambatte'],
    ['gbc', 'Game Boy Color', 'RetroArch', ['mGBA.exe', ...VBA], ['{app}\\mGBA', ...VBA_DIRS], ['gbc', 'gameboy color', 'game boy color'], ['gbc', 'zip', '7z'], '', 'gambatte'],
    ['gba', 'Game Boy Advance', 'RetroArch', ['mGBA.exe', ...VBA], ['{app}\\mGBA', '%ProgramFiles%\\mGBA', ...VBA_DIRS], ['gba', 'gameboy advance', 'game boy advance'], ['gba', 'zip', '7z'], '-f "{rom}"', 'mgba'],
    ['nds', 'DS', 'melonDS', ['melonDS.exe', 're:^desmume[^\\\\]*\\.exe$'], ['{app}\\melonDS', '%ProgramFiles%\\melonDS', '{app}\\DeSmuME', '%ProgramFiles%\\DeSmuME'], ['nds', 'ds', 'nintendo ds'], ['nds', 'dsi', 'zip', '7z'], '-f "{rom}"', 'melondsds', true],
    ['megadrive', 'Mega Drive', 'RetroArch', ['blastem.exe'], ['{app}\\BlastEm', '{app}\\blastem'], ['megadrive', 'genesis', 'mega drive', 'md'], ['md', 'gen', 'smd', 'bin', 'zip', '7z'], '-f "{rom}"', 'genesis_plus_gx'],
    ['mastersystem', 'Master System', 'RetroArch', [], [], ['mastersystem', 'master system', 'sms'], ['sms', 'zip', '7z'], '', 'genesis_plus_gx'],
    ['gamegear', 'Game Gear', 'RetroArch', [], [], ['gamegear', 'game gear', 'gg'], ['gg', 'zip', '7z'], '', 'genesis_plus_gx'],

    ['dreamcast', 'Dreamcast', 'RetroArch', ['flycast.exe'], ['{app}\\Flycast', '{app}\\flycast'], ['dreamcast', 'dc'], ['chd', 'gdi', 'cdi', 'cue', 'm3u'], '"{rom}"', 'flycast'],

    ['saturn', 'Saturn', 'RetroArch', [], [], ['saturn', 'sega saturn', 'ss'], ['cue', 'chd', 'ccd', 'm3u', 'iso', 'mds'], '', 'mednafen_saturn'],
    ['pcengine', 'TurboGrafx-16', 'RetroArch', [], [], ['pcengine', 'pce', 'tg16', 'turbografx', 'turbografx16', 'turbografx-16', 'pcenginecd', 'tg-cd'], ['pce', 'sgx', 'cue', 'chd', 'ccd', 'm3u', 'zip', '7z'], '', 'mednafen_pce_fast'],
    ['neogeo', 'Neo Geo', 'RetroArch', [], [], ['neogeo', 'neo geo', 'neo-geo'], ['zip', '7z'], '', 'fbneo'],
    ['arcade', 'Arcade', 'RetroArch', [], [], ['arcade', 'mame', 'fbneo', 'fba', 'cps1', 'cps2', 'cps3'], ['zip', '7z'], '', 'fbneo'],
    ['segacd', 'Sega CD', 'RetroArch', [], [], ['segacd', 'sega cd', 'megacd', 'mega cd'], ['cue', 'chd', 'iso', 'm3u'], '', 'genesis_plus_gx'],
    ['sega32x', '32X', 'RetroArch', [], [], ['sega32x', '32x', 'sega 32x'], ['32x', 'zip', '7z'], '', 'picodrive'],
    ['atari2600', 'Atari 2600', 'RetroArch', [], [], ['atari2600', 'atari 2600', '2600', 'a2600'], ['a26', 'bin', 'zip', '7z'], '', 'stella'],
    ['atarilynx', 'Lynx', 'RetroArch', [], [], ['atarilynx', 'lynx', 'atari lynx'], ['lnx', 'zip', '7z'], '', 'handy'],
    ['wonderswan', 'WonderSwan', 'RetroArch', [], [], ['wonderswan', 'wonderswancolor', 'wonderswan color', 'wsc', 'ws'], ['ws', 'wsc', 'zip', '7z'], '', 'mednafen_wswan'],
    ['dos', 'DOS', 'RetroArch', [], [], ['dos', 'msdos', 'ms-dos', 'pc dos'], ['zip', 'dosz'], '', 'dosbox_pure'],
  ])
];

function retro(rows) {
  const RA_EXE = ['retroarch.exe'];
  const RA_DIRS = ['{app}\\RetroArch', '{app}\\RetroArch-Win64', 'C:\\RetroArch-Win64', 'C:\\RetroArch', '%APPDATA%\\RetroArch', '%ProgramFiles%\\RetroArch', '%ProgramFiles%\\RetroArch-Win64',
    '%ProgramFiles(x86)%\\Steam\\steamapps\\common\\RetroArch', '%ProgramFiles%\\Steam\\steamapps\\common\\RetroArch'];
  return rows.map(([id, name, emulatorName, exes, dirs, romFolderNames, extensions, args, raCore, standaloneFirst]) => ({
    id, name, emulatorName, raCore, retro: true,
    exeNames: standaloneFirst ? [...exes, ...RA_EXE] : [...RA_EXE, ...exes],
    emulatorFolders: standaloneFirst ? [...dirs, ...RA_DIRS] : [...RA_DIRS, ...dirs],
    romFolderNames, extensions,
    gameArgs: args || '"{rom}"',
    emulatorArgs: '',
    coverSeconds: 4
  }));
}

const APPS = [
  {
    id: 'stremio', name: 'Stremio',
    exeNames: ['stremio.exe', 'stremio-shell-ng.exe', 'Stremio.exe'],
    folders: ['%LOCALAPPDATA%\\Programs\\LNV\\Stremio-4', '%LOCALAPPDATA%\\Programs\\Stremio', '%ProgramFiles%\\Stremio', '%ProgramFiles%\\LNV\\Stremio-4']
  },
  {
    id: 'nuvio', name: 'Nuvio',
    exeNames: ['Nuvio.exe', 'nuvio.exe'],
    folders: ['%LOCALAPPDATA%\\Programs\\Nuvio', '%LOCALAPPDATA%\\Programs\\nuvio', '%ProgramFiles%\\Nuvio']
  }
];

const SEARCH_ROOTS = [
  '{app}', '{app}\\Emulators',
  '%USERPROFILE%\\Desktop', '%OneDrive%\\Desktop', '%USERPROFILE%\\Emulators', '%USERPROFILE%\\Downloads',
  '%USERPROFILE%\\Documents', '%OneDrive%\\Documents',
  'C:\\Emulators', 'D:\\Emulators', 'E:\\Emulators', 'C:\\Games', 'D:\\Games'
];
const ROM_ROOT_NAMES = ['roms', 'games', 'isos'];

const LINUX_DIRS = ['{app}', '{app}/Emulators', '%HOME%/Applications', '%HOME%/.local/bin', '%HOME%/.local/share/flatpak/exports/bin',
  '/var/lib/flatpak/exports/bin', '/usr/bin', '/usr/games', '/usr/local/bin', '/opt', '%HOME%/Emulation/tools', '%HOME%/Desktop', '%HOME%/Downloads'];
const LINUX_RA = ['retroarch', 'org.libretro.RetroArch', 're:^retroarch.*\\.appimage$'];
const LINUX_RA_DIRS = ['%HOME%/.local/share/Steam/steamapps/common/RetroArch', '%HOME%/.steam/steam/steamapps/common/RetroArch'];
const LINUX_EMU = {
  gc: ['dolphin-emu', 'org.DolphinEmu.dolphin-emu', 're:^dolphin.*\\.appimage$'],
  wii: ['dolphin-emu', 'org.DolphinEmu.dolphin-emu', 're:^dolphin.*\\.appimage$'],
  wiiu: ['cemu', 'info.cemu.Cemu', 're:^cemu.*\\.appimage$'],
  sw: ['eden', 're:^eden.*\\.appimage$', 'citron', 're:^citron.*\\.appimage$', 'Ryujinx', 'ryujinx', 'org.ryujinx.Ryujinx', 're:^(ryujinx|ryubing).*\\.appimage$'],
  sw2: ['eglantine', 're:^eglantine.*\\.appimage$'],
  psp: ['PPSSPPSDL', 'PPSSPPQt', 'ppsspp', 'org.ppsspp.PPSSPP', 're:^ppsspp.*\\.appimage$'],
  ps2: ['pcsx2-qt', 'net.pcsx2.PCSX2', 're:^pcsx2.*\\.appimage$'],
  ps3: ['rpcs3', 'net.rpcs3.RPCS3', 're:^rpcs3.*\\.appimage$'],
  ps4: ['shadps4', 'net.shadps4.shadPS4', 're:^shadps4.*\\.appimage$'],
  ps5: [], x360: [],
  xbox: ['xemu', 'app.xemu.xemu', 're:^xemu.*\\.appimage$'],
  n3ds: ['azahar', 'org.azahar_emu.Azahar', 're:^azahar.*\\.appimage$', 'lime3ds', 'citra-qt'],
  psx: ['duckstation-qt', 'org.duckstation.DuckStation', 're:^duckstation.*\\.appimage$'],
  n64: ['RMG', 'com.github.Rosalie241.RMG', 're:^rmg.*\\.appimage$'],
  gba: ['mgba-qt', 'mgba', 'io.mgba.mGBA', 're:^mgba.*\\.appimage$', 'visualboyadvance-m', 'com.vba_m.visualboyadvance-m', 're:^visualboyadvance.*\\.appimage$'],
  gb: ['mgba-qt', 'mgba', 'io.mgba.mGBA', 'visualboyadvance-m', 'com.vba_m.visualboyadvance-m'], gbc: ['mgba-qt', 'mgba', 'io.mgba.mGBA', 'visualboyadvance-m', 'com.vba_m.visualboyadvance-m'],
  nds: ['melonDS', 'net.kuribo64.melonDS', 're:^melonds.*\\.appimage$', 'desmume', 'org.desmume.DeSmuME'],
  megadrive: ['blastem'],
  dreamcast: ['flycast', 'org.flycast.Flycast', 're:^flycast.*\\.appimage$'],
};
function forLinux() {
  for (const c of CONSOLES) {
    const own = LINUX_EMU[c.id] || [];
    if (c.retro) { const first = c.exeNames[0] !== 'retroarch.exe'; c.exeNames = first ? [...own, ...LINUX_RA] : [...LINUX_RA, ...own]; c.emulatorFolders = [...LINUX_DIRS, ...LINUX_RA_DIRS]; }
    else { c.exeNames = own; c.emulatorFolders = LINUX_DIRS; }
  }
  APPS.splice(0, APPS.length, { id: 'stremio', name: 'Stremio', exeNames: ['stremio', 'com.stremio.Stremio'], folders: LINUX_DIRS });
  SEARCH_ROOTS.splice(0, SEARCH_ROOTS.length, '{app}', '{app}/Emulators', '%HOME%/Emulation', '%HOME%/retrodeck', '%HOME%', '%HOME%/Games',
    '%HOME%/Emulators', '%HOME%/Desktop', '%HOME%/Downloads', '%HOME%/Documents');
}
if (process.platform === 'linux') forLinux();

module.exports = { CONSOLES, APPS, SEARCH_ROOTS, ROM_ROOT_NAMES, forLinux };
