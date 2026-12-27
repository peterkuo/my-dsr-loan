// Custom icon generator for MY Mortgage DSR & Limit (architectural house + DSR bar in #345747 / #f5f3ec).
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

function inHouseOrBar(nx, ny) {
  // Normalized coords in [-1, 1]
  // Roof: triangle from y = -0.58 to y = -0.10, half-width up to 0.56
  if (ny >= -0.58 && ny <= -0.10) {
    const t = (ny + 0.58) / 0.48;
    const outerW = 0.08 + t * 0.52;
    const innerW = outerW - 0.14;
    if (Math.abs(nx) <= outerW && (ny <= -0.44 || Math.abs(nx) >= innerW)) return true;
  }
  // Walls: x in [-0.42, 0.42], y in [-0.12, 0.52]
  if (ny >= -0.12 && ny <= 0.52 && Math.abs(nx) <= 0.42) {
    const isWallEdge = Math.abs(nx) >= 0.30 || ny >= 0.40;
    if (isWallEdge) return true;
    // Inner DSR bars (3 ascending bars)
    if (ny >= 0.14 && ny <= 0.34 && nx >= -0.22 && nx <= -0.12) return true;
    if (ny >= 0.02 && ny <= 0.34 && nx >= -0.05 && nx <= 0.05) return true;
    if (ny >= -0.06 && ny <= 0.34 && nx >= 0.12 && nx <= 0.22) return true;
  }
  return false;
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const nx = ((x + 0.5) / n) * 2 - 1;
      const ny = ((y + 0.5) / n) * 2 - 1;
      const ink = inHouseOrBar(nx, ny);
      data.writeUIntBE(ink ? 0xf5f3ec : 0x345747, y * (n * 3 + 1) + 1 + x * 3, 3);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
