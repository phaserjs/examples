//  #6971: Loader requests can be aborted with an AbortSignal, given in the XHR settings.
//  This loads 12 images, 2 at a time, and aborts the signal once 3 have loaded. A file which
//  has already downloaded still loads, but the rest fail without being retried, and the files
//  which hadn't started aren't requested at all. The Loader then completes as usual.
//  A file can have its own signal in its `xhrSettings`, or the Loader's own `xhr` settings
//  can have one, as here, which every file loaded with XHR uses.

const PICS = [
    'a-new-link-to-the-past-by-ptimm.jpg',
    'remember-me.jpg',
    'case.jpg',
    'donuts.jpg',
    'evangelion-by-dave-rapoza.jpg',
    'uv-grid.jpg',
    'purple-bars.jpg',
    'the-end-by-iloe-and-made.jpg',
    'evangelion2-by-dave-rapoza.jpg',
    'robota-uxo-by-made-of-bomb.jpg',
    'taikodrummaster.jpg',
    'neuromancer.jpg'
];

class Example extends Phaser.Scene
{
    preload ()
    {
        this.controller = new AbortController();
        this.loaded = [];
        this.failed = [];

        this.load.xhr.signal = this.controller.signal;
        this.load.maxParallelDownloads = 2;

        PICS.forEach((name, i) =>
        {
            this.load.image(`pic${i}`, `assets/pics/${name}`);
        });

        this.load.on('filecomplete', key =>
        {
            this.loaded.push(key);

            if (this.loaded.length === 3)
            {
                this.controller.abort();
            }
        });

        this.load.on('loaderror', file =>
        {
            this.failed.push(file.key);
        });
    }

    create ()
    {
        this.loaded.forEach((key, i) =>
        {
            this.add.image(100 + i * 200, 380, key).setDisplaySize(180, 240);
        });

        this.add.text(10, 10, [
            `Loaded: ${this.loaded.length} (${this.loaded.join(', ')})`,
            `Aborted: ${this.failed.length} (${this.failed.join(', ')})`,
            `Signal aborted: ${this.controller.signal.aborted}`
        ], { font: '16px Courier', fill: '#ffffff', wordWrap: { width: 780 } });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#204060',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
