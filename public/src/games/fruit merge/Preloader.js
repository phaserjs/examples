import { FRUITS } from './FruitCatalog.js';

export default class Preloader extends Phaser.Scene
{
    constructor ()
    {
        super('Preloader');
    }

    preload ()
    {
        this.add.text(400, 320, 'Loading ...', {
            fontFamily: 'monospace',
            fontSize: '24px',
            color: '#6b4226'
        }).setOrigin(0.5);

        //  All fruit sprites are pre-scaled 1:1 to their Matter.js circle sizes
        this.load.setPath('assets/games/fruit-merge/');

        for (const fruit of FRUITS)
        {
            this.load.image(fruit.key, fruit.key + '.png');
        }

        this.load.setPath('assets/');
        this.load.bitmapFont('arcade', 'fonts/bitmap/arcade.png', 'fonts/bitmap/arcade.xml');
    }

    create ()
    {
        //  Small procedural burst particle for merge celebrations
        if (!this.textures.exists('mergeSpark'))
        {
            const gfx = this.make.graphics({ add: false });
            gfx.fillStyle(0xffffff, 1);
            gfx.fillCircle(5, 5, 5);
            gfx.generateTexture('mergeSpark', 10, 10);
            gfx.destroy();
        }

        this.scene.start('MainMenu');
    }
}
