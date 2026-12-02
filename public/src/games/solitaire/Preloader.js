export default class Preloader extends Phaser.Scene
{
    constructor ()
    {
        super('Preloader');
    }

    preload ()
    {
        this.add.text(480, 340, 'Loading ...', {
            fontFamily: 'monospace',
            fontSize: '24px',
            color: '#ffdd66'
        }).setOrigin(0.5);

        this.load.setPath('assets/');
        this.load.atlas('cards', 'atlas/cards.png', 'atlas/cards.json');
        this.load.image('felt', 'skies/casinotable.png');
        this.load.bitmapFont('arcade', 'fonts/bitmap/arcade.png', 'fonts/bitmap/arcade.xml');
    }

    create ()
    {
        this.scene.start('MainMenu');
    }
}
