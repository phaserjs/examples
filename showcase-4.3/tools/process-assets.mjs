//  Turns the generated art in source/ into the web-sized files in assets/.
//  The originals, and the prompts which made them, stay in source/.
//
//  node tools/process-assets.mjs

import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = path.join(root, 'source');
const assets = path.join(root, 'assets');
//  The phaser.io repo, checked out beside the examples repo.
const site = path.join(root, '..', '..', 'phaser.io', 'apps', 'site', 'public', 'img') + path.sep;
const examples = path.join(root, '..', 'public', 'assets');

for (const folder of [ 'img', 'textures', 'audio', 'particles' ])
{
    fs.mkdirSync(path.join(assets, folder), { recursive: true });
}

const exists = file => fs.existsSync(file);

const report = async file =>
{
    const meta = await sharp(file).metadata();

    console.log(path.relative(root, file).padEnd(34) + (meta.width + 'x' + meta.height).padEnd(12) + Math.round(fs.statSync(file).size / 1024) + ' KB');
};

//  The Phaser art: the logo and the character, as they are on the website.
const art = [
    [ site + 'phaser4-logo.png', 'logo.webp', null ],
    [ site + 'home-tools.png', 'dude-tools.webp', { width: 1300 } ],
    [ site + 'space-dude-creator.webp', 'dude-creator.webp', { height: 760 } ],
    [ path.join(source, 'art', 'dude-rocket-2.png'), 'dude-rocket.webp', { width: 1100, trim: true } ],
    [ path.join(source, 'art', 'dude-wave-1.png'), 'dude-wave.webp', { height: 820, trim: true } ]
];

for (const [ from, to, options ] of art)
{
    if (!exists(from))
    {
        console.log('missing: ' + from);

        continue;
    }

    let image = sharp(from);

    if (options && options.trim)
    {
        image = sharp(await image.trim({ threshold: 8 }).toBuffer());
    }

    if (options && (options.width || options.height))
    {
        image = image.resize({ width: options.width, height: options.height });
    }

    const out = path.join(assets, 'img', to);

    //  WebP keeps the see-through edges, at about a fifth of the size of a PNG.
    await image.webp({ quality: 90, alphaQuality: 100 }).toFile(out);
    await report(out);
}

//  The panoramas: the sky around the castle, and the Earth at night.
const panoramas = [
    [ exists(path.join(source, 'art', 'sky-seamless.png')) ? 'sky-seamless.png' : 'sky-raw.png', 'sky.jpg', 4096, 2048, 86 ],
    [ 'earth-raw.png', 'earth.jpg', 2048, 1024, 88 ]
];

for (const [ from, to, width, height, quality ] of panoramas)
{
    const file = path.join(source, 'art', from);

    if (!exists(file))
    {
        console.log('missing: ' + file);

        continue;
    }

    const out = path.join(assets, 'img', to);

    await sharp(file).resize(width, height, { fit: 'fill' }).jpeg({ quality, mozjpeg: true }).toFile(out);
    await report(out);
}

//  The materials: the color, and the normal map beside it as <name>-n.
for (const name of [ 'stone', 'flagstone', 'rock', 'roof', 'wood', 'lava' ])
{
    const color = [ name + '-basecolor.png', name + '-texture.png' ].map(f => path.join(source, 'textures', f)).find(exists);
    const normal = path.join(source, 'textures', name + '-normal.png');

    if (!color)
    {
        console.log('missing: ' + name);

        continue;
    }

    const out = path.join(assets, 'textures', name + '.webp');

    await sharp(color).resize(1024, 1024).webp({ quality: 84 }).toFile(out);
    await report(out);

    if (exists(normal))
    {
        const outNormal = path.join(assets, 'textures', name + '-n.webp');

        await sharp(normal).resize(1024, 1024).webp({ quality: 90 }).toFile(outNormal);
        await report(outNormal);
    }
}

//  The particle textures, from the Phaser examples.
for (const file of [ 'flares.png', 'flares.json', 'smoke-puff.png' ])
{
    const from = path.join(examples, 'particles', file);

    if (exists(from))
    {
        fs.copyFileSync(from, path.join(assets, 'particles', file));
    }
    else
    {
        console.log('missing: ' + from);
    }
}

//  The soundtrack, a little smaller, and the sound effects.
const music = path.join(source, 'music', 'trailer-a.mp3');

if (exists(music))
{
    const out = path.join(assets, 'audio', 'music.mp3');

    spawnSync('ffmpeg', [ '-v', 'error', '-y', '-i', music, '-c:a', 'libmp3lame', '-b:a', '160k', '-ar', '44100', out ]);
    console.log('assets/audio/music.mp3'.padEnd(46) + Math.round(fs.statSync(out).size / 1024) + ' KB');
}

if (exists(path.join(source, 'sfx')))
{
    for (const file of fs.readdirSync(path.join(source, 'sfx')).filter(f => f.endsWith('.mp3')))
    {
        fs.copyFileSync(path.join(source, 'sfx', file), path.join(assets, 'audio', file));
    }
}

//  A contact sheet, to look the textures over at a glance.
const tiles = fs.readdirSync(path.join(assets, 'textures')).filter(f => f.endsWith('.webp')).sort();
const sheet = sharp({ create: { width: 256 * 6, height: 256 * 2, channels: 3, background: '#000000' } });

const layers = await Promise.all(tiles.slice(0, 12).map(async (file, i) => ({
    input: await sharp(path.join(assets, 'textures', file)).resize(256, 256).png().toBuffer(),
    left: (i % 6) * 256,
    top: Math.floor(i / 6) * 256
})));

await sheet.composite(layers).jpeg({ quality: 80 }).toFile(path.join(source, 'contact-textures.jpg'));

console.log(tiles.join(' '));
