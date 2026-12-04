#!/usr/bin/env node

/**
 * Compares `public/src/` against `public/screenshots/` to find examples
 * that are missing screenshots (or have uppercase filename mismatches that
 * would break on case-sensitive web servers).
 *
 * Usage:
 *   node tools/find-missing-screenshots.js
 *   node tools/find-missing-screenshots.js --dir="game objects"
 *   node tools/find-missing-screenshots.js --orphans
 *   node tools/find-missing-screenshots.js --json
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SRC_ROOT = path.join(ROOT, 'public', 'src');
const SHOTS_ROOT = path.join(ROOT, 'public', 'screenshots');

const IGNORED_DIRS = new Set([ 'bugs', 'archived', '3.24', '3.55', '3.86' ]);

function parseArgs (argv)
{
    const opts = {
        dir: null,
        orphans: false,
        json: false
    };

    for (const arg of argv)
    {
        if (arg === '--orphans')
        {
            opts.orphans = true;
        }
        else if (arg === '--json')
        {
            opts.json = true;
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

/**
 * Collects all visible examples matching phaser4-examples.js rules:
 * - Ignores folders/files starting with `_` or `.`
 * - Ignores `bugs`, `archived`, and legacy version folders (`3.24`, `3.55`, `3.86`)
 * - Treats folders containing `boot.json` as a single multi-file example expecting `boot.png`
 */
function collectExamples (dir, relBase, out)
{
    if (!fs.existsSync(dir))
    {
        return;
    }

    const entries = fs.readdirSync(dir, { withFileTypes: true });

    //  Multi-file example folder (contains boot.json)
    const hasBootJson = entries.some(e => !e.isDirectory() && e.name === 'boot.json');
    if (hasBootJson)
    {
        const hasMainJs = entries.some(e => !e.isDirectory() && e.name === 'main.js');
        const srcRel = toPosix(path.join(relBase, hasMainJs ? 'main.js' : 'boot.json'));
        const shotRel = toPosix(path.join(relBase, 'boot.png')).toLowerCase();

        out.push({
            type: 'multi-file',
            src: 'src/' + srcRel,
            expectedScreenshot: shotRel
        });
        return;
    }

    for (const entry of entries)
    {
        const name = entry.name;

        if (name.startsWith('_') || name.startsWith('.'))
        {
            continue;
        }

        const full = path.join(dir, name);
        const rel = relBase ? path.join(relBase, name) : name;

        if (entry.isDirectory())
        {
            if (IGNORED_DIRS.has(name))
            {
                continue;
            }
            collectExamples(full, rel, out);
        }
        else if (name.endsWith('.js'))
        {
            const srcRel = toPosix(rel);
            const shotRel = srcRel.replace(/\.js$/, '.png').toLowerCase();

            out.push({
                type: 'single-file',
                src: 'src/' + srcRel,
                expectedScreenshot: shotRel
            });
        }
    }
}

/**
 * Indexes all PNG files under `public/screenshots/` with both exact and lowercase keys
 * so we can catch missing files AND case-sensitivity mismatches on macOS/Windows.
 */
function collectScreenshots (dir, relBase, exactSet, lowerMap)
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
            collectScreenshots(full, rel, exactSet, lowerMap);
        }
        else if (entry.name.toLowerCase().endsWith('.png'))
        {
            exactSet.add(rel);
            lowerMap.set(rel.toLowerCase(), rel);
        }
    }
}

function main ()
{
    const opts = parseArgs(process.argv.slice(2));
    const startSrc = opts.dir ? path.join(SRC_ROOT, opts.dir) : SRC_ROOT;
    const startShots = opts.dir ? path.join(SHOTS_ROOT, opts.dir) : SHOTS_ROOT;

    const examples = [];
    collectExamples(startSrc, opts.dir || '', examples);
    examples.sort((a, b) => a.src.localeCompare(b.src));

    const exactShots = new Set();
    const lowerShots = new Map();
    collectScreenshots(startShots, opts.dir || '', exactShots, lowerShots);

    const missing = [];
    const caseMismatch = [];
    const expectedLowerSet = new Set();

    for (const ex of examples)
    {
        expectedLowerSet.add(ex.expectedScreenshot);

        if (!lowerShots.has(ex.expectedScreenshot))
        {
            missing.push(ex);
        }
        else if (!exactShots.has(ex.expectedScreenshot))
        {
            caseMismatch.push({
                src: ex.src,
                expected: ex.expectedScreenshot,
                actual: lowerShots.get(ex.expectedScreenshot)
            });
        }
    }

    const orphans = [];
    if (opts.orphans)
    {
        for (const [ lower, actual ] of lowerShots.entries())
        {
            if (!expectedLowerSet.has(lower))
            {
                orphans.push('screenshots/' + actual);
            }
        }
        orphans.sort();
    }

    if (opts.json)
    {
        console.log(JSON.stringify({
            scannedExamples: examples.length,
            scannedScreenshots: exactShots.size,
            missingCount: missing.length,
            caseMismatchCount: caseMismatch.length,
            missing: missing.map(m => ({ src: m.src, expected: 'screenshots/' + m.expectedScreenshot })),
            caseMismatch,
            orphans: opts.orphans ? orphans : undefined
        }, null, 2));
        return;
    }

    console.log(`Scanned ${examples.length} examples against ${exactShots.size} screenshots.`);
    console.log(`Missing screenshots : ${missing.length}`);
    console.log(`Case mismatches     : ${caseMismatch.length}`);

    if (missing.length > 0)
    {
        console.log('\n--- Missing Screenshots ---');

        const byFolder = new Map();
        for (const item of missing)
        {
            const folder = path.posix.dirname(item.src);
            if (!byFolder.has(folder))
            {
                byFolder.set(folder, []);
            }
            byFolder.get(folder).push(item.src);
        }

        for (const [ folder, list ] of byFolder.entries())
        {
            console.log(`\n[${folder}] (${list.length})`);
            for (const src of list)
            {
                console.log('  ' + src);
            }
        }
    }

    if (caseMismatch.length > 0)
    {
        console.log('\n--- Case Mismatches (would 404 on Linux/web) ---');
        for (const m of caseMismatch)
        {
            console.log(`  expected: screenshots/${m.expected}`);
            console.log(`  actual  : screenshots/${m.actual}`);
        }
    }

    if (opts.orphans)
    {
        console.log(`\nOrphan screenshots  : ${orphans.length}`);
        for (const o of orphans)
        {
            console.log('  ' + o);
        }
    }
}

main();
