#!/usr/bin/env node

/**
 * Scans `public/screenshots/` to detect pure black (or near-black / corrupt)
 * PNG screenshots using zero external dependencies (Node built-in `zlib` only).
 *
 * Usage:
 *   node tools/find-black-screenshots.js
 *   node tools/find-black-screenshots.js --threshold=5
 *   node tools/find-black-screenshots.js --uniform
 *   node tools/find-black-screenshots.js --include-bugs
 *   node tools/find-black-screenshots.js --dir="game objects"
 *   node tools/find-black-screenshots.js --json
 */

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const ROOT = path.resolve(__dirname, '..');
const SHOTS_ROOT = path.join(ROOT, 'public', 'screenshots');
const PNG_SIGNATURE = Buffer.from([ 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a ]);

function parseArgs (argv)
{
    const opts = {
        dir: null,
        threshold: 0,
        uniform: false,
        includeBugs: false,
        json: false
    };

    for (const arg of argv)
    {
        if (arg === '--json')
        {
            opts.json = true;
        }
        else if (arg === '--uniform')
        {
            opts.uniform = true;
        }
        else if (arg === '--include-bugs')
        {
            opts.includeBugs = true;
        }
        else if (arg.startsWith('--threshold='))
        {
            const n = Number(arg.slice('--threshold='.length));
            if (!Number.isNaN(n) && n >= 0)
            {
                opts.threshold = n;
            }
        }
        else if (arg.startsWith('--dir='))
        {
            opts.dir = arg.slice('--dir='.length).replace(/^\/+|\/+$/g, '');
        }
    }

    return opts;
}

function toPosix (p)
{
    return p.split(path.sep).join('/');
}

function collectPngs (dir, relBase, out, includeBugs)
{
    if (!fs.existsSync(dir))
    {
        return;
    }

    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries)
    {
        if (entry.name.startsWith('.'))
        {
            continue;
        }

        const full = path.join(dir, entry.name);
        const rel = toPosix(relBase ? path.join(relBase, entry.name) : entry.name);

        if (entry.isDirectory())
        {
            if (!includeBugs && rel === 'bugs')
            {
                continue;
            }
            collectPngs(full, rel, out, includeBugs);
        }
        else if (entry.name.toLowerCase().endsWith('.png'))
        {
            out.push({ full, rel });
        }
    }
}

function paethPredictor (a, b, c)
{
    const p = a + b - c;
    const pa = Math.abs(p - a);
    const pb = Math.abs(p - b);
    const pc = Math.abs(p - c);
    if (pa <= pb && pa <= pc) return a;
    if (pb <= pc) return b;
    return c;
}

