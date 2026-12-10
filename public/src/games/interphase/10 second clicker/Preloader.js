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

        this.load.setPath('assets/games/interphase/10-second-clicker/');

        this.load.image('logo', 'logo.png');

        this.load.bitmapFont('digits', 'digits.png', 'digits.xml');

        this.load.glsl('ripples', 'ripples.frag');

        this.load.spritesheet('sprites', 'sprites.png', { frameWidth: 32, frameHeight: 32 });
    }

    create ()
    {
        //  The best score lives in the registry, so the MainMenu and Game Scenes can both see it
        this.registry.set('highscore', 0);

        this.scene.start('MainMenu');
    }
}
