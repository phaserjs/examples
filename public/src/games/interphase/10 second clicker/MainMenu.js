export default class MainMenu extends Phaser.Scene
{
    constructor ()
    {
        super('MainMenu');
    }

    create ()
    {
        //  The ripples shader fills the screen, in the colours the game starts with
        this.add.shader({
            name: 'Ripples',
            fragmentKey: 'ripples',
            initialUniforms: {
                uColor: [ 0.1, 0.3, 0.6 ]
            },
            setupUniforms: (setUniform) =>
            {
                setUniform('uTime', this.time.now / 1000);
            }
        }, 400, 300, 800, 600);

        this.add.image(400, 48, 'logo').setOrigin(0.5, 0);

        this.add.bitmapText(400, 460, 'fat-and-tiny', 'CLICK TO PLAY', 64).setOrigin(0.5, 0).setTint(0xff0000);

        this.add.bitmapText(400, 500, 'fat-and-tiny', 'HIGH SCORE: ' + this.registry.get('highscore'), 64).setOrigin(0.5, 0).setTint(0xff0000);

        this.input.once('pointerdown', () => this.scene.start('Game'));
    }
}
