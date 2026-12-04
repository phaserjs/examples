//  Builds the showcase into dist/: the source bundled and minified into one file,
//  with Phaser, the fonts and the assets copied beside it.
//
//  node build.mjs            one build
//  node build.mjs --watch    rebuild the bundle when the source changes

import * as esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(root, 'dist');
const watch = process.argv.includes('--watch');

const copyFolder = (from, to) =>
{
    fs.mkdirSync(to, { recursive: true });

    for (const entry of fs.readdirSync(from, { withFileTypes: true }))
    {
        if (entry.name.startsWith('.'))
        {
            continue;
        }

        const source = path.join(from, entry.name);
        const target = path.join(to, entry.name);

        if (entry.isDirectory())
        {
            copyFolder(source, target);
        }
        else if (!fs.existsSync(target) || fs.statSync(target).mtimeMs < fs.statSync(source).mtimeMs)
        {
            fs.copyFileSync(source, target);
        }
    }
};

const copyStatic = () =>
{
    fs.mkdirSync(path.join(dist, 'fonts'), { recursive: true });

    copyFolder(path.join(root, 'assets'), path.join(dist, 'assets'));

    fs.copyFileSync(path.join(root, 'vendor', 'phaser.min.js'), path.join(dist, 'phaser.min.js'));
    fs.copyFileSync(path.join(root, 'src', 'index.html'), path.join(dist, 'index.html'));

    const fonts = [
        [ '@fontsource/unbounded/files/unbounded-latin-900-normal.woff2', 'unbounded-900.woff2' ],
        [ '@fontsource/unbounded/files/unbounded-latin-500-normal.woff2', 'unbounded-500.woff2' ],
        [ '@fontsource/jetbrains-mono/files/jetbrains-mono-latin-500-normal.woff2', 'jetbrains-mono-500.woff2' ],
        [ '@fontsource/jetbrains-mono/files/jetbrains-mono-latin-800-normal.woff2', 'jetbrains-mono-800.woff2' ]
    ];

    for (const [ from, to ] of fonts)
    {
        fs.copyFileSync(path.join(root, 'node_modules', from), path.join(dist, 'fonts', to));
    }
};

const options = {
    entryPoints: [ path.join(root, 'src', 'main.js') ],
    outfile: path.join(dist, 'showcase.min.js'),
    bundle: true,
    minify: true,
    format: 'iife',
    target: 'es2020',
    loader: { '.glsl': 'text' },
    legalComments: 'none',
    logLevel: 'info'
};

copyStatic();

if (watch)
{
    const context = await esbuild.context(options);

    await context.watch();
}
else
{
    await esbuild.build(options);
}
