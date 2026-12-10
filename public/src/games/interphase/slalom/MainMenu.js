export default class MainMenu extends Phaser.Scene
{
    constructor ()
    {
        super('MainMenu');
    }

    create ()
    {
        this.add.image(400, 100, 'logo').setOrigin(0.5, 0);

        const start = this.add.bitmapText(400, 460, 'fat-and-tiny', 'CLICK TO PLAY', 64);

        start.setOrigin(0.5, 0);
        start.setTint(0xff0000);

        this.input.once('pointerdown', () => this.scene.start('Game'));
    }
}
