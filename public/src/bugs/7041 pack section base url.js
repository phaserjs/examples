//  #7041: Each section of a pack file can have a baseURL of its own, and its files
//  should load from it, not from the base URL of the Loader. Five images should be shown,
//  with the URL each one loaded from.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.urls = [];

        this.load.on('load', file =>
        {
            if (file.type !== 'packfile')
            {
                this.urls.push(file.key + ': ' + file.src);
            }
        });

        //  A file keeps the base URL the Loader had when the file was added.
        this.load.setBaseURL('assets/skies/');

        this.load.image('sky', 'space3.png');

        //  So this doesn't change where the sky loads from.
        this.load.setBaseURL();

        this.load.pack('pack', {
            sprites: {
                baseURL: 'assets/sprites/',
                files: [
                    { type: 'image', key: 'mushroom', url: 'mushroom2.png' },
                    { type: 'image', key: 'ship', url: 'shmup-ship2.png' }
                ]
            },
            atlas: {
                baseURL: 'assets/atlas/',
                files: [
                    { type: 'atlas', key: 'megaset', textureURL: 'megaset-0.png', atlasURL: 'megaset-0.json' }
                ]
            }
        });
    }

    create ()
    {
        this.add.image(400, 300, 'sky');

        this.add.image(150, 120, 'mushroom');
        this.add.image(300, 120, 'ship');
        this.add.image(450, 120, 'megaset', 'aqua_ball');
        this.add.image(600, 120, 'megaset', 'asteroids_ship');

        this.add.text(16, 300, this.urls.join('\n'), { font: '16px Courier', fill: '#ffffff', backgroundColor: '#000000aa', padding: 8 });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
