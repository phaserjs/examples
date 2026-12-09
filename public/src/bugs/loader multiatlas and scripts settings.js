//  this.load.multiatlas with a config should use its `atlasXhrSettings` and `atlasExtension` for the atlas JSON file,
//  as the MultiAtlasFileConfig type says. Here the extension carries a cache-busting query. this.load.scripts should
//  take an extension as its third argument and the XHR Settings as its fourth, as its docs say, and still take XHR
//  Settings as the third. Before the fix, the multiatlas JSON file ignored both settings, so it had a timeout of 0 and
//  no query, and this.load.scripts used the 'js' as its XHR Settings, so the timeout of 5000 was lost.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.loaded = {};

        this.load.on('load', file =>
        {
            this.loaded[file.key] = { url: file.url, timeout: file.xhrLoader.timeout };
        });

        this.load.path = 'assets/atlas/';

        this.load.multiatlas({
            key: 'tp3-multi-atlas',
            atlasExtension: 'json?v=43',
            atlasXhrSettings: { timeout: 6000 }
        });

        this.load.path = '';

        //  The extension and the XHR Settings, as the docs give them
        this.load.scripts('fractals', [ 'assets/loader-tests/fractals.js' ], 'js', { timeout: 5000 });

        //  The XHR Settings as the third argument, as they had to be before
        this.load.scripts('names', [ 'assets/loader-tests/RandomNamePlugin.js' ], { timeout: 4000 });
    }

    create ()
    {
        const atlas = this.loaded['tp3-multi-atlas'] || {};
        const fractals = this.loaded.fractals_0 || {};
        const names = this.loaded.names_0 || {};

        const checks = [
            { label: 'the multi atlas loaded', pass: this.textures.exists('tp3-multi-atlas') },
            { label: 'its JSON file used the atlasExtension', pass: String(atlas.url).endsWith('.json?v=43') },
            { label: 'its JSON file used the atlasXhrSettings timeout of 6000', pass: atlas.timeout === 6000 },
            { label: 'load.scripts(key, urls, \'js\', xhr) used a timeout of 5000', pass: fractals.timeout === 5000 },
            { label: 'load.scripts(key, urls, xhr) used a timeout of 4000', pass: names.timeout === 4000 },
            { label: 'the fractals script ran', pass: typeof window.drawMandelbrot === 'function' }
        ];

        const results = checks.map(check => `${check.pass ? 'PASS' : 'FAIL'}: ${check.label}`);

        results.forEach((line, i) =>
        {
            const pass = line.startsWith('PASS');

            this.add.text(20, 20 + i * 30, line, { fontFamily: 'Courier', fontSize: '16px', color: pass ? '#80ff80' : '#ff8080' });
        });

        //  These frames are in the 1st, 3rd and 4th images of the atlas
        this.add.image(100, 300, 'tp3-multi-atlas', 'snake').setOrigin(0);
        this.add.image(400, 330, 'tp3-multi-atlas', 'bunny').setOrigin(0);
        this.add.image(120, 420, 'tp3-multi-atlas', 'contra3').setOrigin(0);

        window.auditResults = results;
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#2d2d66',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
