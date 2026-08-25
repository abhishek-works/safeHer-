const fs = require('fs');
const zlib = require('zlib');
const path = require('path');

// 1. Create client/public/favicon.svg
const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
  <path d="M32 4L10 14V30C10 44 19.5 54.5 32 60C44.5 54.5 54 44 54 30V14L32 4Z" fill="#1E3A8A"/>
  <path d="M32 8L14 16.5V29.5C14 41.5 22 50.5 32 55.5C42 50.5 50 41.5 50 29.5V16.5L32 8Z" fill="#1D4ED8"/>
  <path d="M32 20L34.5 27.5L42 27.5L36 32L38.5 39.5L32 35L25.5 39.5L28 32L22 27.5L29.5 27.5L32 20Z" fill="#FFFFFF"/>
  <circle cx="32" cy="46" r="2.5" fill="#FFFFFF" />
</svg>`;

fs.writeFileSync('client/public/favicon.svg', svgContent, 'utf8');

// Function to generate raw uncompressed PNG with simple point-in-shield rasterizer
function renderShieldPNG(size) {
  const width = size;
  const height = size;
  const buffer = Buffer.alloc(width * height * 4); // RGBA

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const nx = (x / width) * 64;
      const ny = (y / height) * 64;

      // Shield boundary check (approximate mathematical polygon)
      const dx = Math.abs(nx - 32);
      let inShield = false;
      let inInnerShield = false;
      let inStarOrCircle = false;

      if (ny >= 4 && ny <= 60 && dx <= 22) {
        if (ny <= 30) {
          inShield = true;
        } else {
          // Bottom taper
          const taperMaxX = 22 * (1 - Math.pow((ny - 30) / 30, 1.4));
          if (dx <= taperMaxX) inShield = true;
        }
      }

      if (ny >= 8 && ny <= 55.5 && dx <= 18) {
        if (ny <= 29.5) {
          inInnerShield = true;
        } else {
          const taperInnerX = 18 * (1 - Math.pow((ny - 29.5) / 26, 1.4));
          if (dx <= taperInnerX) inInnerShield = true;
        }
      }

      // Star & Circle
      const distStar = Math.hypot(nx - 32, ny - 32);
      if (distStar <= 8) {
        inStarOrCircle = true;
      }
      const distCircle = Math.hypot(nx - 32, ny - 46);
      if (distCircle <= 2.5) {
        inStarOrCircle = true;
      }

      if (inStarOrCircle) {
        buffer[idx] = 255;   // R
        buffer[idx + 1] = 255; // G
        buffer[idx + 2] = 255; // B
        buffer[idx + 3] = 255; // A
      } else if (inInnerShield) {
        buffer[idx] = 29;   // #1D4ED8
        buffer[idx + 1] = 78;
        buffer[idx + 2] = 216;
        buffer[idx + 3] = 255;
      } else if (inShield) {
        buffer[idx] = 30;   // #1E3A8A
        buffer[idx + 1] = 58;
        buffer[idx + 2] = 138;
        buffer[idx + 3] = 255;
      } else {
        buffer[idx] = 0;
        buffer[idx + 1] = 0;
        buffer[idx + 2] = 0;
        buffer[idx + 3] = 0; // Transparent
      }
    }
  }

  return encodePNG(width, height, buffer);
}

function encodePNG(width, height, rgbaBuffer) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  // IHDR chunk
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr.writeUInt8(8, 8); // bit depth
  ihdr.writeUInt8(6, 9); // color type (RGBA)
  ihdr.writeUInt8(0, 10); // compression
  ihdr.writeUInt8(0, 11); // filter
  ihdr.writeUInt8(0, 12); // interlace
  const ihdrChunk = makeChunk('IHDR', ihdr);

  // IDAT chunk
  const rawScanlines = Buffer.alloc(height * (1 + width * 4));
  let scanOffset = 0;
  let rgbaOffset = 0;
  for (let y = 0; y < height; y++) {
    rawScanlines[scanOffset++] = 0; // filter type 0 (None)
    rgbaBuffer.copy(rawScanlines, scanOffset, rgbaOffset, rgbaOffset + width * 4);
    scanOffset += width * 4;
    rgbaOffset += width * 4;
  }

  const compressed = zlib.deflateSync(rawScanlines);
  const idatChunk = makeChunk('IDAT', compressed);

  // IEND chunk
  const iendChunk = makeChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
}

function makeChunk(type, data) {
  const len = data.length;
  const chunk = Buffer.alloc(8 + len + 4);
  chunk.writeUInt32BE(len, 0);
  chunk.write(type, 4, 4, 'ascii');
  data.copy(chunk, 8);
  const crc = crc32(chunk.subarray(4, 8 + len));
  chunk.writeUInt32BE(crc >>> 0, 8 + len);
  return chunk;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let j = 0; j < 8; j++) {
      c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

// Generate files
const png16 = renderShieldPNG(16);
const png32 = renderShieldPNG(32);
const png180 = renderShieldPNG(180);

fs.writeFileSync('client/public/favicon-16x16.png', png16);
fs.writeFileSync('client/public/favicon-32x32.png', png32);
fs.writeFileSync('client/public/apple-touch-icon.png', png180);
fs.writeFileSync('client/public/favicon.ico', png32); // Valid PNG in ICO

console.log('Successfully generated complete favicon suite in client/public/');
