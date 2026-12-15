'use strict';
module.exports = function (CTX) {
const {companion,handle} = CTX;
handle('companion:state', () => companion.state());
handle('companion:set', o => companion.set(o && typeof o === 'object' ? { enabled: o.enabled, port: o.port } : {}));
handle('companion:forget', ({ id } = {}) => companion.forget(String(id || '')));
handle('companion:pin', () => companion.renewPin());
};
