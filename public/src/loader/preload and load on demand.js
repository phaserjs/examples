//  The Loader, from a loading screen to loading on demand.
//
//  In preload the Scene queues files of five types in each of the ways the Loader takes them: as arguments,
//  as a config object, as an array of config objects, and from a pack file. A bar follows the 'progress'
//  event, and the log on the left gets a line for each file as it downloads (the 'load' event), with how
//  many files are still in flight and how many are waiting. The game config allows 4 in flight at once.
//
//  Click Load more to queue six more pictures outside preload. The Scene starts the Loader itself, and puts
//  each picture on screen as soon as its own 'filecomplete-image-<key>' event arrives. A seventh file uses a
//  key that's already a texture, so the Loader skips it, without a warning.

class Example extends Phaser.Scene
{
    constructor ()
    {
        super();

        this.lines = [];
        this.slot = 0;
    }

    preload ()
    {
        //  The loading screen is made from Graphics and Text, so it needs nothing loaded first
        this.add.text(20, 14, 'LOAD LOG', { fontFamily: 'Arial Black', fontSize: '22px', color: '#ffe066' });

        this.log = this.add.text(20, 52, '', { fontFamily: 'monospace', fontSize: '13px', color: '#ffffff', lineSpacing: 6 });
        this.bar = this.add.graphics();
        this.status = this.add.text(20, 568, '', { fontFamily: 'Arial', fontSize: '16px', color: '#ffffff' });

        this.load.on('progress', this.updateBar, this);
        this.load.on('load', this.logFile, this);

        //  Every relative URL after this starts with 'assets/'
        this.load.setPath('assets/');

        //  1. Arguments
        this.load.image('sky', 'skies/space3.png');
        this.load.spritesheet('boom', 'sprites/explosion.png', { frameWidth: 64, frameHeight: 64, endFrame: 23 });
        this.load.bitmapFont('arcade', 'fonts/bitmap/arcade.png', 'fonts/bitmap/arcade.xml');

        //  2. A config object
        this.load.atlas({ key: 'flares', textureURL: 'particles/flares.png', atlasURL: 'particles/flares.json' });

        //  3. An array of config objects
        this.load.image([
            { key: 'mushroom', url: 'sprites/mushroom2.png' },
            { key: 'atari', url: 'pics/atari-fujilogo.png' }
        ]);

        //  4. A pack file: JSON that lists more files. Its 'test2' section sets its own path and key prefix
        this.load.pack('pics', 'loader-tests/pack1.json', 'test2');
    }

    create ()
    {
        this.add.image(400, 300, 'sky').setDepth(-1);

        this.add.bitmapText(420, 20, 'arcade', 'LOADED').setTint(0xffe066);

        this.anims.create({ key: 'explode', frames: 'boom', frameRate: 20, repeat: -1 });
        this.add.sprite(470, 130, 'boom').play('explode');

        this.add.particles(600, 150, 'flares', {
            frame: [ 'red', 'yellow', 'blue' ],
            lifespan: 900,
            speed: { min: 60, max: 120 },
            scale: { start: 0.4, end: 0 },
            blendMode: 'ADD'
        });

        this.add.image(720, 130, 'mushroom');

        //  The two pictures from the pack, with the prefix its section gave their keys
        this.addPicture('TEST2.donuts');
        this.addPicture('TEST2.ayu');
        this.addPicture('atari');

        this.button = this.add.text(780, 568, 'LOAD MORE', { fontFamily: 'Arial Black', fontSize: '22px', color: '#ffe066', stroke: '#000000', strokeThickness: 5 });
        this.button.setOrigin(1, 0.5).setInteractive({ useHandCursor: true });
        this.button.once('pointerup', this.loadMore, this);
    }

    loadMore ()
    {
        this.button.setText('LOADING').disableInteractive();

        const pictures = [
            { key: 'akira', url: 'pics/akira.jpg' },
            { key: 'cactuar', url: 'pics/cactuar.png' },
            { key: 'goblin', url: 'pics/goblin.png' },
            { key: 'giant', url: 'pics/giant.png' },
            { key: 'dragonwiz', url: 'pics/dragonwiz.png' },
            { key: 'birdy', url: 'pics/birdy.png' }
        ];

        //  Show each picture as soon as it's ready, rather than waiting for the whole batch
        for (const picture of pictures)
        {
            this.load.once(`filecomplete-image-${picture.key}`, this.addPicture, this);
        }

        this.load.image(pictures);

        //  'sky' is a texture already, so the Loader skips this file and never says so
        this.load.image('sky', 'pics/contra1.png');

        //  The Loader's list holds the files it accepted, waiting for it to start
        const added = this.load.list.size;

        this.load.once('complete', (loader, totalComplete, totalFailed) =>
        {
            this.button.setText('ALL LOADED');
            this.status.setText(`Asked for 7 files: ${added} added, ${totalComplete} loaded, ${totalFailed} failed`);
        });

        //  Outside preload nothing loads until you start the Loader
        this.load.start();
    }

    updateBar (progress)
    {
        this.bar.clear();
        this.bar.fillStyle(0x222244).fillRect(20, 536, 360, 18);
        this.bar.fillStyle(0xffe066).fillRect(20, 536, 360 * progress, 18);

        this.status.setText(`${Math.round(progress * 100)}% of ${this.load.totalToLoad} files`);
    }

    logFile (file)
    {
        //  This file has left the in-flight set. The rest are still downloading, or waiting for a free slot
        const inflight = this.load.inflight.size;
        const waiting = this.load.list.size;

        this.lines.push(`${file.type.padEnd(12)}${file.key.padEnd(13)}${inflight} in flight  ${waiting} waiting`);

        this.log.setText(this.lines);
    }

    addPicture (key)
    {
        const col = this.slot % 4;
        const row = Math.floor(this.slot / 4);

        this.slot++;

        const picture = this.add.image(452 + col * 96, 250 + row * 104, key);

        //  Fit it into a 88 x 88 cell
        picture.setScale(Math.min(88 / picture.width, 88 / picture.height));

        this.tweens.add({ targets: picture, alpha: { from: 0, to: 1 }, duration: 300 });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0b0d1e',
    parent: 'phaser-example',
    loader: {
        maxParallelDownloads: 4
    },
    scene: Example
};

const game = new Phaser.Game(config);
