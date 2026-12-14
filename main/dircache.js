


const fs = require('fs');
const path = require('path');

function lister() {
  const m = new Map(), x = new Map(), key = d => path.resolve(d).toLowerCase(); let gen = 0;
  return {

    names(dir) { const k = key(dir); let v = m.get(k); if (!v) { try { v = fs.readdirSync(dir); } catch { v = []; } m.set(k, v); } return v; },


    derived(dir, tag, build) { const k = key(dir); let o = x.get(k); if (!o) x.set(k, o = {}); if (!(tag in o)) o[tag] = build(this.names(dir)); return o[tag]; },
    forget(dir) { if (dir) { gen++; m.delete(key(dir)); x.delete(key(dir)); } },


    async prime(dir) { const k = key(dir), g = gen; if (m.has(k)) return; let v; try { v = await fs.promises.readdir(dir); } catch { v = []; } if (g === gen && !m.has(k)) m.set(k, v); }
  };
}

const fresh = { names(dir) { try { return fs.readdirSync(dir); } catch { return []; } }, derived(dir, tag, build) { return build(this.names(dir)); }, forget() {}, async prime() {} };

module.exports = { lister, fresh };
