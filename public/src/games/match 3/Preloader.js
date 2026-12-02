export default class Preloader extends Phaser.Scene
{
    constructor ()
    {
        super('Preloader');
    }

    preload ()
    {
        this.add.text(400, 300, 'Loading ...', {
            fontFamily: 'monospace',
            fontSize: '24px',
            color: '#ffdd66'
        }).setOrigin(0.5);

        this.load.setPath('assets/');
        this.load.atlas('match3', 'atlas/match3.png', 'atlas/match3.json');
        this.load.bitmapFont('arcade', 'fonts/bitmap/arcade.png', 'fonts/bitmap/arcade.xml');
    }

    create ()
    {
        //  Small procedural diamond texture for gem shatter particles
        if (!this.textures.exists('gemSpark'))
        {
            const gfx = this.make.graphics({ add: false });
            gfx.fillStyle(0xffffff, 1);
            gfx.fillPoints([
                { x: 6, y: 0 },
                { x: 12, y: 6 },
                { x: 6, y: 12 },
                { x: 0, y: 6 }
            ], true);
            gfx.generateTexture('gemSpark', 12, 12);
            gfx.destroy();
        }

        this.scene.start('MainMenu');
    }
}
