import sharp from 'sharp';
import { describe, expect, it } from 'vitest';

import { MAX_IMAGE_SIDE, normalizeImage } from '../../lib/storage/image.js';

const canvas = (width, height, channels = 3) =>
  sharp({
    create: { width, height, channels, background: { r: 200, g: 30, b: 30, alpha: 0.5 } },
  });

const describeResult = async (input) => sharp(await normalizeImage(input)).metadata();

describe('normalizeImage', () => {
  it.each(['jpeg', 'png', 'webp'])('masukan %s disimpan sebagai WebP', async (format) => {
    const input = await canvas(300, 200)[format]().toBuffer();
    expect(await describeResult(input)).toMatchObject({
      format: 'webp',
      width: 300,
      height: 200,
    });
  });

  it('foto HP tegak (orientasi EXIF 6) diputar lalu sisi terpanjangnya 1200 px', async () => {
    const input = await canvas(4000, 3000).jpeg().withMetadata({ orientation: 6 }).toBuffer();
    const meta = await describeResult(input);
    expect([meta.width, meta.height]).toEqual([900, MAX_IMAGE_SIDE]);
    expect(meta.orientation).toBeUndefined();
  });

  it('gambar mendatar besar dibatasi lebarnya', async () => {
    const meta = await describeResult(await canvas(2400, 600).png().toBuffer());
    expect([meta.width, meta.height]).toEqual([MAX_IMAGE_SIDE, 300]);
  });

  it('transparansi PNG dipertahankan', async () => {
    const meta = await describeResult(await canvas(40, 40, 4).png().toBuffer());
    expect(meta.hasAlpha).toBe(true);
  });
});
