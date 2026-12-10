export default class MainMenu extends Phaser.Scene
{
    constructor ()
    {
        super('MainMenu');
    }

    create ()
    {
        this.add.image(400, 80, 'logo').setOrigin(0.5, 0);

        this.add.bitmapText(400, 460, 'fat-and-tiny', 'CLICK TO PLAY', 64).setOrigin(0.5, 0);

        this.input.once('pointerdown', () => this.scene.start('Game'));
    }
}
