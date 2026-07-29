// 外部ライブラリなしでPNGアイコンを直接生成する(オレンジ背景+白い「十」)。
// 実行: node scripts/make-icons.mjs
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgbaPixels) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // filter: none
    rgbaPixels.copy(raw, y * (stride + 1) + 1, y * stride, y * stride + stride);
  }
  const idat = deflateSync(raw);

  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

// size x size のRGBAピクセルバッファを作る。オレンジのグラデーション背景+白い「十」字。
function drawIcon(size, { maskable = false } = {}) {
  const px = Buffer.alloc(size * size * 4);
  const c1 = [255, 184, 77]; // #ffb84d
  const c2 = [255, 138, 61]; // #ff8a3d

  const barThickness = size * (maskable ? 0.12 : 0.15);
  const barLength = size * (maskable ? 0.42 : 0.56);
  const cx = size / 2;
  const cy = size / 2;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const t = (x + y) / (2 * size);
      let r = lerp(c1[0], c2[0], t);
      let g = lerp(c1[1], c2[1], t);
      let b = lerp(c1[2], c2[2], t);

      const inVBar = Math.abs(x - cx) < barThickness / 2 && Math.abs(y - cy) < barLength / 2;
      const inHBar = Math.abs(y - cy) < barThickness / 2 && Math.abs(x - cx) < barLength / 2;
      if (inVBar || inHBar) {
        r = g = b = 255;
      }

      const idx = (y * size + x) * 4;
      px[idx] = r;
      px[idx + 1] = g;
      px[idx + 2] = b;
      px[idx + 3] = 255;
    }
  }
  return px;
}

function writeIcon(path, size, opts) {
  const px = drawIcon(size, opts);
  const png = encodePng(size, size, px);
  writeFileSync(new URL(path, import.meta.url), png);
  console.log(`wrote ${path} (${size}x${size}, ${png.length} bytes)`);
}

writeIcon('../icons/icon-192.png', 192, { maskable: false });
writeIcon('../icons/icon-512.png', 512, { maskable: false });
writeIcon('../icons/icon-maskable-192.png', 192, { maskable: true });
writeIcon('../icons/icon-maskable-512.png', 512, { maskable: true });
writeIcon('../icons/icon-180.png', 180, { maskable: false });
