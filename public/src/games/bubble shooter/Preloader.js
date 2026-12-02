import { BUBBLE_COLORS } from './HexGrid.js';

export default class Preloader extends Phaser.Scene
{
    constructor ()
    {
        super('Preloader');
    }

    preload ()
    {
        this.add.text(320, 320, 'Loading ...', {
            fontFamily: 'monospace',
            fontSize: '22px',
            color: '#66eeff'
        }).setOrigin(0.5);

        //  All bubble orbs are pre-scaled 1:1 to 40x40 using sharp
        this.load.setPath('assets/games/bubble-shooter/');

        for (const spec of BUBBLE_COLORS)
        {
            this.load.image(spec.key, spec.key + '.png');
        }

        this.load.setPath('assets/');
        this.load.bitmapFont('arcade', 'fonts/bitmap/arcade.png', 'fonts/bitmap/arcade.xml');
    }

    create ()
    {
        //  Small crisp ring texture for popping bubble bursts
        if (!this.textures.exists('bubblePop'))
        {
            const gfx = this.make.graphics({ add: false });
            gfx.lineStyle(2, 0xffffff, 1);
            gfx.strokeCircle(6, 6, 5);
            gfx.generateTexture('bubblePop', 12, 12);
            gfx.destroy();
        }

        this.scene.start('MainMenu');
    }
}
