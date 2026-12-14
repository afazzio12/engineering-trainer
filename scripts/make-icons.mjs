// Turns the master drawing (design/app-icon.svg) into the picture files phones and browsers ask for.
// Run it with: npm run icons
// It uses two tools that come with every Mac: qlmanage draws the picture, and sips resizes it.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import zlib from 'node:zlib';

const SOURCE = 'design/app-icon.svg';
const SIZES = { 'public/apple-touch-icon.png': 180, 'public/icon-192.png': 192, 'public/icon-512.png': 512 };

/** Reads a plain 8-bit PNG and returns its pixels as rows of red, green, blue (and alpha if it has one). */
function readPng(file) {
  const data = readFileSync(file);
  let at = 8;
  let width = 0;
  let height = 0;
  let channels = 0;
  const packed = [];
  while (at < data.length) {
    const length = data.readUInt32BE(at);
    const type = data.toString('latin1', at + 4, at + 8);
    const body = data.subarray(at + 8, at + 8 + length);
    if (type === 'IHDR') {
      width = body.readUInt32BE(0);
      height = body.readUInt32BE(4);
      const colorType = body[9];
      if (body[8] !== 8 || (colorType !== 2 && colorType !== 6) || body[12] !== 0) throw new Error(`${file}: only plain 8-bit color PNGs are handled.`);
      channels = colorType === 6 ? 4 : 3;
    }
    if (type === 'IDAT') packed.push(body);
    at += 12 + length;
  }
  const raw = zlib.inflateSync(Buffer.concat(packed));
  const stride = width * channels;
  const pixels = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    for (let x = 0; x < stride; x++) {
      const value = raw[y * (stride + 1) + 1 + x];
      const left = x >= channels ? pixels[y * stride + x - channels] : 0;
      const up = y > 0 ? pixels[(y - 1) * stride + x] : 0;
      const upLeft = y > 0 && x >= channels ? pixels[(y - 1) * stride + x - channels] : 0;
      let guess = 0;
      if (filter === 1) guess = left;
      else if (filter === 2) guess = up;
      else if (filter === 3) guess = (left + up) >> 1;
      else if (filter === 4) {
        const p = left + up - upLeft;
        const a = Math.abs(p - left);
        const b = Math.abs(p - up);
        const c = Math.abs(p - upLeft);
        guess = a <= b && a <= c ? left : b <= c ? up : upLeft;
      }
      pixels[y * stride + x] = (value + guess) & 255;
    }
  }
  return { width, height, channels, pixels };
}

/** Writes pixels as a PNG with no see-through layer. iPhones fill anything see-through with black. */
function writeSolidPng(file, { width, height, channels, pixels }) {
  const raw = Buffer.alloc((width * 3 + 1) * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const from = (y * width + x) * channels;
      const to = y * (width * 3 + 1) + 1 + x * 3;
      if (channels === 4 && pixels[from + 3] !== 255) throw new Error(`${file}: the drawing has see-through parts. Its background must cover the whole square.`);
      raw[to] = pixels[from];
      raw[to + 1] = pixels[from + 1];
      raw[to + 2] = pixels[from + 2];
    }
  }
  const chunk = (type, body) => {
    const head = Buffer.alloc(8);
    head.writeUInt32BE(body.length, 0);
    head.write(type, 4, 'latin1');
    const tail = Buffer.alloc(4);
    tail.writeUInt32BE(zlib.crc32(Buffer.concat([head.subarray(4), body])), 0);
    return Buffer.concat([head, body, tail]);
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 2, 0, 0, 0], 8);
  writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', header), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]));
}

const work = mkdtempSync(join(tmpdir(), 'icons-'));
try {
  execFileSync('qlmanage', ['-t', '-s', '1024', '-o', work, SOURCE], { stdio: 'ignore' });
  const big = join(work, 'app-icon.svg.png');
  for (const [file, size] of Object.entries(SIZES)) {
    const sized = join(work, `${size}.png`);
    execFileSync('sips', ['-z', String(size), String(size), big, '--out', sized], { stdio: 'ignore' });
    writeSolidPng(file, readPng(sized));
    console.log(`${file}: ${size} x ${size}`);
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}
