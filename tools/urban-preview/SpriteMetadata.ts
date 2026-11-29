import assert from 'node:assert/strict';

/** Add OpenRA frame metadata without recompressing or changing any image pixels. */
export function withSpriteMetadata(png: Buffer, metadata: Record<string, string>): Buffer {
  assert(png.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])));
  const chunks: Buffer[] = [png.subarray(0, 8)];
  for (let position = 8; position < png.length;) {
    const length = png.readUInt32BE(position), end = position + length + 12;
    assert(end <= png.length, 'Truncated PNG chunk');
    const type = png.toString('ascii', position + 4, position + 8);
    if (type === 'IEND') {
      for (const [name, value] of Object.entries(metadata)) {
        const payload = Buffer.from(`${name}\0${value}`, 'latin1');
        const data = Buffer.concat([Buffer.from('tEXt'), payload]);
        let crc = 0xffffffff;
        for (const byte of data) {
          crc ^= byte;
          for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
        }
        const prefix = Buffer.alloc(4), suffix = Buffer.alloc(4);
        prefix.writeUInt32BE(payload.length); suffix.writeUInt32BE((crc ^ 0xffffffff) >>> 0);
        chunks.push(prefix, data, suffix);
      }
    }
    const name = type === 'tEXt' ? png.toString('latin1', position + 8, position + 8 + length).split('\0')[0] : '';
    if (!Object.hasOwn(metadata, name)) chunks.push(png.subarray(position, end));
    position = end;
  }
  return Buffer.concat(chunks);
}
