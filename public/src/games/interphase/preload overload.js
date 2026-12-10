//  Preload Overload, from Interphase 1 (2015), rewritten for Phaser 4.
//  A preloader with a progress bar, loading the logos of the eight games on the book's coverdisk,
//  a Hot Hoops texture atlas and the cast of Aquaplane, in as few lines as the Loader allows.
//  Each game keeps its files in its own folder, so this loads them from there.

class Example extends Phaser.Scene
{
    games = [ '8-ball-pool', '10-second-clicker', 'aquaplane', 'hot-hoops', 'lazer-dash', 'mined-out', 'off-the-hook', 'slalom' ];
    cast = [ 'boat', 'skier', 'shark', 'rock', 'pole' ];

    loaded = new Set();

    constructor ()
    {
        //  The files in a Scene's pack are loaded before its preload method runs,
        //  so the progress bar can use this font
        super({
            key: 'Example',
            pack: {
                files: [
                    {
                        type: 'bitmapFont',
                        key: 'interfont',
                        textureURL: 'assets/games/interphase/fonts/interfont.png',
                        fontDataURL: 'assets/games/interphase/fonts/interfont.xml'
                    }
                ]
            }
        });
    }

    preload ()
    {
        this.add.bitmapText(40, 30, 'interfont', 'PRELOAD OVERLOAD', 24).setOrigin(0, 0.5).setTint(0xffd34d);

        this.createProgressBar();

        //  Every game keeps its logo in its own folder, as logo.png. The path changes for each one,
        //  the prefix keeps their keys apart ('slalom.logo') and, with no URL, the key is the file name
        for (const game of this.games)
        {
            this.load.setPath(`assets/games/interphase/${game}/`);
            this.load.setPrefix(`${game}.`);
            this.load.image('logo');
        }

        this.load.setPrefix();

        //  An array of keys loads one image for each: boat.png, skier.png and the rest
        this.load.setPath('assets/games/interphase/aquaplane/');
        this.load.image(this.cast);

        //  player.png and player.json. The Loader works out which JSON format the atlas is in
        this.load.setPath('assets/games/interphase/hot-hoops/');
        this.load.atlas('player');
    }

    createProgressBar ()
    {
        const bar = this.add.graphics();

        const status = this.add.bitmapText(40, 482, 'interfont', 'LOADING', 16).setTint(0xffd34d);
        const url = this.add.text(40, 534, '', { fontFamily: 'monospace', fontSize: '13px', color: '#c9bfd8' });

        //  0 to 1, as the files in the queue load
        this.load.on('progress', progress =>
        {
            bar.clear();
            bar.lineStyle(2, 0x6b5e86);
            bar.strokeRect(40, 500, 720, 24);
            bar.fillStyle(0xffd34d);
            bar.fillRect(44, 504, 712 * progress, 16);
        });

        //  Every file that loads, with the URL it came from
        this.load.on('load', file =>
        {
            status.setText(`LOADED ${this.load.totalComplete} OF ${this.load.totalToLoad} FILES`);
            url.setText(file.src);
        });

        //  Every file that's ready to use, by its key
        this.load.on('filecomplete', key =>
        {
            this.loaded.add(key);
        });
    }

    create ()
    {
        this.add.bitmapText(40, 575, 'interfont', 'CLICK TO LOAD IT ALL AGAIN', 16).setOrigin(0, 0.5).setTint(0xc9bfd8);

        const label = { fontFamily: 'monospace', fontSize: '13px', color: '#c9bfd8' };

        //  The eight logos, shrunk to fit a grid of 4 x 2
        this.games.forEach((game, i) =>
        {
            const x = 130 + (i % 4) * 180;
            const y = 108 + Math.floor(i / 4) * 128;

            const logo = this.add.image(x, y, `${game}.logo`);

            logo.setScale(Math.min(1, 160 / logo.width, 84 / logo.height));

            this.add.text(x, y + 52, `${game}.logo`, label).setOrigin(0.5, 0);
        });

        //  Hot Hoops' five players, each a frame of the atlas
        const team = [];

        for (let i = 1; i <= 5; i++)
        {
            team.push(this.add.image(i * 64, 440, 'player', `player${i}up`).setOrigin(0.5, 1).setScale(0.4));
        }

        this.tweens.add({
            targets: team,
            y: 428,
            duration: 300,
            ease: 'Sine.easeInOut',
            yoyo: true,
            repeat: -1,
            delay: this.tweens.stagger(120)
        });

        this.add.text(192, 452, 'player', label).setOrigin(0.5, 0);

        //  The cast of Aquaplane, at twice their size
        let x = 380;

        for (const key of this.cast)
        {
            this.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);

            const sprite = this.add.image(x, 440, key).setOrigin(0, 1).setScale(2);

            this.add.text(x + sprite.displayWidth / 2, 452, key, label).setOrigin(0.5, 0);

            x += sprite.displayWidth + 16;
        }

        this.input.once('pointerdown', () =>
        {
            this.scene.restart();
        });

        //  The Loader skips a file whose key is already in use, so to load it all again,
        //  take the textures out of the Texture Manager first
        this.events.once('shutdown', () =>
        {
            this.loaded.forEach(key => this.textures.remove(key));
            this.loaded.clear();
        });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#17111c',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