function decodePngMetaAndPixels (buf)
{
    if (buf.length < 33 || !buf.subarray(0, 8).equals(PNG_SIGNATURE))
    {
        return { error: 'Invalid PNG signature' };
    }

    let offset = 8;
    let width = 0;
    let height = 0;
    let bitDepth = 0;
    let colorType = 0;
    let interlace = 0;
    let palette = null;
    let trns = null;
    const idatChunks = [];

    while (offset + 8 <= buf.length)
    {
        const len = buf.readUInt32BE(offset);
        const type = buf.toString('ascii', offset + 4, offset + 8);
        const dataStart = offset + 8;
        const dataEnd = dataStart + len;

        if (dataEnd + 4 > buf.length)
        {
            return { error: 'Truncated PNG chunk: ' + type };
        }

        if (type === 'IHDR')
        {
            width = buf.readUInt32BE(dataStart);
            height = buf.readUInt32BE(dataStart + 4);
            bitDepth = buf[dataStart + 8];
            colorType = buf[dataStart + 9];
            interlace = buf[dataStart + 12];
        }
        else if (type === 'PLTE')
        {
            palette = buf.subarray(dataStart, dataEnd);
        }
        else if (type === 'tRNS')
        {
            trns = buf.subarray(dataStart, dataEnd);
        }
        else if (type === 'IDAT')
        {
            idatChunks.push(buf.subarray(dataStart, dataEnd));
        }
        else if (type === 'IEND')
        {
            break;
        }

        offset = dataEnd + 4;
    }

    if (width === 0 || height === 0 || idatChunks.length === 0)
    {
        return { error: 'Missing IHDR or IDAT data' };
    }

    //  Fast check for indexed palette PNGs where every visible palette entry is black
    if (colorType === 3 && palette && interlace === 0 && bitDepth === 8)
    {
        //  Still decode scanlines so we inspect only palette indices actually used
    }

    let raw;
    try
    {
        raw = zlib.inflateSync(Buffer.concat(idatChunks));
    }
    catch (err)
    {
        return { error: 'zlib inflate failed: ' + err.message };
    }

    const channelsByColorType = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 };
    const channels = channelsByColorType[colorType];
    if (!channels)
    {
        return { error: 'Unsupported colorType: ' + colorType };
    }

    if (interlace !== 0)
    {
        return { error: 'Interlaced Adam7 PNG not decoded (check manually)', interlaced: true };
    }

    const bitsPerPixel = channels * bitDepth;
    const bpp = Math.max(1, Math.ceil(bitsPerPixel / 8));
    const stride = Math.ceil((width * bitsPerPixel) / 8);

    if (raw.length < height * (stride + 1))
    {
        return { error: 'Decompressed image data shorter than expected' };
    }

    const prev = new Uint8Array(stride);
    const curr = new Uint8Array(stride);

    let maxRGB = 0;
    let minRGB = 255;
    let firstR = -1;
    let firstG = -1;
    let firstB = -1;
    let isUniform = true;
    let visiblePixels = 0;

    let pos = 0;

    for (let y = 0; y < height; y++)
    {
        const filterType = raw[pos++];

        for (let i = 0; i < stride; i++)
        {
            const x = raw[pos++];
            const a = i >= bpp ? curr[i - bpp] : 0;
            const b = prev[i];
            const c = i >= bpp ? prev[i - bpp] : 0;

            let val;
            switch (filterType)
            {
                case 0:
                    val = x;
                    break;
                case 1:
                    val = (x + a) & 0xff;
                    break;
                case 2:
                    val = (x + b) & 0xff;
                    break;
                case 3:
                    val = (x + ((a + b) >> 1)) & 0xff;
                    break;
                case 4:
                    val = (x + paethPredictor(a, b, c)) & 0xff;
                    break;
                default:
                    return { error: 'Invalid PNG filter type: ' + filterType };
            }

            curr[i] = val;
        }

        //  Inspect decoded pixels on this scanline
        if (colorType === 6 && bitDepth === 8)
        {
            for (let x = 0; x < width; x++)
            {
                const p = x * 4;
                const a = curr[p + 3];
                if (a === 0) continue;
                visiblePixels++;
                const r = curr[p];
                const g = curr[p + 1];
                const b = curr[p + 2];
                const hi = r > g ? (r > b ? r : b) : (g > b ? g : b);
                const lo = r < g ? (r < b ? r : b) : (g < b ? g : b);
                if (hi > maxRGB) maxRGB = hi;
                if (lo < minRGB) minRGB = lo;
                if (firstR === -1)
                {
                    firstR = r;
                    firstG = g;
                    firstB = b;
                }
                else if (isUniform && (r !== firstR || g !== firstG || b !== firstB))
                {
                    isUniform = false;
                }
            }
        }
        else if (colorType === 2 && bitDepth === 8)
        {
            for (let x = 0; x < width; x++)
            {
                const p = x * 3;
                visiblePixels++;
                const r = curr[p];
                const g = curr[p + 1];
                const b = curr[p + 2];
                const hi = r > g ? (r > b ? r : b) : (g > b ? g : b);
                const lo = r < g ? (r < b ? r : b) : (g < b ? g : b);
                if (hi > maxRGB) maxRGB = hi;
                if (lo < minRGB) minRGB = lo;
                if (firstR === -1)
                {
                    firstR = r;
                    firstG = g;
                    firstB = b;
                }
                else if (isUniform && (r !== firstR || g !== firstG || b !== firstB))
                {
                    isUniform = false;
                }
            }
        }
        else if (colorType === 3 && palette)
        {
            const mask = (1 << bitDepth) - 1;
            const pixelsPerByte = 8 / bitDepth;
            for (let x = 0; x < width; x++)
            {
                const byteVal = curr[(x * bitDepth) >> 3];
                const shift = 8 - bitDepth - ((x % pixelsPerByte) * bitDepth);
                const idx = (byteVal >> shift) & mask;
                const a = (trns && idx < trns.length) ? trns[idx] : 255;
                if (a === 0) continue;
                visiblePixels++;
                const r = palette[idx * 3] || 0;
                const g = palette[idx * 3 + 1] || 0;
                const b = palette[idx * 3 + 2] || 0;
                const hi = r > g ? (r > b ? r : b) : (g > b ? g : b);
                const lo = r < g ? (r < b ? r : b) : (g < b ? g : b);
                if (hi > maxRGB) maxRGB = hi;
                if (lo < minRGB) minRGB = lo;
                if (firstR === -1)
                {
                    firstR = r;
                    firstG = g;
                    firstB = b;
                }
                else if (isUniform && (r !== firstR || g !== firstG || b !== firstB))
                {
                    isUniform = false;
                }
            }
        }
        else if ((colorType === 0 || colorType === 4) && bitDepth === 8)
        {
            const step = colorType === 4 ? 2 : 1;
            for (let x = 0; x < width; x++)
            {
                const p = x * step;
                if (step === 2 && curr[p + 1] === 0) continue;
                visiblePixels++;
                const v = curr[p];
                if (v > maxRGB) maxRGB = v;
                if (v < minRGB) minRGB = v;
                if (firstR === -1)
                {
                    firstR = firstG = firstB = v;
                }
                else if (isUniform && v !== firstR)
                {
                    isUniform = false;
                }
            }
        }
        else if (bitDepth === 16)
        {
            const step = channels * 2;
            for (let x = 0; x < width; x++)
            {
                const p = x * step;
                if ((colorType === 4 || colorType === 6) && curr[p + step - 2] === 0 && curr[p + step - 1] === 0)
                {
                    continue;
                }
                visiblePixels++;
                const r = curr[p];
                const g = channels >= 3 ? curr[p + 2] : r;
                const b = channels >= 3 ? curr[p + 4] : r;
                const hi = r > g ? (r > b ? r : b) : (g > b ? g : b);
                if (hi > maxRGB) maxRGB = hi;
                if (firstR === -1)
                {
                    firstR = r;
                    firstG = g;
                    firstB = b;
                }
                else if (isUniform && (r !== firstR || g !== firstG || b !== firstB))
                {
                    isUniform = false;
                }
            }
        }

        prev.set(curr);
    }

    return {
        width,
        height,
        maxRGB,
        minRGB,
        visiblePixels,
        isUniform,
        uniformColor: isUniform && firstR !== -1
            ? '#' + [ firstR, firstG, firstB ].map(c => c.toString(16).padStart(2, '0')).join('')
            : null
    };
}

