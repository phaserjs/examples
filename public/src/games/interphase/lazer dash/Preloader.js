export default class Preloader extends Phaser.Scene
{
    constructor ()
    {
        super('Preloader');
    }

    preload ()
    {
        this.load.setPath('assets/games/interphase/');

        this.load.bitmapFont('fat-and-tiny', 'fonts/fat-and-tiny.png', 'fonts/fat-and-tiny.xml');

        this.load.setPath('assets/games/interphase/lazer-dash/');

        this.load.image('logo', 'logo.png');
        this.load.image('player', 'player.png');
        this.load.image('star-particle', 'star-particle.png');
        this.load.image('background', 'background.png');

        this.load.spritesheet('star', 'star.png', { frameWidth: 32, frameHeight: 32 });
        this.load.spritesheet('lazerV', 'lazer-v.png', { frameWidth: 10, frameHeight: 16 });
        this.load.spritesheet('lazerH', 'lazer-h.png', { frameWidth: 16, frameHeight: 10 });
    }

    create ()
    {
        //  The score draws this font at half its size, so keep its pixels sharp
        this.textures.get('fat-and-tiny').setFilter(Phaser.Textures.FilterMode.NEAREST);

        this.scanBitmap();

        this.makePixelTexture();

        this.scene.start('MainMenu');
    }

    scanBitmap ()
    {
        const starData = [];

        //  The star-particle image is 13 x 12, so we look at 156 pixels
        for (let y = 0; y < 12; y++)
        {
            for (let x = 0; x < 13; x++)
            {
                const color = this.textures.getPixel(x, y, 'star-particle');

                //  But we only care about the ones we can see, which is 102 of them
                if (color.alpha > 0)
                {
                    //  The game's art is drawn at double size, so each pixel is 2 x 2
                    starData.push({ x: x * 2, y: y * 2, c: color.color });
                }
            }
        }

        //  The registry belongs to the game, so the Game Scene can read this every time it starts
        this.registry.set('starData', starData);
    }

    makePixelTexture ()
    {
        //  One white 2 x 2 texture. Each particle tints it to the colour of its pixel.
        const graphics = this.make.graphics({ add: false });

        graphics.fillStyle(0xffffff);
        graphics.fillRect(0, 0, 2, 2);
        graphics.generateTexture('pixel', 2, 2);
        graphics.destroy();
    }
}
