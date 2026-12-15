'use strict';
module.exports = function (CTX) {
const {alive,app,dialog,fs,handle,openDialog,path,shell,sndSend,songs,soundpacks} = CTX;
handle('songs:list', () => songs.list());
handle('songs:read', ({ file }) => new Uint8Array(songs.read(file)));
handle('songs:open', () => { fs.mkdirSync(songs.folder(), { recursive: true }); return shell.openPath(songs.folder()); });
handle('sounds:packs', () => soundpacks.list());
handle('sounds:read', ({ id, file }) => new Uint8Array(soundpacks.read(String(id || ''), String(file || ''))));
handle('sounds:import', async ({ paths: P }) => { const p = await soundpacks.importFrom(Array.isArray(P) ? P.map(String).slice(0, 400) : []); sndSend('sounds:changed', { id: p.id }); return p; });
handle('sounds:pick', async ({ kind }) => {
  const o = kind === 'folder' ? { title: 'Choose a folder of sounds', properties: ['openDirectory'] } : kind === 'zip' ? { title: 'Choose a ZIP of sounds', properties: ['openFile'], filters: [{ name: 'ZIP', extensions: ['zip'] }] }
    : { title: 'Choose sound files', properties: ['openFile', 'multiSelections'], filters: [{ name: 'Sounds', extensions: ['wav', 'ogg', 'mp3', 'flac'] }, { name: 'All files', extensions: ['*'] }] };
  const r = await openDialog(alive() ? CTX.win : undefined, o); if (!r || r.canceled || !r.filePaths || !r.filePaths.length) return null;
  const p = await soundpacks.importFrom(r.filePaths); sndSend('sounds:changed', { id: p.id }); return p; });
handle('sounds:update', ({ id, patch }) => { const p = soundpacks.update(String(id || ''), patch || {}); sndSend('sounds:changed', { id: p.id }); return p; });
handle('sounds:remove', ({ id }) => { const ok = soundpacks.remove(String(id || '')); sndSend('sounds:changed', { id, removed: true }); return ok; });
handle('sounds:export', async ({ id }) => {
  const p = soundpacks.list().find(x => x.id === id); if (!p) throw new Error('That pack is gone.');
  const r = await dialog.showSaveDialog(alive() ? CTX.win : undefined, { title: 'Share a sound pack', defaultPath: path.join(app.getPath('documents'), p.name.replace(/[<>:"/\\|?*]/g, '_') + '.zip'), filters: [{ name: 'ZIP', extensions: ['zip'] }] });
  if (!r || r.canceled || !r.filePath) return null; soundpacks.exportZip(id, r.filePath); shell.showItemInFolder(r.filePath); return r.filePath; });
handle('sounds:openFolder', ({ id }) => { const d = id && /^[a-z0-9-]{1,48}$/.test(id) ? path.join(soundpacks.packsDir(), id) : soundpacks.packsDir(); fs.mkdirSync(d, { recursive: true }); return shell.openPath(d); });
handle('sounds:kenney', ({ id }) => soundpacks.kenneyStart(String(id || ''), (err, p) => sndSend('sounds:kenney', err ? { id, error: err.message === 'timeout' ? 'No download arrived. Press Download to try again.' : err.message } : { id, done: true, pack: p })));
handle('sounds:kenneyStop', () => { soundpacks.kenneyStop(); return true; });
handle('sounds:inst', () => soundpacks.instStatus());
handle('sounds:instGet', () => soundpacks.instDownload(p => sndSend('sounds:instProgress', p)));
handle('sounds:instRemove', () => soundpacks.instRemove());
handle('sounds:instRead', ({ inst, midi }) => new Uint8Array(soundpacks.instRead(String(inst || ''), midi)));
handle('music:list', () => soundpacks.musicList());
handle('music:read', ({ file }) => new Uint8Array(soundpacks.musicRead(file)));
handle('music:open', () => { fs.mkdirSync(soundpacks.musicDir(), { recursive: true }); return shell.openPath(soundpacks.musicDir()); });
handle('music:add', async ({ kind }) => {
  const midi = kind === 'midi', r = await openDialog(alive() ? CTX.win : undefined, { title: midi ? 'Choose MIDI files' : 'Choose songs', properties: ['openFile', 'multiSelections'], filters: [midi ? { name: 'MIDI', extensions: ['mid', 'midi'] } : { name: 'Music', extensions: ['mp3', 'ogg', 'flac', 'wav', 'mid', 'midi'] }] });
  if (!r || r.canceled || !r.filePaths || !r.filePaths.length) return 0;
  return soundpacks.copyInto(midi ? songs.folder() : soundpacks.musicDir(), r.filePaths, midi ? /\.midi?$/i : /\.(mp3|ogg|flac|wav|midi?)$/i); });
handle('songs:downloads', ({ take }) => { const L = soundpacks.midiInDownloads(songs.folder()); return take ? soundpacks.copyInto(songs.folder(), L, /\.midi?$/i) : L.length; });
handle('songs:findOnline', () => shell.openExternal('https://www.google.com/search?q=' + encodeURIComponent('free public domain MIDI files piano')).then(() => true));
};