function main ()
{
    const opts = parseArgs(process.argv.slice(2));
    const startDir = opts.dir ? path.join(SHOTS_ROOT, opts.dir) : SHOTS_ROOT;

    const files = [];
    collectPngs(startDir, opts.dir || '', files, opts.includeBugs);
    files.sort((a, b) => a.rel.localeCompare(b.rel));

    const black = [];
    const uniformNonBlack = [];
    const errors = [];

    for (const file of files)
    {
        let buf;
        try
        {
            buf = fs.readFileSync(file.full);
        }
        catch (err)
        {
            errors.push({ file: 'screenshots/' + file.rel, error: err.message });
            continue;
        }

        const res = decodePngMetaAndPixels(buf);
        if (res.error)
        {
            errors.push({ file: 'screenshots/' + file.rel, error: res.error });
            continue;
        }

        if (res.visiblePixels === 0 || res.maxRGB <= opts.threshold)
        {
            black.push({
                file: 'screenshots/' + file.rel,
                size: `${res.width}x${res.height}`,
                maxRGB: res.maxRGB,
                reason: res.visiblePixels === 0 ? 'fully-transparent' : (res.maxRGB === 0 ? 'pure-black' : `near-black(max=${res.maxRGB})`)
            });
        }
        else if (opts.uniform && res.isUniform)
        {
            uniformNonBlack.push({
                file: 'screenshots/' + file.rel,
                size: `${res.width}x${res.height}`,
                color: res.uniformColor
            });
        }
    }

    if (opts.json)
    {
        console.log(JSON.stringify({
            scanned: files.length,
            threshold: opts.threshold,
            blackCount: black.length,
            black,
            uniformNonBlack: opts.uniform ? uniformNonBlack : undefined,
            errors
        }, null, 2));
        return;
    }

    console.log(`Scanned ${files.length} PNG screenshots (threshold maxRGB <= ${opts.threshold}).`);
    console.log(`Pure/near-black : ${black.length}`);
    if (opts.uniform)
    {
        console.log(`Solid non-black : ${uniformNonBlack.length}`);
    }
    console.log(`Decode errors   : ${errors.length}`);

    if (black.length > 0)
    {
        console.log('\n--- Pure Black Screenshots ---');
        for (const item of black)
        {
            console.log(`  ${item.file}  (${item.size}, ${item.reason})`);
        }
    }

    if (opts.uniform && uniformNonBlack.length > 0)
    {
        console.log('\n--- Solid Uniform Non-Black Screenshots ---');
        for (const item of uniformNonBlack)
        {
            console.log(`  ${item.file}  (${item.size}, solid ${item.color})`);
        }
    }

    if (errors.length > 0)
    {
        console.log('\n--- Decode / Corrupt Errors ---');
        for (const item of errors)
        {
            console.log(`  ${item.file}  (${item.error})`);
        }
    }
}

main();
