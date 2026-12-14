


const isImageBuf = buf => !!buf && buf.length >= 12 && ((buf[0] === 0x89 && buf[1] === 0x50) || (buf[0] === 0xff && buf[1] === 0xd8) || (buf.toString('latin1', 0, 4) === 'RIFF' && buf.toString('latin1', 8, 12) === 'WEBP') || buf.toString('latin1', 0, 3) === 'GIF' || buf.toString('latin1', 0, 2) === 'BM' || buf.toString('latin1', 4, 8) === 'ftyp');
module.exports = { isImageBuf };
