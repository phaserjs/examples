//  Makes a normal map for the logo, so the lights of a Scene can light it.
//  The logo is drawn with depth already: its letters have a lighter face and darker sides. So the
//  height is taken from how solid each pixel is and how light it is, then softened, and the slope of
//  that height is the normal.
//
//  node tools/logo-normal.mjs

import sharp from 'sharp';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const input = path.join(root, 'assets', 'img', 'logo.webp');
const output = path.join(root, 'assets', 'img', 'logo-n.webp');

//  How steep the slopes are, and how far the softening reaches, in pixels.
const STRENGTH = 7;
const RADIUS = 4;

const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const { width, height } = info;
const size = width * height;

const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));

//  The faint glow around the letters is left flat: only pixels which are mostly solid rise.
let field = new Float32Array(size);

for (let i = 0; i < size; i++)
{
    const r = data[i * 4] / 255;
    const g = data[i * 4 + 1] / 255;
    const b = data[i * 4 + 2] / 255;
    const solid = clamp((data[i * 4 + 3] / 255 - 0.45) / 0.4);
    const light = 0.2126 * r + 0.7152 * g + 0.0722 * b;

    field[i] = solid * (0.5 + 0.5 * light);
}

//  Three box blurs, across and down, are close to a Gaussian blur.
const blur = (source, horizontal) =>
{
    const out = new Float32Array(size);
    const span = RADIUS * 2 + 1;

    for (let line = 0; line < (horizontal ? height : width); line++)
    {
        const length = horizontal ? width : height;
        const at = n => horizontal ? line * width + clamp(n, 0, width - 1) : clamp(n, 0, height - 1) * width + line;
        let sum = 0;

        for (let n = -RADIUS; n <= RADIUS; n++)
        {
            sum += source[at(n)];
        }

        for (let n = 0; n < length; n++)
        {
            out[at(n)] = sum / span;
            sum += source[at(n + RADIUS + 1)] - source[at(n - RADIUS)];
        }
    }

    return out;
};

for (let pass = 0; pass < 3; pass++)
{
    field = blur(blur(field, true), false);
}

const normals = Buffer.alloc(size * 3);
const h = (x, y) => field[clamp(y, 0, height - 1) * width + clamp(x, 0, width - 1)];

for (let y = 0; y < height; y++)
{
    for (let x = 0; x < width; x++)
    {
        const dx = (h(x + 1, y) - h(x - 1, y)) * STRENGTH;
        const dy = (h(x, y + 1) - h(x, y - 1)) * STRENGTH;
        const length = Math.sqrt(dx * dx + dy * dy + 1);
        const i = (y * width + x) * 3;

        //  Green is up, as the lights of Phaser read it.
        normals[i] = Math.round((-dx / length * 0.5 + 0.5) * 255);
        normals[i + 1] = Math.round((dy / length * 0.5 + 0.5) * 255);
        normals[i + 2] = Math.round((1 / length * 0.5 + 0.5) * 255);
    }
}

await sharp(normals, { raw: { width, height, channels: 3 } }).webp({ nearLossless: true, quality: 80 }).toFile(output);

console.log(`${path.relative(root, output)}  ${width}x${height}`);
